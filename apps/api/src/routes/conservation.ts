import mongoose, { Schema } from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate, requirePermission } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { Membership } from "../models/membership.js";
import { canTransitionIncident, compareObservationWindows } from "../conservation-intelligence.js";

const model = (name: string, schema: mongoose.Schema) =>
  (mongoose.models[name] as mongoose.Model<any> | undefined) ?? mongoose.model<any>(name, schema);

const speciesSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  scientificName: { type: String, required: true, trim: true, maxlength: 180 },
  commonName: { type: String, required: true, trim: true, maxlength: 140 },
  taxonomy: { kingdom: { type: String, default: "Animalia" }, phylum: String, class: String, order: String, family: String, genus: String },
  conservationStatus: { type: String, enum: ["not_evaluated","least_concern","near_threatened","vulnerable","endangered","critically_endangered","extinct_in_wild","locally_extirpated"], default: "not_evaluated" },
  populationTrend: { type: String, enum: ["increasing","stable","decreasing","unknown"], default: "unknown" },
  nativeRange: { type: [String], default: [] },
  notes: { type: String, maxlength: 2000, default: "" },
  createdBy: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });
speciesSchema.index({ organizationId: 1, scientificName: 1 }, { unique: true });
speciesSchema.index({ organizationId: 1, conservationStatus: 1, commonName: 1 });

const habitatSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 32 },
  name: { type: String, required: true, trim: true, maxlength: 140 },
  ecosystem: { type: String, enum: ["forest","grassland","wetland","marine","freshwater","mountain","desert","coastal","other"], required: true },
  protectedAreaId: { type: Schema.Types.ObjectId, ref: "ProtectedArea", default: null },
  condition: { type: String, enum: ["good","fair","degraded","critical","unknown"], default: "unknown" },
  areaHectares: { type: Number, min: 0, default: null },
  description: { type: String, maxlength: 2000, default: "" },
  createdBy: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });
habitatSchema.index({ organizationId: 1, code: 1 }, { unique: true });
habitatSchema.index({ organizationId: 1, ecosystem: 1, condition: 1 });

const observationSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  speciesId: { type: Schema.Types.ObjectId, ref: "WildlifeSpecies", required: true, index: true },
  protectedAreaId: { type: Schema.Types.ObjectId, ref: "ProtectedArea", default: null },
  habitatId: { type: Schema.Types.ObjectId, ref: "WildlifeHabitat", default: null },
  observedAt: { type: Date, required: true },
  count: { type: Number, min: 1, max: 1000000, default: 1 },
  confidence: { type: String, enum: ["low","medium","high"], default: "medium" },
  coordinates: { latitude: { type: Number, min: -90, max: 90, required: true }, longitude: { type: Number, min: -180, max: 180, required: true } },
  locationDescription: { type: String, maxlength: 300, default: "" },
  evidence: [{ kind: { type: String, enum: ["photo_reference","video_reference","document_reference","field_note"], required: true }, reference: { type: String, required: true, maxlength: 500 }, capturedAt: Date, note: { type: String, maxlength: 300 } }],
  provenance: { source: { type: String, enum: ["ranger","researcher","partner","import"], required: true }, sourceReference: { type: String, maxlength: 120 } },
  notes: { type: String, maxlength: 2000, default: "" },
  recordedBy: { type: Schema.Types.ObjectId, required: true },
  status: { type: String, enum: ["submitted","verified","flagged"], default: "submitted" }
}, { timestamps: true });
observationSchema.index({ organizationId: 1, observedAt: -1 });
observationSchema.index({ organizationId: 1, speciesId: 1, observedAt: -1 });
observationSchema.index({ organizationId: 1, "coordinates.latitude": 1, "coordinates.longitude": 1 });

const patrolSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  reference: { type: String, required: true, maxlength: 40 },
  protectedAreaId: { type: Schema.Types.ObjectId, ref: "ProtectedArea", required: true },
  leadUserId: { type: Schema.Types.ObjectId, required: true },
  scheduledStart: { type: Date, required: true },
  scheduledEnd: { type: Date, required: true },
  startedAt: Date,
  completedAt: Date,
  routeNotes: { type: String, maxlength: 2000, default: "" },
  checkpoints: [{ latitude: { type: Number, min: -90, max: 90 }, longitude: { type: Number, min: -180, max: 180 }, recordedAt: Date, note: { type: String, maxlength: 300 } }],
  status: { type: String, enum: ["planned","in_progress","completed","cancelled"], default: "planned" },
  createdBy: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });
patrolSchema.index({ organizationId: 1, reference: 1 }, { unique: true });
patrolSchema.index({ organizationId: 1, status: 1, scheduledStart: 1 });

const incidentSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  reference: { type: String, required: true, maxlength: 40 },
  protectedAreaId: { type: Schema.Types.ObjectId, ref: "ProtectedArea", required: true },
  patrolId: { type: Schema.Types.ObjectId, ref: "WildlifePatrol", default: null },
  category: { type: String, enum: ["poaching","wildlife_conflict","habitat_loss","wildfire","pollution","injured_animal","illegal_activity","other"], required: true },
  severity: { type: String, enum: ["low","moderate","high","critical"], required: true },
  description: { type: String, required: true, maxlength: 2000 },
  occurredAt: { type: Date, required: true },
  coordinates: { latitude: { type: Number, min: -90, max: 90 }, longitude: { type: Number, min: -180, max: 180 } },
  status: { type: String, enum: ["reported","under_review","actioned","resolved","closed"], default: "reported" },
  resolutionNotes: { type: String, maxlength: 2000, default: "" },
  assignedToUserId: { type: Schema.Types.ObjectId, default: null },
  responseHistory: [{ fromStatus: String, toStatus: { type: String, required: true }, actorId: { type: Schema.Types.ObjectId, required: true }, assignedToUserId: Schema.Types.ObjectId, notes: { type: String, default: "" }, at: { type: Date, default: Date.now } }],
  reportedBy: { type: Schema.Types.ObjectId, required: true },
  createdBy: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });
incidentSchema.index({ organizationId: 1, reference: 1 }, { unique: true });
incidentSchema.index({ organizationId: 1, status: 1, severity: 1, occurredAt: -1 });

const Species = model("WildlifeSpecies", speciesSchema);
const Habitat = model("WildlifeHabitat", habitatSchema);
const Observation = model("WildlifeObservation", observationSchema);
const Patrol = model("WildlifePatrol", patrolSchema);
const Incident = model("WildlifeIncident", incidentSchema);

export const conservationRouter = Router();
conservationRouter.use(authenticate);

const speciesInput = z.object({
  scientificName: z.string().trim().min(3).max(180),
  commonName: z.string().trim().min(2).max(140),
  taxonomy: z.object({ kingdom: z.string().max(80).optional(), phylum: z.string().max(80).optional(), class: z.string().max(80).optional(), order: z.string().max(80).optional(), family: z.string().max(80).optional(), genus: z.string().max(80).optional() }).optional(),
  conservationStatus: z.enum(["not_evaluated","least_concern","near_threatened","vulnerable","endangered","critically_endangered","extinct_in_wild","locally_extirpated"]).optional(),
  populationTrend: z.enum(["increasing","stable","decreasing","unknown"]).optional(),
  nativeRange: z.array(z.string().trim().min(2).max(100)).max(100).optional(),
  notes: z.string().max(2000).optional()
});
const habitatInput = z.object({
  code: z.string().trim().min(2).max(32).regex(/^[a-zA-Z0-9-]+$/),
  name: z.string().trim().min(2).max(140),
  ecosystem: z.enum(["forest","grassland","wetland","marine","freshwater","mountain","desert","coastal","other"]),
  protectedAreaId: z.string().optional(),
  condition: z.enum(["good","fair","degraded","critical","unknown"]).optional(),
  areaHectares: z.number().positive().max(100000000).optional(),
  description: z.string().max(2000).optional()
});
const observationInput = z.object({
  speciesId: z.string().min(1), protectedAreaId: z.string().optional(), habitatId: z.string().optional(),
  observedAt: z.string().datetime(), count: z.number().int().min(1).max(1000000).optional(),
  confidence: z.enum(["low","medium","high"]).optional(),
  coordinates: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }),
  locationDescription: z.string().max(300).optional(),
  evidence: z.array(z.object({ kind: z.enum(["photo_reference","video_reference","document_reference","field_note"]), reference: z.string().trim().min(1).max(500), capturedAt: z.string().datetime().optional(), note: z.string().max(300).optional() })).max(20).optional(),
  provenance: z.object({ source: z.enum(["ranger","researcher","partner","import"]), sourceReference: z.string().max(120).optional() }),
  notes: z.string().max(2000).optional()
});
const patrolInput = z.object({
  reference: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9-]+$/),
  protectedAreaId: z.string().min(1), leadUserId: z.string().min(1),
  scheduledStart: z.string().datetime(), scheduledEnd: z.string().datetime(), routeNotes: z.string().max(2000).optional()
});
const incidentInput = z.object({
  reference: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9-]+$/),
  protectedAreaId: z.string().min(1), patrolId: z.string().optional(),
  category: z.enum(["poaching","wildlife_conflict","habitat_loss","wildfire","pollution","injured_animal","illegal_activity","other"]),
  severity: z.enum(["low","moderate","high","critical"]), description: z.string().trim().min(5).max(2000),
  occurredAt: z.string().datetime(), coordinates: z.object({latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180)}).optional()
});

async function audit(request: any, action: string, type: string, id: string, metadata: Record<string, unknown> = {}) {
  await AuditEvent.create({ organizationId: request.auth.org, actorUserId: request.auth.sub, action, resourceType: type, resourceId: id, metadata });
}
function listQuery(request: any) {
  const page = Math.max(1, Math.min(100000, Number(request.query.page) || 1));
  const limit = Math.max(1, Math.min(50, Number(request.query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
async function list(Model: mongoose.Model<any>, request: any, response: any, extra: Record<string, unknown> = {}) {
  const {page,limit,skip} = listQuery(request);
  const filter = { organizationId: request.auth.org, ...extra };
  const [data,total] = await Promise.all([Model.find(filter).sort({createdAt:-1}).skip(skip).limit(limit).lean(),Model.countDocuments(filter)]);
  response.json({data,pagination:{page,limit,total,pages:Math.ceil(total/limit)}});
}
async function ensureArea(org: unknown, id?: string) {
  if (!id) return null;
  const area = await mongoose.model("ProtectedArea").findOne({_id:id,organizationId:org}).select("_id").lean();
  return area ? (area as any)._id : undefined;
}

conservationRouter.get("/species", requirePermission("species:read"), asyncHandler((req,res)=>list(Species,req,res)));
conservationRouter.post("/species", requirePermission("species:create"), asyncHandler(async(req,res)=>{
  const parsed=speciesInput.safeParse(req.body); if(!parsed.success){res.status(400).json({error:{message:"Invalid species record",issues:parsed.error.flatten(),status:400}});return;}
  const item=await Species.create({...parsed.data,organizationId:req.auth!.org,createdBy:req.auth!.sub});
  await audit(req,"species.created","species",String(item._id),{scientificName:item.scientificName});res.status(201).json({data:item});
}));
conservationRouter.get("/habitats", requirePermission("habitats:read"), asyncHandler((req,res)=>list(Habitat,req,res)));
conservationRouter.post("/habitats", requirePermission("habitats:create"), asyncHandler(async(req,res)=>{
  const parsed=habitatInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{message:"Invalid habitat record",issues:parsed.error.flatten(),status:400}});return;}
  const area=await ensureArea(req.auth!.org,parsed.data.protectedAreaId);if(parsed.data.protectedAreaId&&!area){res.status(404).json({error:{message:"Protected area not found",status:404}});return;}
  const item=await Habitat.create({...parsed.data,code:parsed.data.code.toUpperCase(),protectedAreaId:area??null,organizationId:req.auth!.org,createdBy:req.auth!.sub});
  await audit(req,"habitat.created","habitat",String(item._id),{code:item.code});res.status(201).json({data:item});
}));
conservationRouter.get("/observations", requirePermission("observations:read"), asyncHandler((req,res)=>list(Observation,req,res,req.query.speciesId?{speciesId:req.query.speciesId}:{})));
conservationRouter.post("/observations", requirePermission("observations:create"), asyncHandler(async(req,res)=>{
  const parsed=observationInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{message:"Invalid wildlife observation",issues:parsed.error.flatten(),status:400}});return;}
  const org=req.auth!.org;const species=await Species.findOne({_id:parsed.data.speciesId,organizationId:org}).select("_id").lean();
  const area=await ensureArea(org,parsed.data.protectedAreaId);const habitat=parsed.data.habitatId?await Habitat.findOne({_id:parsed.data.habitatId,organizationId:org}).select("_id").lean():null;
  if(!species|| (parsed.data.protectedAreaId&&!area) || (parsed.data.habitatId&&!habitat)){res.status(404).json({error:{message:"Species, protected area or habitat not found in this organization",status:404}});return;}
  const item=await Observation.create({...parsed.data,observedAt:new Date(parsed.data.observedAt),evidence:parsed.data.evidence?.map(e=>({...e,capturedAt:e.capturedAt?new Date(e.capturedAt):undefined})),organizationId:org,recordedBy:req.auth!.sub});
  await audit(req,"observation.submitted","observation",String(item._id),{speciesId:String(item.speciesId),source:item.provenance.source});res.status(201).json({data:item});
}));
conservationRouter.get("/patrols", requirePermission("patrols:read"), asyncHandler((req,res)=>list(Patrol,req,res,req.query.status?{status:req.query.status}:{})));
conservationRouter.post("/patrols", requirePermission("patrols:create"), asyncHandler(async(req,res)=>{
  const parsed=patrolInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{message:"Invalid patrol plan",issues:parsed.error.flatten(),status:400}});return;}
  if(new Date(parsed.data.scheduledEnd)<=new Date(parsed.data.scheduledStart)){res.status(400).json({error:{message:"Patrol end must be after start",status:400}});return;}
  const area=await ensureArea(req.auth!.org,parsed.data.protectedAreaId);const lead=await Membership.findOne({organizationId:req.auth!.org,userId:parsed.data.leadUserId,status:"active",role:{$in:["owner","admin","conservation_manager","field_officer"]}}).select("_id").lean();if(!area||!lead){res.status(404).json({error:{message:"Protected area or eligible patrol lead not found in this organization",status:404}});return;}
  const item=await Patrol.create({...parsed.data,protectedAreaId:area,scheduledStart:new Date(parsed.data.scheduledStart),scheduledEnd:new Date(parsed.data.scheduledEnd),organizationId:req.auth!.org,createdBy:req.auth!.sub});
  await audit(req,"patrol.created","patrol",String(item._id),{reference:item.reference});res.status(201).json({data:item});
}));
conservationRouter.patch("/patrols/:id/status", requirePermission("patrols:update"), asyncHandler(async(req,res)=>{
  const status=z.enum(["in_progress","completed","cancelled"]).safeParse(req.body?.status);if(!status.success){res.status(400).json({error:{message:"Invalid patrol status",status:400}});return;}
  const item=await Patrol.findOne({_id:req.params.id,organizationId:req.auth!.org});if(!item){res.status(404).json({error:{message:"Patrol not found",status:404}});return;}
  const transitions:Record<string,string[]>={planned:["in_progress","cancelled"],in_progress:["completed","cancelled"],completed:[],cancelled:[]};
  if(!transitions[item.status]?.includes(status.data)){res.status(409).json({error:{message:"Patrol status transition is not allowed",status:409}});return;}
  item.status=status.data;if(status.data==="in_progress")item.startedAt=new Date();if(status.data==="completed")item.completedAt=new Date();await item.save();
  await audit(req,"patrol.status_changed","patrol",String(item._id),{status:status.data});res.json({data:item});
}));
conservationRouter.get("/incidents", requirePermission("incidents:read"), asyncHandler((req,res)=>list(Incident,req,res,req.query.status?{status:req.query.status}:{})));
conservationRouter.post("/incidents", requirePermission("incidents:create"), asyncHandler(async(req,res)=>{
  const parsed=incidentInput.safeParse(req.body);if(!parsed.success){res.status(400).json({error:{message:"Invalid incident report",issues:parsed.error.flatten(),status:400}});return;}
  const org=req.auth!.org;const area=await ensureArea(org,parsed.data.protectedAreaId);const patrol=parsed.data.patrolId?await Patrol.findOne({_id:parsed.data.patrolId,organizationId:org}).select("_id").lean():null;
  if(!area||(parsed.data.patrolId&&!patrol)){res.status(404).json({error:{message:"Protected area or patrol not found in this organization",status:404}});return;}
  const item=await Incident.create({...parsed.data,occurredAt:new Date(parsed.data.occurredAt),protectedAreaId:area,patrolId:patrol ? (patrol as any)._id : null,organizationId:org,reportedBy:req.auth!.sub,createdBy:req.auth!.sub});
  await audit(req,"incident.reported","incident",String(item._id),{reference:item.reference,severity:item.severity});res.status(201).json({data:item});
}));

conservationRouter.get("/intelligence/monitoring", requirePermission("conservation:analytics"), asyncHandler(async(req,res)=>{
  const org=req.auth!.org;const now=new Date();const currentStart=new Date(now.getTime()-30*86400000);const previousStart=new Date(now.getTime()-60*86400000);
  const observations=await Observation.find({organizationId:org,observedAt:{$gte:previousStart,$lt:now}}).select("speciesId observedAt count confidence status").lean();
  const species=await Species.find({organizationId:org}).select("commonName scientificName conservationStatus populationTrend").sort({commonName:1}).lean();
  const data=species.map((item:any)=>{
    const records=observations.filter((o:any)=>String(o.speciesId)===String(item._id));
    const current=records.filter((o:any)=>new Date(o.observedAt)>=currentStart);
    const previous=records.filter((o:any)=>new Date(o.observedAt)<currentStart);
    const trend=compareObservationWindows(current.length,previous.length);
    return {_id:item._id,commonName:item.commonName,scientificName:item.scientificName,conservationStatus:item.conservationStatus,recordedPopulationTrend:item.populationTrend,currentWindowRecords:current.length,previousWindowRecords:previous.length,currentReportedCount:current.reduce((n:number,o:any)=>n+o.count,0),previousReportedCount:previous.reduce((n:number,o:any)=>n+o.count,0),comparison:trend,highConfidenceRecords:records.filter((o:any)=>o.confidence==="high").length,verifiedRecords:records.filter((o:any)=>o.status==="verified").length};
  });
  const [habitatPressure,incidentCounts]=await Promise.all([
    Incident.aggregate([{$match:{organizationId:new mongoose.Types.ObjectId(String(org)),status:{$nin:["resolved","closed"]}}},{$group:{_id:"$protectedAreaId",openIncidents:{$sum:1},criticalIncidents:{$sum:{$cond:[{$eq:["$severity","critical"]},1,0]}}}}]),
    Incident.aggregate([{$match:{organizationId:new mongoose.Types.ObjectId(String(org))}},{$group:{_id:"$status",count:{$sum:1}}}])
  ]);
  res.json({data,habitatPressure,incidentCounts,window:{currentStart,previousStart,end:now},note:"These are counts of submitted observation records and reported individuals in the database, not wildlife population estimates or independently verified ecological trends."});
}));
conservationRouter.patch("/incidents/:id/response", requirePermission("incidents:update"), asyncHandler(async(req,res)=>{
  const parsed=z.object({status:z.enum(["under_review","actioned","resolved","closed"]),notes:z.string().trim().min(5).max(2000),assignedToUserId:z.string().optional()}).safeParse(req.body);
  if(!parsed.success){res.status(400).json({error:{message:"Incident response status, notes or assignee are invalid",issues:parsed.error.flatten(),status:400}});return;}
  const item=await Incident.findOne({_id:req.params.id,organizationId:req.auth!.org});
  if(!item){res.status(404).json({error:{message:"Incident not found in this organization",status:404}});return;}
  if(!canTransitionIncident(item.status,parsed.data.status)){res.status(409).json({error:{message:"Incident response transition is not permitted",status:409}});return;}
  let assignedToUserId=item.assignedToUserId;
  if(parsed.data.assignedToUserId){const membership=await Membership.findOne({organizationId:req.auth!.org,userId:parsed.data.assignedToUserId,status:"active",role:{$in:["owner","admin","conservation_manager","field_officer"]}}).select("userId").lean();if(!membership){res.status(404).json({error:{message:"Assignee must be an active conservation team member",status:404}});return;}assignedToUserId=(membership as any).userId;}
  const previous=item.status;item.status=parsed.data.status;item.resolutionNotes=parsed.data.notes;item.assignedToUserId=assignedToUserId;
  item.responseHistory.push({fromStatus:previous,toStatus:item.status,actorId:req.auth!.sub,assignedToUserId,notes:parsed.data.notes,at:new Date()} as any);
  await item.save();await audit(req,"incident.response_updated","incident",String(item._id),{from:previous,to:item.status,assignedToUserId:assignedToUserId?String(assignedToUserId):null});
  res.json({data:item});
}));
conservationRouter.get("/incidents/:id/history", requirePermission("incidents:read"), asyncHandler(async(req,res)=>{
  const item=await Incident.findOne({_id:req.params.id,organizationId:req.auth!.org}).select("_id responseHistory");
  if(!item){res.status(404).json({error:{message:"Incident not found",status:404}});return;}
  res.json({data:item.responseHistory??[]});
}));
conservationRouter.get("/summary", requirePermission("conservation:analytics"), asyncHandler(async(req,res)=>{
  const org=req.auth!.org;
  const [species,habitats,observations,patrols,openIncidents,criticalIncidents]=await Promise.all([
    Species.countDocuments({organizationId:org}),Habitat.countDocuments({organizationId:org}),Observation.countDocuments({organizationId:org}),
    Patrol.countDocuments({organizationId:org,status:{$in:["planned","in_progress"]}}),Incident.countDocuments({organizationId:org,status:{$in:["reported","under_review","actioned"]}}),Incident.countDocuments({organizationId:org,severity:"critical",status:{$nin:["resolved","closed"]}})
  ]);
  res.json({data:{species,habitats,observations,activePatrols:patrols,openIncidents,criticalIncidents}});
}));
