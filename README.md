# WildlifeOS

**Enterprise wildlife conservation and biodiversity intelligence platform.**

WildlifeOS is being built to help conservation organizations coordinate protected-area operations, maintain structured biodiversity information, monitor habitats, and support accountable field work.

## Current status

Milestone 1 establishes the engineering foundation. It does not yet implement production conservation workflows, user identity, operational analytics, geospatial processing, or external integrations.

## Technology

- **Web:** React 18, TypeScript, Vite
- **API:** Node.js 22, Express 4, TypeScript
- **Data:** MongoDB 7, Mongoose 8
- **Validation:** Zod
- **Security baseline:** Helmet, explicit CORS, request-size limit, rate limiting
- **Quality:** TypeScript checks, API smoke tests, automated GitHub Actions
- **Runtime:** Dockerfiles and Docker Compose

## Repository layout

```text
apps/
  api/       Express API and MongoDB connection boundary
  web/       React application
docs/
  architecture.md
  roadmap.md
.github/
  workflows/ci.yml
```

## Local development

Requirements: Node.js 22+, npm, and Docker (for MongoDB).

1. Copy `.env.example` to `.env` and adjust local values if needed.
2. Start MongoDB with `docker compose up -d mongodb`.
3. Install dependencies: `npm install`.
4. Start both applications: `npm run dev`.

The web application is served at `http://localhost:5173`; the API listens at `http://localhost:4000`.

## Quality commands

- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

## API

- `GET /api/v1/health` — HTTP process health response.

The health endpoint does not claim MongoDB readiness. See [architecture](docs/architecture.md) and [roadmap](docs/roadmap.md).

## Configuration and security

Only placeholders belong in `.env.example`. Never commit real credentials, signing keys, production connection strings, or private field data. MongoDB access remains server-side. Configure CORS to the deployed web origin before operating outside local development.

## Deployment

Container definitions are provided as a starting point, not as a completed production deployment. Operators must supply secrets, TLS/ingress, backups, monitoring, retention policies, and environment-specific hardening. No deployment is performed by this repository task.
