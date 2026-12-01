# Architecture

WildlifeOS is an npm-workspaces monorepo with a React web client and an Express API.

## Trust boundaries

- The browser communicates with the API; it never connects directly to MongoDB.
- The API validates bearer access tokens and reloads the user, organization, and membership on each authenticated request.
- The active organization is derived from signed token claims and verified membership. Client-provided organization identifiers are not accepted as tenant authority.
- Registry queries and mutations always include the authenticated organization ID.
- Password hashes use Node.js scrypt with a unique random salt.
- Access tokens are HMAC-SHA256 signed and expire after 15 minutes.
- Refresh tokens are opaque random values. Only HMAC hashes are stored in MongoDB; browser delivery uses an HttpOnly, SameSite cookie with a seven-day expiry. Rotation revokes the prior token before issuing a replacement.
- Production startup rejects the development token-secret defaults.

## Identity model

- Organization: tenant boundary and lifecycle state.
- User: globally unique normalized email and account state.
- Membership: user-to-organization association, role, and membership state.
- RefreshSession: hashed token, expiry, and revocation state.

Current roles: owner, admin, conservation_manager, field_officer, researcher, viewer.

## Conservation registry

ProtectedArea records include organization-scoped code, name, designation, country/region, optional area in hectares, establishment date, description, lifecycle status, and creator/updater references. Compound indexes enforce unique codes per organization and support tenant/status listing. Search uses a bounded, escaped regular expression across selected text fields.

Archive is a status transition to inactive rather than physical deletion. Each create/update/archive operation records an organization-scoped audit event.

## Operational notes and limitations

The M2 bootstrap creates one organization and its owner account. Invitations and membership administration are not implemented yet. Refresh session TTL cleanup is handled by MongoDB's TTL monitor; explicit revocation is also stored. The audit collection is append-oriented through application routes, but database-level immutable retention is not configured.

The current HTTP health endpoint confirms API process availability, not MongoDB readiness. Production deployment still requires TLS, backups, monitoring, secret management, recovery workflows, and environment-specific security review.
