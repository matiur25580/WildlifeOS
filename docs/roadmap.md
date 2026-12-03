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

## M12 — Post-release follow-up oversight
- [x] Tenant-scoped released-case monitoring aggregation
- [x] Review coverage, pending reviews, field-recorded outcomes and manager-confirmed follow-up counts
- [x] Bounded oldest-first follow-up queue with reviewer rationale
- [x] Oversight metrics, follow-up queue and deterministic calculation tests

## M13 — Rescue case outcome & rehabilitation closeout review (merged)
- [x] Eligibility gates link care history, release decision and independently reviewed post-release observations
- [x] Manager-recorded follow-up resolution or documented exception before closeout
- [x] One tenant-scoped proposal per case, immutable versioned snapshots and append-only decision history
- [x] Independent approve/return decision, optimistic concurrency and transaction-bound case closure/audit
- [x] Closeout register and reviewer workspace with policy tests and API documentation
- [ ] MongoDB-backed integration, cross-tenant adversarial and multi-user browser validation

## M14 — Habitat restoration outcome verification & evidence review (scope)
- [ ] Tenant-scoped outcome review proposals linked to completed restoration interventions
- [ ] Immutable source snapshots for planned targets, measured outcomes, field notes and evidence-reference metadata
- [ ] Deterministic completeness and target-attainment indicators; no ecological impact or biodiversity claims
- [ ] Independent conservation-manager approval or return-for-correction
- [ ] Stale-version protection, append-only review events and audit records
- [ ] Bounded register/detail APIs, React review workspace, policy tests and API/security documentation

## M14 — Habitat restoration outcome verification & evidence review (implementation branch)
- [x] Tenant-scoped outcome proposals for completed restoration interventions
- [x] Immutable source snapshots and safe evidence-reference metadata
- [x] Deterministic separate target/actual area and plant-count indicators without ecological claims
- [x] Independent manager approval/return, stale-source protection and append-only decision events
- [x] Bounded register/detail APIs, React review workspace and policy tests
- [ ] Exact-head CI, MongoDB-backed integration, adversarial tenant-isolation and multi-user browser validation

## Future milestones
Geospatial boundary drawing, offline-first sync, partner exchange, population estimation, trend models, automated alert delivery, immutable audit retention and external biodiversity integrations remain future work.
