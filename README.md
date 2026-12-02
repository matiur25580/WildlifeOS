# WildlifeOS

**Enterprise wildlife conservation and biodiversity intelligence platform.**

WildlifeOS gives conservation organizations an organization-scoped workspace for protected landscapes, species and habitat records, field observations, ranger patrols, environmental incidents, conservation projects, habitat restoration, wildlife rescue and release monitoring.

## Milestone status
- **M1–M8:** enterprise foundation, identity, biodiversity, field operations, monitoring intelligence, incident response, conservation projects and habitat restoration merged.
- **M9:** wildlife rescue and rehabilitation case management.
- **M10:** release authorization and post-release monitoring.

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
