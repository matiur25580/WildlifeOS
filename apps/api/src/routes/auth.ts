import { randomBytes } from "node:crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { Membership } from "../models/membership.js";
import { Organization } from "../models/organization.js";
import { RefreshSession } from "../models/refresh-session.js";
import { User } from "../models/user.js";
import { hashPassword, verifyPassword } from "../security/password.js";
import { createAccessToken, createRefreshToken, hashRefreshToken } from "../security/tokens.js";

export const authRouter = Router();
const cookieName = "wildlifeos_refresh";
const cookieOptions = { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "strict" as const, path: "/api/v1/auth" };
const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
  organizationName: z.string().trim().min(2).max(120)
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
  organizationSlug: z.string().trim().min(2).max(64).optional()
});

function readRefreshCookie(request: Request): string | undefined {
  const raw = request.headers.cookie;
  if (!raw) return undefined;
  const entry = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  return entry ? decodeURIComponent(entry.slice(cookieName.length + 1)) : undefined;
}

async function issueSession(userId: string, organizationId: string, membershipId: string, role: string, response: import("express").Response) {
  const refreshToken = createRefreshToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshSession.create({ userId, organizationId, membershipId, tokenHash: hashRefreshToken(refreshToken), expiresAt });
  response.cookie(cookieName, refreshToken, { ...cookieOptions, expires: expiresAt });
  return createAccessToken({ sub: userId, org: organizationId, membership: membershipId, role });
}

function safeUser(user: { _id: unknown; name: string; email: string }) {
  return { id: String(user._id), name: user.name, email: user.email };
}

authRouter.post("/register", asyncHandler(async (request, response) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: { message: "Invalid registration details", issues: parsed.error.flatten(), status: 400 } });
    return;
  }
  const { name, email, password, organizationName } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    response.status(409).json({ error: { message: "An account with this email already exists", status: 409 } });
    return;
  }

  let organization: Awaited<ReturnType<typeof Organization.create>> | null = null;
  let user: Awaited<ReturnType<typeof User.create>> | null = null;
  let membership: Awaited<ReturnType<typeof Membership.create>> | null = null;
  try {
    const baseSlug = organizationName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "conservation";
    const slug = `${baseSlug}-${randomBytes(3).toString("hex")}`;
    organization = await Organization.create({ name: organizationName, slug });
    user = await User.create({ name, email: normalizedEmail, passwordHash: await hashPassword(password) });
    membership = await Membership.create({ organizationId: organization._id, userId: user._id, role: "owner" });
    const accessToken = await issueSession(String(user._id), String(organization._id), String(membership._id), membership.role, response);
    await AuditEvent.create({ organizationId: organization._id, actorUserId: user._id, action: "identity.organization_registered", resourceType: "organization", resourceId: String(organization._id), metadata: { membershipId: String(membership._id) } });
    response.status(201).json({ accessToken, user: safeUser(user), organization: { id: String(organization._id), name: organization.name, slug: organization.slug }, membership: { id: String(membership._id), role: membership.role } });
  } catch (error) {
    if (membership) await Membership.deleteOne({ _id: membership._id });
    if (user) await RefreshSession.deleteMany({ userId: user._id });
    if (user) await User.deleteOne({ _id: user._id });
    if (organization) await Organization.deleteOne({ _id: organization._id });
    throw error;
  }
}));

authRouter.post("/login", asyncHandler(async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: { message: "Invalid login details", status: 400 } });
    return;
  }
  const { email, password, organizationSlug } = parsed.data;
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash name email status");
  if (!user || user.status !== "active" || !(await verifyPassword(password, user.passwordHash))) {
    response.status(401).json({ error: { message: "Email or password is incorrect", status: 401 } });
    return;
  }
  const memberships = await Membership.find({ userId: user._id, status: "active" }).sort({ createdAt: 1 });
  let membership = memberships[0];
  if (organizationSlug) {
    const organization = await Organization.findOne({ slug: organizationSlug.toLowerCase(), status: "active" }).select("_id");
    membership = organization ? memberships.find((item) => String(item.organizationId) === String(organization._id)) : undefined;
  }
  if (!membership) {
    response.status(403).json({ error: { message: "No active membership found for this organization", status: 403 } });
    return;
  }
  const organization = await Organization.findById(membership.organizationId).select("_id name slug status");
  if (!organization || organization.status !== "active") {
    response.status(403).json({ error: { message: "Organization is not active", status: 403 } });
    return;
  }
  const accessToken = await issueSession(String(user._id), String(organization._id), String(membership._id), membership.role, response);
  await AuditEvent.create({ organizationId: organization._id, actorUserId: user._id, action: "identity.login", resourceType: "user", resourceId: String(user._id) });
  response.json({ accessToken, user: safeUser(user), organization: { id: String(organization._id), name: organization.name, slug: organization.slug }, membership: { id: String(membership._id), role: membership.role } });
}));

authRouter.post("/refresh", asyncHandler(async (request, response) => {
  const token = readRefreshCookie(request) ?? request.header("x-refresh-token");
  if (!token) {
    response.status(401).json({ error: { message: "Refresh session required", status: 401 } });
    return;
  }
  const session = await RefreshSession.findOne({ tokenHash: hashRefreshToken(token), revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!session) {
    response.clearCookie(cookieName, cookieOptions);
    response.status(401).json({ error: { message: "Refresh session expired or revoked", status: 401 } });
    return;
  }
  const revoked = await RefreshSession.updateOne({ _id: session._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  if (revoked.modifiedCount !== 1) {
    response.clearCookie(cookieName, cookieOptions);
    response.status(401).json({ error: { message: "Refresh session already used", status: 401 } });
    return;
  }
  const membership = await Membership.findOne({ _id: session.membershipId, userId: session.userId, organizationId: session.organizationId, status: "active" });
  const user = await User.findById(session.userId);
  const organization = await Organization.findById(session.organizationId);
  if (!membership || !user || user.status !== "active" || !organization || organization.status !== "active") {
    response.clearCookie(cookieName, cookieOptions);
    response.status(401).json({ error: { message: "Session is no longer active", status: 401 } });
    return;
  }
  const accessToken = await issueSession(String(user._id), String(organization._id), String(membership._id), membership.role, response);
  response.json({ accessToken, user: safeUser(user), organization: { id: String(organization._id), name: organization.name, slug: organization.slug }, membership: { id: String(membership._id), role: membership.role } });
}));

authRouter.post("/logout", asyncHandler(async (request, response) => {
  const token = readRefreshCookie(request) ?? request.header("x-refresh-token");
  if (token) await RefreshSession.updateOne({ tokenHash: hashRefreshToken(token), revokedAt: null }, { $set: { revokedAt: new Date() } });
  response.clearCookie(cookieName, cookieOptions);
  response.status(204).end();
}));

authRouter.get("/me", authenticate, asyncHandler(async (request, response) => {
  const [user, organization, membership] = await Promise.all([
    User.findById(request.auth!.sub).select("_id name email"),
    Organization.findById(request.auth!.org).select("_id name slug"),
    Membership.findById(request.auth!.membership).select("_id role")
  ]);
  if (!user || !organization || !membership) {
    response.status(401).json({ error: { message: "Session is no longer active", status: 401 } });
    return;
  }
  response.json({ user: safeUser(user), organization: { id: String(organization._id), name: organization.name, slug: organization.slug }, membership: { id: String(membership._id), role: membership.role } });
}));
