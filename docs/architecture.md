# Architecture

WildlifeOS is a TypeScript npm-workspaces monorepo with a React/Vite client and Express API backed by MongoDB/Mongoose.

## Trust boundaries
- The browser communicates only with the API; it never connects directly to MongoDB.
- The API verifies bearer tokens and reloads user, organization and active membership on authenticated requests.
- Tenant identity is derived from signed claims and validated membership; client-supplied organization IDs are never trusted.
- Every conservation query and mutation scopes records to the authenticated organization.
- Passwords use salted scrypt; short-lived access tokens use HMAC-SHA256; refresh tokens are opaque, hashed at rest and rotated/revoked.
- Mutations append organization-scoped audit events.

## Domain model
- Organization, User, Membership and RefreshSession provide identity and tenant boundaries.
- ProtectedArea is the root geography reference with organization-scoped unique codes.
- WildlifeSpecies stores scientific/common names, taxonomy, conservation status, trend and native range.
- WildlifeHabitat stores ecosystem type, condition, area and an optional same-tenant protected-area reference.
- WildlifeObservation references a same-tenant species and optional habitat/protected area; stores observation time, count, confidence, coordinates, provenance and safe evidence references.
- WildlifePatrol records area, lead, schedule, checkpoint coordinates and a constrained lifecycle.
- WildlifeIncident records category, severity, description, occurrence time, optional coordinates and optional same-tenant patrol.

## Security and integrity
Species scientific names, habitat codes, patrol references and incident references use organization-scoped compound unique indexes. API inputs are validated with Zod and coordinates are bounded by latitude/longitude ranges. Evidence is represented only by metadata/reference strings; this milestone does not introduce uploads or trust arbitrary remote files. Patrol state changes are allow-listed; completed/cancelled patrols cannot be restarted. All linked records are resolved within the authenticated organization before writes.

## Operational limitations
The current summary endpoint provides record counts, not scientific population estimates or predictive models. Checkpoint coordinates are recorded as field data; route mapping, offline sync, immutable/WORM audit storage, partner exchange, alert delivery and external biodiversity APIs remain future work. Production operation still needs TLS, backups, monitoring, secret management, retention policies and an independent security review.

## Rescue case closeout (M13)
- `WildlifeRescueCaseCloseout` stores one tenant-scoped closeout proposal per rescue case, with the outcome, care summary, follow-up disposition, safe evidence pointers, reviewer decision and current snapshot.
- `WildlifeRescueCaseCloseoutEvent` stores ordered, append-only proposal, resubmission, approval and return events.
- Rescue cases retain manager-recorded follow-up resolutions for observations independently marked follow-up-required. Each resolution records whether the concern was resolved or accepted as a documented exception, with reviewer identity and rationale.
- Proposal snapshots capture source case assessment, care entries, release decision, monitoring reviews and follow-up resolutions. Resubmission appends a new snapshot version; prior snapshots remain available.
- Approval rechecks source eligibility and source version, then transactionally closes the source case and records closeout, event and audit state. MongoDB replica-set or sharded deployment is required for transactions.


## Restoration outcome verification (M14)
- `RestorationOutcomeReview` stores one organization-scoped review per completed habitat restoration item, including a point-in-time source snapshot, separate arithmetic target/actual indicators, safe evidence-reference metadata and decision state.
- `RestorationOutcomeReviewEvent` stores ordered, append-only proposal, resubmission and decision events. Each mutation also appends the standard organization-scoped audit event.
- Reviewers must be independent of the proposer, original source creator and assigned field member. Approval rechecks source version and snapshot and uses optimistic version comparison.
- Evidence references are opaque identifiers only. No file upload, remote fetch, ecological scoring or scientific certification is implemented.
