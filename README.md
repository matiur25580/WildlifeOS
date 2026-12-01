# WildlifeOS

**Enterprise wildlife conservation and biodiversity intelligence platform.**

WildlifeOS gives conservation organizations an organization-scoped workspace for protected landscapes, species and habitat records, field observations, ranger patrols and environmental incident response.

## Milestone status
- **M1 — Enterprise foundation:** merged.
- **M2 — Identity and protected-area registry:** merged.
- **M3 — Biodiversity and habitat intelligence:** implemented in the current milestone PR.
- **M4 — Ranger field operations and incident intelligence:** implemented in the current milestone PR.

## Technology
React 18, TypeScript, Vite, Node.js 22, Express 4, MongoDB 7, Mongoose 8, Zod, salted scrypt, HMAC access tokens, hashed rotating refresh sessions, Helmet, explicit CORS, rate limiting and GitHub Actions.

## M3 capabilities
- Species catalogue with taxonomy, conservation status, population trend and native range.
- Habitat/ecosystem registry linked to tenant-owned protected areas.
- Observation intake with timestamp, count, confidence, validated coordinates, source provenance and evidence references.
- Tenant-scoped indexes, RBAC, pagination and append-oriented audit events.

## M4 capabilities
- Ranger patrol planning, scheduling, lead, checkpoint coordinate records and validated lifecycle transitions.
- Incident reporting for poaching, wildlife conflict, habitat loss, wildfire, pollution, injured animals and illegal activity.
- Severity and incident status tracking, optional patrol linkage and conservation summary counts.

## API
All endpoints are under `/api/v1/conservation` and require a bearer access token.
| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/species` | List and create species |
| GET/POST | `/habitats` | List and create habitats |
| GET/POST | `/observations` | List and submit observations |
| GET/POST | `/patrols` | List and plan patrols |
| PATCH | `/patrols/:id/status` | Apply an allowed patrol transition |
| GET/POST | `/incidents` | List and report incidents |
| GET | `/summary` | Tenant-scoped operational counts |

List endpoints support `page` and `limit`; observation listing can filter by `speciesId`; patrol and incident lists can filter by `status`. The authenticated organization is always derived from the access token and active membership.

## Safe data boundaries
Observation evidence stores metadata and a reference supplied by an authorized user; there is no upload pipeline or remote-file fetch. Coordinates are validated numeric field records, not a live tracking service. The summary endpoint reports database counts, not population estimates, ecological predictions or verified scientific conclusions.

## Local development
Copy `.env.example` to `.env`, replace development secrets, start MongoDB with `docker compose up -d mongodb`, run `npm install`, then `npm run dev`. Run `npm run typecheck`, `npm test` and `npm run build` for validation.

## Not included
No deployment, offline synchronization, route map rendering, external biodiversity integration, automated alerts, predictive analytics, or immutable audit retention is claimed.
