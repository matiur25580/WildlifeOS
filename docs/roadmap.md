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
- [x] Tenant-scoped species catalogue, habitat registry and wildlife observation intake
- [x] Compound tenant indexes, pagination, validation, RBAC and audit events

## M4 — Ranger field operations and incident intelligence
- [x] Planned patrols, lifecycle transitions, incident intake and conservation summary counts
- [x] Role permissions and automated authorization tests

## M5 — Biodiversity monitoring intelligence
- [x] Rolling 30-day observation-record comparisons and protected-area incident pressure
- [x] No population estimates or predictive ecological claims

## M6 — Incident response management
- [x] Controlled incident response lifecycle, active-member assignment, append-only response history and audit events

## M7 — Conservation project governance
- [x] Tenant-scoped projects, area and lead validation, milestones, funding metadata and budget guardrails
- [x] Controlled project lifecycle, reasoned expenditure updates and audit events

## M8 — Habitat restoration execution
- [x] Project-linked restoration interventions, protected-area/habitat validation and field assignments
- [x] Controlled work lifecycle, measured outcomes, append-only work history and audit events

## M9 — Wildlife rescue and rehabilitation
- [x] Tenant-scoped rescue intake linked to species, protected areas and compatible habitats
- [x] Assessment, care records, controlled lifecycle, case history and audit events

## M10 — Release authorization and post-release monitoring
- [x] Evidence-based readiness checklist, manager decision and recorded release details
- [x] Post-release observation outcomes, tenant isolation and audit events

## M11 — Post-release monitoring review governance
- [x] Manager-led independent review of field-submitted post-release observations
- [x] Verified versus follow-up-required decisions with reviewer, timestamp and rationale
- [x] Observer/reviewer separation, one-time decisions, tenant scoping and audit events
- [x] Monitoring review workspace and lifecycle tests

## Future milestones
Geospatial boundary drawing, offline-first sync, partner exchange, population estimation, trend models, automated alert delivery, immutable audit retention and external biodiversity integrations remain future work.


## M12 — Post-release follow-up oversight
- [x] Add tenant-scoped released-case monitoring aggregation
- [x] Report review coverage, pending reviews, field-recorded outcomes and manager-confirmed follow-up counts
- [x] Provide a bounded oldest-first follow-up queue with reviewer rationale
- [x] Add oversight metrics and follow-up queue to the monitoring review workspace
- [x] Add deterministic calculation tests and milestone documentation
- [ ] Complete exact-head CI and review
