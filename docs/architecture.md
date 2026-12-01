# Architecture

WildlifeOS is organized as an npm-workspaces monorepo.

- `apps/web`: React + TypeScript + Vite presentation layer.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB is accessed through Mongoose from the API service.
- API routes are versioned under `/api/v1`.
- Environment configuration is validated at process startup with Zod.
- Security baseline includes Helmet, explicit CORS origin, JSON body limits, and request rate limiting.
- Errors use a centralized JSON response shape; unknown routes return a consistent 404.

## Runtime boundaries

The web application does not connect directly to MongoDB. Database credentials and other secrets belong only in the API runtime environment. The checked-in `.env.example` contains local placeholders, not credentials.

## Health and readiness

`GET /api/v1/health` confirms that the HTTP process is responding. It is not a database-readiness or dependency-health assertion. A dedicated readiness check can be added when operational requirements are defined.
