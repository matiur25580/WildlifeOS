import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate, requirePermission } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { ProtectedArea } from "../models/protected-area.js";

export const protectedAreasRouter = Router();
protectedAreasRouter.use(authenticate);

const createSchema = z.object({
  code: z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9-]+$/),
  name: z.string().trim().min(2).max(160),
  designation: z.enum(["national_park", "wildlife_sanctuary", "reserve", "community_conserved", "other"]),
  country: z.string().trim().min(2).max(100),
  region: z.string().trim().max(120).optional(),
  areaHectares: z.number().positive().max(100000000).optional(),
  establishedAt: z.string().datetime().optional(),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(["planning", "active", "monitoring", "inactive"]).optional()
});
const updateSchema = createSchema.partial().omit({ code: true });

protectedAreasRouter.get("/", requirePermission("protectedAreas:read"), asyncHandler(async (request, response) => {
  const page = Math.max(1, Math.min(100000, Number(request.query.page) || 1));
  const limit = Math.max(1, Math.min(50, Number(request.query.limit) || 10));
  const status = typeof request.query.status === "string" ? request.query.status : "";
  const q = typeof request.query.q === "string" ? request.query.q.trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { organizationId: request.auth!.org };
  if (["planning", "active", "monitoring", "inactive"].includes(status)) filter.status = status;
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "code", "country", "region"].map((field) => ({ [field]: { $regex: safe, $options: "i" } }));
  }
  const [items, total] = await Promise.all([
    ProtectedArea.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ProtectedArea.countDocuments(filter)
  ]);
  response.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

protectedAreasRouter.post("/", requirePermission("protectedAreas:create"), asyncHandler(async (request, response) => {
  const parsed = createSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: { message: "Invalid protected area details", issues: parsed.error.flatten(), status: 400 } });
    return;
  }
  const data = parsed.data;
  const area = await ProtectedArea.create({
    ...data,
    code: data.code.toUpperCase(),
    establishedAt: data.establishedAt ? new Date(data.establishedAt) : null,
    organizationId: request.auth!.org,
    createdBy: request.auth!.sub,
    updatedBy: request.auth!.sub
  });
  await AuditEvent.create({ organizationId: request.auth!.org, actorUserId: request.auth!.sub, action: "protected_area.created", resourceType: "protected_area", resourceId: String(area._id), metadata: { code: area.code, designation: area.designation } });
  response.status(201).json({ data: area });
}));

protectedAreasRouter.get("/:id", requirePermission("protectedAreas:read"), asyncHandler(async (request, response) => {
  const area = await ProtectedArea.findOne({ _id: request.params.id, organizationId: request.auth!.org }).lean();
  if (!area) {
    response.status(404).json({ error: { message: "Protected area not found", status: 404 } });
    return;
  }
  response.json({ data: area });
}));

protectedAreasRouter.patch("/:id", requirePermission("protectedAreas:update"), asyncHandler(async (request, response) => {
  const parsed = updateSchema.safeParse(request.body);
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
    response.status(400).json({ error: { message: "Invalid protected area update", issues: parsed.success ? undefined : parsed.error.flatten(), status: 400 } });
    return;
  }
  const update = { ...parsed.data, updatedBy: request.auth!.sub };
  if (update.establishedAt) update.establishedAt = new Date(update.establishedAt) as unknown as string;
  const area = await ProtectedArea.findOneAndUpdate(
    { _id: request.params.id, organizationId: request.auth!.org },
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!area) {
    response.status(404).json({ error: { message: "Protected area not found", status: 404 } });
    return;
  }
  await AuditEvent.create({ organizationId: request.auth!.org, actorUserId: request.auth!.sub, action: "protected_area.updated", resourceType: "protected_area", resourceId: String(area._id), metadata: { fields: Object.keys(parsed.data) } });
  response.json({ data: area });
}));

protectedAreasRouter.delete("/:id", requirePermission("protectedAreas:archive"), asyncHandler(async (request, response) => {
  const area = await ProtectedArea.findOneAndUpdate(
    { _id: request.params.id, organizationId: request.auth!.org },
    { $set: { status: "inactive", updatedBy: request.auth!.sub } },
    { new: true }
  );
  if (!area) {
    response.status(404).json({ error: { message: "Protected area not found", status: 404 } });
    return;
  }
  await AuditEvent.create({ organizationId: request.auth!.org, actorUserId: request.auth!.sub, action: "protected_area.archived", resourceType: "protected_area", resourceId: String(area._id), metadata: { code: area.code } });
  response.status(204).end();
}));
