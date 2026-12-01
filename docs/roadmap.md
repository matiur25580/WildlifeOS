# Roadmap

## M1 — Enterprise foundation
- [x] TypeScript npm-workspaces monorepo, React/Vite client, Express API and MongoDB/Mongoose boundary
- [x] Zod environment validation, security middleware, CI, tests, containers and architecture docs

## M2 — Identity and protected-area registry
- [x] Organization registration, owner membership, scrypt password hashing and short-lived signed access tokens
- [x] Hashed rotating refresh sessions, revocation, active account/organization/membership checks
- [x] Role-based protected-area CRUD, tenant-scoped unique codes, search, pagination and audit events
- [x] Responsive React identity and protected-area workspace

## M3 — Biodiversity and habitat intelligence
- [x] Tenant-scoped species catalogue with taxonomy, conservation status, population trend and native range
- [x] Habitat/ecosystem registry linked only to protected areas in the same organization
- [x] Wildlife observation intake with species/habitat/area references, validated coordinates, timestamps, confidence, provenance and evidence-reference metadata
- [x] Compound tenant indexes, pagination, validation, RBAC and audit events
- [x] No direct file upload or client-controlled tenant authority

## M4 — Ranger field operations and incident intelligence
- [x] Planned patrols with protected-area scope, scheduling, lead and checkpoint coordinate schema
- [x] Allow-listed patrol lifecycle transitions with start/completion timestamps
- [x] Environmental and wildlife incident intake with severity, category, optional patrol link and location
- [x] Conservation summary counts for species, habitats, observations, active patrols and open/critical incidents
- [x] Role permissions and automated authorization tests

## M5 — Biodiversity monitoring intelligence
- [x] Compare submitted observation record counts across rolling 30-day windows by species
- [x] Include confidence/verification context and open/critical incident pressure by protected area
- [x] Explicitly avoid population estimates or predictive ecological claims

## M6 — Incident response management
- [x] Controlled incident response lifecycle with active-member assignment
- [x] Append-only response history and tenant-scoped incident audit events
- [x] Response status updates with mandatory notes and authorization checks

## Future milestones
Geospatial boundary drawing and map layers, ranger assignment administration, offline-first field sync, partner data exchange, population estimation, trend models, alert workflows, immutable audit retention, and external biodiversity integrations. These are not represented as implemented.
