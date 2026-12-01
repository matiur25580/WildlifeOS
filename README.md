# WildlifeOS

**Enterprise wildlife conservation and biodiversity intelligence platform.**

WildlifeOS helps conservation organizations coordinate protected-area operations and maintain structured biodiversity information in an organization-scoped workspace.

## Current milestone status

- **M1 — Enterprise foundation:** merged.
- **M2 — Identity and initial conservation registry:** implemented on the current feature branch; awaiting CI and review.

## Technology

- **Web:** React 18, TypeScript, Vite
- **API:** Node.js 22, Express 4, TypeScript
- **Data:** MongoDB 7, Mongoose 8
- **Validation:** Zod
- **Security:** salted scrypt password hashing, HMAC-signed short-lived access tokens, hashed rotating refresh sessions in HttpOnly cookies, Helmet, explicit CORS, rate limiting, and tenant-scoped authorization checks
- **Quality:** TypeScript checks, automated security primitive/API tests, GitHub Actions
- **Runtime:** Dockerfiles and Docker Compose

## M2 capabilities

- Organization registration and login; registering user becomes organization owner.
- Organization membership roles: owner, admin, conservation manager, field officer, researcher, and viewer.
- Active user, organization, and membership status checked on every authenticated API request.
- 15-minute signed access tokens and seven-day opaque refresh sessions with rotation, revocation, and hashed token storage.
- Tenant-scoped protected-area registry with unique organization-scoped codes, designation, country/region, area, establishment date, description, and lifecycle status.
- Search, status filtering, pagination, record detail, controlled updates, and archive-by-inactivation.
- Permission checks on every protected-area operation and organization-scoped audit events.
- Responsive React workspace for registration, login, protected-area creation, search, and status filtering.

## Local development

Requirements: Node.js 22+, npm, and Docker (for MongoDB).

1. Copy `.env.example` to `.env`.
2. Replace both development token secrets with random values for any shared environment. Production refuses the checked-in development defaults.
3. Start MongoDB: `docker compose up -d mongodb`.
4. Install dependencies: `npm install`.
5. Start both applications: `npm run dev`.

Web: `http://localhost:5173`. API: `http://localhost:4000`.

The browser client defaults to `http://localhost:4000/api/v1`. Set `VITE_API_URL` at web build time when the API is hosted elsewhere. The API's `API_CORS_ORIGIN` must match the browser origin.

## Quality commands

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Create organization and owner account |
| POST | `/api/v1/auth/login` | Sign in |
| POST | `/api/v1/auth/refresh` | Rotate refresh session |
| POST | `/api/v1/auth/logout` | Revoke refresh session |
| GET | `/api/v1/auth/me` | Current identity and organization |
| GET | `/api/v1/protected-areas` | Search/list tenant registry |
| POST | `/api/v1/protected-areas` | Create protected area |
| GET | `/api/v1/protected-areas/:id` | Read one protected area |
| PATCH | `/api/v1/protected-areas/:id` | Update permitted fields |
| DELETE | `/api/v1/protected-areas/:id` | Archive by setting inactive |

Protected API calls require `Authorization: Bearer <access-token>`. Refresh tokens are stored only as hashes in MongoDB and sent to the browser as HttpOnly cookies. Passwords and refresh tokens are never returned by the API.

## Role permissions

| Role | Read areas | Create/update | Archive |
|---|---:|---:|---:|
| Owner | Yes | Yes | Yes |
| Admin | Yes | Yes | Yes |
| Conservation manager | Yes | Yes | No |
| Field officer | Yes | No | No |
| Researcher | Yes | No | No |
| Viewer | Yes | No | No |

## Security and operational boundaries

The API derives the organization from the validated access token and active database membership; it never trusts a client-supplied organization ID. All registry reads and writes include the authenticated organization scope. Unique area codes are enforced per organization by a compound index.

The current first-organization registration flow does not yet include invitations, membership administration, MFA, SSO, email verification, or password reset. Audit events are append-oriented application records, but immutable storage/WORM controls are not yet configured. Geospatial boundaries, species records, observations, ranger workflows, and external integrations remain future milestones.

## Deployment

No deployment is performed by this repository task. Before production operation, configure unique secrets, TLS, trusted origins, backups, monitoring, email delivery and recovery flows, operational retention, and a security review.
