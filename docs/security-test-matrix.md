# API security and regression test matrix

This document distinguishes automated evidence already in the repository from security scenarios that still require dedicated fixtures or external infrastructure. A passing unit test suite is not a security certification.

## Current automated test inventory

| Test file | Coverage represented |
|---|---|
| `apps/api/src/app.test.ts` | Health endpoint, versioned service identity and JSON 404 |
| `apps/api/src/security/security.test.ts` | Password hashing/verification, access-token tamper rejection and permission matrix |
| `apps/api/src/conservation.test.ts` | Conservation-domain rules and/or registry behavior (inspect test source for exact assertions) |
| `apps/api/src/conservation-intelligence.test.ts` | Deterministic monitoring comparison and incident-pressure calculations |
| `apps/api/src/conservation-projects.test.ts` | Project/restoration lifecycle and budget invariants |
| `apps/api/src/post-release-oversight.test.ts` | Monitoring follow-up oversight calculations |
| `apps/api/src/rescue-release.test.ts` | Release-readiness and release authorization rules |
| `apps/api/src/rescue-closeout.test.ts` | Rescue closeout eligibility, reviewer independence and evidence-reference policy |
| `apps/api/src/restoration-review.test.ts` | Restoration review eligibility, metrics and independent reviewer rules |

The API foundation suite also performs unauthenticated HTTP smoke checks across protected route groups. These prove that unauthenticated requests are rejected before resource handlers; they do not prove two-tenant isolation under valid credentials.

## Prioritized security validation matrix

| Priority | Scenario | Expected invariant | Evidence/status |
|---|---|---|---|
| P0 | No bearer token on each protected router | HTTP 401; no protected data returned | Covered by app-level route smoke tests |
| P0 | Tenant A reads Tenant B resource by ID | No cross-tenant disclosure; tenant-scoped not-found/denied response | Requires two-tenant MongoDB integration fixture |
| P0 | Tenant A updates/deletes Tenant B resource | No mutation; tenant predicate enforced | Requires two-tenant MongoDB integration fixture |
| P0 | Client forges organizationId in body/query | Tenant derived only from verified membership context | Design is implemented; add adversarial route integration coverage |
| P0 | Inactive user, organization or membership | Validly signed stale token is denied after membership revalidation | Middleware behavior exists; add explicit integration cases |
| P0 | Role outside permission allow-list mutates resource | HTTP 403; no persisted state change | Permission primitive tested; broaden route-level role matrix |
| P0 | Reviewer equals proposer/source creator/assigned field member | Independent review rejected | Domain policies tested; add persisted multi-user integration test |
| P0 | Cross-tenant linked species/area/habitat/user reference | Relationship rejected; no foreign-tenant link created | Some route checks exist; add adversarial integration fixtures |
| P1 | Concurrent stale review decisions/resubmissions | Exactly one expected-version mutation succeeds | Optimistic version checks exist; add concurrent database test |
| P1 | Source restoration/case changes after proposal | Decision rejected; fresh snapshot required | Source snapshot checks exist; add transaction integration test |
| P1 | Transaction fails midway | No partial source closure/event/audit writes | Requires replica-set-backed failure-injection test |
| P1 | Duplicate organization-scoped codes/references | Compound unique index rejects duplicate | Indexes exist; verify duplicate behavior in database test |
| P1 | Invalid coordinates, dates, enums and oversized arrays | Structured 400; no partial write | Zod/Mongoose validation exists; expand request-contract tests |
| P2 | Rate limits across multiple API instances | Shared policy enforces global thresholds | Current limiter is in-process; shared-store integration remains future work |
| P2 | Sensitive location data exposed to broad roles | Disclosure follows least-privilege policy | Requires explicit geospatial data classification and access review |
| P2 | Refresh-token replay after rotation/revocation | Replayed token rejected and session remains revoked | Add lifecycle integration tests against persisted sessions |

## Validation commands

From repository root:

```bash
npm install
npm run typecheck
npm test
npm run build
npm run format:check
```

The CI workflow validates the configured Node.js toolchain. A green run is regression evidence, not proof of production readiness, scientific validity, complete tenant isolation or operational certification.

## Test data safety

Use synthetic organizations, memberships, protected areas, species, field observations and rescue cases. Never place sensitive real-world wildlife coordinates, ranger personal data, production credentials or actual evidence URLs in test fixtures. MongoDB transaction tests must use an isolated replica-set-enabled test service.
