# Roadmap

## M1 — Enterprise foundation

- [x] TypeScript npm-workspaces monorepo
- [x] React/Vite web application shell
- [x] Express API with versioned health endpoint
- [x] Zod environment validation and Mongoose connection boundary
- [x] Security middleware and centralized errors
- [x] Automated CI, tests, container definitions, and architecture documentation

## M2 — Identity and initial conservation registry

- [x] Organization registration and owner membership
- [x] Salted scrypt password hashing
- [x] Short-lived HMAC-signed access tokens
- [x] Hashed opaque refresh sessions with rotation, revocation, and HttpOnly cookie delivery
- [x] Active account, organization, and membership checks on authenticated requests
- [x] Role-based permissions for protected-area operations
- [x] Tenant-scoped protected-area registry, compound unique code index, search, filtering, and pagination
- [x] Organization-scoped audit events
- [x] React identity and protected-area management workspace
- [x] Security primitive tests and M2 documentation

## M3 — Conservation intelligence

Planned: species catalogue and taxonomy references, habitat/ecosystem registry, observation intake with evidence metadata, validated geospatial boundaries, and field-data provenance. Domain data contracts and privacy controls must be established before implementation.

## Later milestones

Ranger operations, patrol planning, conservation projects, environmental incidents, geospatial analysis, analytics, partner collaboration, and external biodiversity data integrations. Integrations and analytics will be described as available only after their contracts and tests exist.
