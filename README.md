# WildlifeOS

**Enterprise wildlife conservation and biodiversity intelligence platform.**

WildlifeOS gives conservation organizations an organization-scoped workspace for protected landscapes, species and habitat records, field observations, ranger patrols, environmental incidents, conservation projects, habitat restoration, wildlife rescue and release monitoring.

## Milestone status
- **M1–M13:** enterprise foundation, biodiversity and field operations, conservation projects and restoration, rescue-to-release governance, post-release review, follow-up oversight and rescue case closeout merged.
- **M14:** habitat restoration outcome verification and evidence review (merged).

## Technology
React 18, TypeScript, Vite, Node.js 22, Express 4, MongoDB 7, Mongoose 8, Zod, salted scrypt, HMAC access tokens, hashed rotating refresh sessions, Helmet, explicit CORS, rate limiting and GitHub Actions.

## M9 — Wildlife rescue and rehabilitation
- Register rescue cases linked to tenant-owned species and protected areas, with optional habitat validation.
- Capture intake reason, reported time, location, narrative and optional field-team assignment.
- Manager assessment records condition, findings and treatment plan.
- Append care entries for medical, feeding, rehabilitation and observation activity.
- Controlled case lifecycle, case history, tenant-scoped indexes and audit events.

## M10 — Release authorization and post-release monitoring
- Require stable assessment, recorded care and four explicit readiness checks before release review.
- Manager records approval or rejection, reviewer identity, decision time and rationale; approved release requires an actual release date.
- Capture post-release monitoring outcomes and dated field notes.
- All records remain organization-scoped using authenticated membership claims.

## Safe data boundaries
This is an operational case-management workflow, not veterinary diagnosis, wildlife handling guidance, legal permit management or regulatory approval. Readiness checks and monitoring outcomes are user-entered and not independently verified. No upload pipeline, animal telemetry, GPS collar integration, automated clinical decision support or deployment is included.

## Local development
Copy `.env.example` to `.env`, replace development secrets, start MongoDB with `docker compose up -d mongodb`, run `npm install`, then `npm run dev`. Run `npm run typecheck`, `npm test` and `npm run build` for validation.


---

## Product brief and intended users
WildlifeOS supports conservation NGOs, protected-area managers, biodiversity researchers, ranger teams, wildlife rescue centers, rehabilitation staff and conservation program coordinators. It organizes protected areas, species/habitat records, field observations, patrols, incidents, conservation projects, restoration and wildlife rescue-to-release case management.

## Enterprise capability map
- Tenant-scoped protected-area, species and habitat registries.
- Field observations, ranger patrol planning and environmental incident workflows.
- Conservation project and habitat restoration records.
- Wildlife rescue intake, assessment, append-only care timeline and case lifecycle.
- Role-gated release authorization and dated post-release monitoring outcomes.
- Audit history and organization-scoped access controls.

## Architecture and quality
React/TypeScript/Vite, Express/TypeScript and MongoDB/Mongoose with Zod validation, salted password hashing, expiring access tokens and rotating refresh sessions. Preserve authenticated tenant scope, role-gated decisions, immutable care/event history and explicit provenance for observations. Run typecheck, tests and build scripts; verify CI independently.

- [API v1 reference](docs/api-reference.md) — implemented routes, authorization boundaries, response conventions and integration limits.
- [API security test matrix](docs/security-test-matrix.md) — existing automated evidence and prioritized cross-tenant/integration test gaps.

## Wildlife welfare, privacy and data boundaries
WildlifeOS is a case-management system, not veterinary diagnosis, wildlife handling instruction, legal permit management or regulatory approval. Readiness and monitoring records are user-entered and not independently verified. Avoid publishing sensitive species locations or ranger personal information; apply least privilege, retention controls and careful disclosure review. No animal telemetry, GPS collar integration, clinical decision support, upload pipeline or live agency integration is implied.

## Illustrative dashboard gallery
These 12 vertically arranged panels are **illustrative mockups** with fictional species, protected areas and case data. They are not captured production screens, verified wildlife observations or live tracking data.

![WildlifeOS twelve illustrative dashboard screens](docs/assets/dashboard-gallery.svg)

1. **Conservation operations overview** — Protected landscape status, active cases and field workload.
2. **Protected area registry** — Conservation areas, boundaries and management metadata.
3. **Species and biodiversity catalog** — Species records, conservation status and habitat association.
4. **Habitat observation workspace** — Field observations, location references and review history.
5. **Ranger patrol planning** — Patrol assignments, coverage plans and recorded activity.
6. **Wildlife incident response** — Threat/incident reports, severity, response and resolution.
7. **Conservation project portfolio** — Projects, objectives, milestones and accountable teams.
8. **Habitat restoration monitoring** — Restoration activities, habitat indicators and observations.
9. **Rescue intake and assessment** — Rescue intake, condition assessment and assigned field team.
10. **Rehabilitation care timeline** — Care entries, treatment plan and rehabilitation progress.
11. **Release readiness authorization** — Readiness checklist, independent review and release decision.
12. **Post-release monitoring outcomes** — Dated observations, outcomes and follow-up monitoring.

## Roadmap and production readiness
The milestone sections above describe the delivered scope. Future candidates include secure field evidence storage, offline ranger workflows, verified biodiversity data sources, controlled partner integrations, privacy-aware geospatial access, observability, resilience testing and independent wildlife-welfare/security review. These are not claimed as implemented.


## M14 — Habitat restoration outcome verification & evidence review
- Submit a field outcome summary for completed restoration work with optional safe evidence-reference metadata.
- Compare target and actual restored area / plant counts independently; missing values remain explicitly missing and no composite ecological score is generated.
- Require an independent conservation-manager decision, immutable source snapshots, versioned resubmission, append-only review events and audit history.
- Keep organization scope derived from authenticated membership; no upload pipeline or remote evidence fetch is included.

This workflow reviews the completeness and provenance of operational records only. It does not certify ecological success, biodiversity gain, scientific validity or regulatory compliance.
