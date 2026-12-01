import type { RequestHandler } from "express";
import { Membership } from "../models/membership.js";
import { Organization } from "../models/organization.js";
import { User } from "../models/user.js";
import { verifyAccessToken } from "../security/tokens.js";

export const authenticate: RequestHandler = async (request, response, next) => {
  try {
    const header = request.header("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const claims = token ? verifyAccessToken(token) : null;
    if (!claims) {
      response.status(401).json({ error: { message: "Authentication required", status: 401 } });
      return;
    }
    const [user, organization, membership] = await Promise.all([
      User.findById(claims.sub).select("_id name email status"),
      Organization.findById(claims.org).select("_id name slug status"),
      Membership.findOne({ _id: claims.membership, userId: claims.sub, organizationId: claims.org, status: "active" }).select("_id role")
    ]);
    if (!user || user.status !== "active" || !organization || organization.status !== "active" || !membership) {
      response.status(401).json({ error: { message: "Session is no longer active", status: 401 } });
      return;
    }
    request.auth = { ...claims, role: membership.role };
    next();
  } catch (error) {
    next(error);
  }
};

export const requirePermission = (permission: import("../security/permissions.js").Permission): RequestHandler =>
  (request, response, next) => {
    if (!request.auth) {
      response.status(401).json({ error: { message: "Authentication required", status: 401 } });
      return;
    }
    import("../security/permissions.js").then(({ hasPermission }) => {
      if (!hasPermission(request.auth!.role, permission)) {
        response.status(403).json({ error: { message: "Insufficient permission", status: 403 } });
        return;
      }
      next();
    }).catch(next);
  };
