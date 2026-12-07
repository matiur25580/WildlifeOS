# WildlifeOS API v1 reference

This reference documents the Express routers mounted by `apps/api/src/app.ts`. It describes the implemented API surface at the current repository revision; route-level Zod schemas and handlers remain authoritative for exact request fields and validation.

## Conventions and trust boundaries

- Base path: `/api/v1`.
- JSON request bodies use `Content-Type: application/json`; request bodies are limited to 1 MB.
- Protected routes require `Authorization: Bearer <access-token>`.
- The API revalidates the user, organization and active membership. Tenant scope comes from verified authentication context; clients must not choose an organization by submitting an `organizationId`.
- IDs are MongoDB ObjectId strings. Linked species, habitats, protected areas, users and source records are resolved inside the authenticated organization.
- Paginated list responses generally use `{ data, pagination: { page, limit, total, pages } }`; other endpoints may return `{ data }`.
- Validation errors are HTTP 400, unauthenticated requests HTTP 401, permission failures HTTP 403, tenant-scoped missing resources HTTP 404 and invalid/stale lifecycle changes HTTP 409.
- The API applies Helmet, explicit credentialed CORS, a global rate limit and a stricter authentication-route rate limit.

## Platform and identity

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health and version |
| POST | `/auth/register` | Public, rate limited | Register user and organization owner membership |
| POST | `/auth/login` | Public, rate limited | Authenticate and issue access/refresh credentials |
| POST | `/auth/refresh` | Refresh session, rate limited | Rotate refresh session |
| POST | `/auth/logout` | Refresh session | Revoke refresh session |
| GET | `/auth/me` | Access token | Return current user, organization and membership context |

Passwords are stored as salted scrypt hashes. Access tokens are short-lived HMAC-signed claims. Refresh tokens are opaque, hashed at rest, rotated and revocable.

## Protected areas

All routes require an access token and the permission shown.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/protected-areas` | `protectedAreas:read` | List tenant protected areas; supports pagination/search filters |
| POST | `/protected-areas` | `protectedAreas:create` | Create a protected area |
| GET | `/protected-areas/{id}` | `protectedAreas:read` | Read one tenant protected area |
| PATCH | `/protected-areas/{id}` | `protectedAreas:update` | Update protected-area metadata |
| DELETE | `/protected-areas/{id}` | `protectedAreas:archive` | Archive a protected area |

## Biodiversity, habitat and field operations

All routes require an access token and permission-based role authorization.

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/conservation/species` | `species:read` | Paginated species catalogue |
| POST | `/conservation/species` | `species:create` | Create species record |
| GET | `/conservation/habitats` | `habitats:read` | Paginated habitat registry |
| POST | `/conservation/habitats` | `habitats:create` | Create habitat linked to an optional same-tenant protected area |
| GET | `/conservation/observations` | `observations:read` | List field observations; optional species filter |
| POST | `/conservation/observations` | `observations:create` | Submit observation, coordinates, provenance and safe evidence references |
| GET | `/conservation/patrols` | `patrols:read` | List patrols; optional status filter |
| POST | `/conservation/patrols` | `patrols:create` | Plan patrol with same-tenant area and eligible lead |
| PATCH | `/conservation/patrols/{id}/status` | `patrols:update` | Apply allowed patrol lifecycle transition |
| GET | `/conservation/incidents` | `incidents:read` | List incidents; optional status filter |
| POST | `/conservation/incidents` | `incidents:create` | Report incident linked to a same-tenant protected area |
| PATCH | `/conservation/incidents/{id}/response` | `incidents:update` | Assign/respond and transition incident |
| GET | `/conservation/incidents/{id}/history` | `incidents:read` | Read incident response history |
| GET | `/conservation/intelligence/monitoring` | `conservation:analytics` | Bounded observation-window and incident-pressure indicators |
| GET | `/conservation/summary` | `conservation:analytics` | Operational record-count summary |

Pagination for conservation registries uses `page` and `limit`; the server bounds the page size. Coordinates are range-validated. Observation evidence fields are opaque reference metadata, not uploaded files or verified source material.

## Conservation projects and habitat restoration

All routes are under `/conservation/projects` and require an access token.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/conservation/projects` | Owner, admin, conservation manager, field officer, researcher, viewer | Paginated project register; optional status filter |
| POST | `/conservation/projects` | Owner, admin, conservation manager | Create project with same-tenant protected area and eligible lead |
| PATCH | `/conservation/projects/{id}/status` | Owner, admin, conservation manager | Change project lifecycle; completion requires completed milestones |
| PATCH | `/conservation/projects/{id}/budget` | Owner, admin, conservation manager | Record reasoned expenditure within approved budget |
| PATCH | `/conservation/projects/{id}/milestones/{milestoneId}/complete` | Owner, admin, conservation manager | Complete milestone with note |
| GET | `/conservation/projects/restoration` | Read roles | List restoration interventions; optional project/status filters |
| POST | `/conservation/projects/restoration` | Owner, admin, conservation manager, field officer | Create restoration work linked to tenant project/area/habitat |
| PATCH | `/conservation/projects/restoration/{id}/status` | Owner, admin, conservation manager, field officer | Progress/complete/cancel work with notes and optional measured outcomes |
| GET | `/conservation/projects/summary` | Read roles | Project and restoration workload counts |

Restoration completion requires at least one measured outcome (area or plant count). Those values are operational records, not scientific proof of ecological success.

## Wildlife rescue, release and monitoring

All routes are under `/conservation/rescue-cases` and require an access token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/conservation/rescue-cases` | List tenant rescue cases |
| POST | `/conservation/rescue-cases` | Record rescue intake linked to same-tenant species and protected area |
| PATCH | `/conservation/rescue-cases/{id}/assessment` | Record manager assessment |
| PATCH | `/conservation/rescue-cases/{id}/care` | Append care activity |
| POST | `/conservation/rescue-cases/{id}/release-review` | Submit readiness review |
| PATCH | `/conservation/rescue-cases/{id}/release-decision` | Record manager release decision |
| POST | `/conservation/rescue-cases/{id}/monitoring` | Append dated post-release observation |
| PATCH | `/conservation/rescue-cases/{id}/monitoring/{entryId}/review` | Independently review monitoring entry |
| GET | `/conservation/rescue-cases/{id}/history` | Read case lifecycle history |
| GET | `/conservation/rescue-cases/monitoring-oversight` | Read follow-up oversight summary and bounded queue |

The route applies role checks for field-team submissions and manager decisions. This is a case-management record, not veterinary diagnosis or animal-handling guidance.

## Rescue closeout governance

All routes are under `/conservation/rescue-closeouts` and require an access token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/conservation/rescue-closeouts` | Paginated closeout register |
| GET | `/conservation/rescue-closeouts/{id}` | Read closeout and version history |
| POST | `/conservation/rescue-closeouts/cases/{caseId}/follow-up-resolutions` | Record manager resolution or reasoned exception for follow-up |
| POST | `/conservation/rescue-closeouts/cases/{caseId}/proposals` | Propose eligible rescue case closeout |
| PATCH | `/conservation/rescue-closeouts/{id}/resubmit` | Resubmit returned proposal with expected version |
| PATCH | `/conservation/rescue-closeouts/{id}/decision` | Independent manager approval/return decision |

Approval rechecks the source case and its snapshot, and commits closeout, ordered event and audit records transactionally. A MongoDB replica set or sharded cluster is required for transaction support.

## Habitat restoration outcome review (M14)

All routes are under `/conservation/restoration-reviews` and require an access token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/conservation/restoration-reviews` | Paginated outcome review register |
| GET | `/conservation/restoration-reviews/{id}` | Read review, snapshot and decision history |
| POST | `/conservation/restoration-reviews/restoration/{restorationId}/proposals` | Propose outcome review for eligible completed restoration |
| PATCH | `/conservation/restoration-reviews/{id}/decision` | Independent manager approve/return decision |
| PATCH | `/conservation/restoration-reviews/{id}/resubmit` | Resubmit returned review with expected version |

The workflow stores a point-in-time source snapshot, separate arithmetic indicators, safe evidence-reference metadata, append-only events and optimistic version checks. It does not generate an ecological score or certify scientific/regulatory outcomes. Evidence references are identifiers only; no file upload or remote fetch is implemented.

## Example request

```http
GET /api/v1/conservation/species?page=1&limit=20
Authorization: Bearer <access-token>
Accept: application/json
```

Example paginated response shape:

```json
{
  "data": [],
  "pagination": { "page": 1, "limit": 20, "total": 0, "pages": 0 }
}
```

## Known integration boundaries

- No file upload pipeline, remote evidence retrieval, animal telemetry or GPS-collar integration.
- No scientific population estimate, predictive ecological model or automated clinical decision support.
- No external agency, permit, partner or biodiversity data exchange.
- Transactional closeout/review decisions require transaction-capable MongoDB infrastructure.
- Exact schemas, enums, role guards and lifecycle conditions are enforced in the source route handlers and domain tests.
