# M13 — Rescue case outcome & rehabilitation closeout review

## Purpose and boundary
Create a traceable internal closeout after rescue care and any applicable post-release monitoring are recorded. The closeout preserves a point-in-time case snapshot and requires a conservation manager who is independent of the proposer, original case creator and assigned case owner. It does not provide veterinary certification, survival claims, population estimates, ecological-impact determinations, permit closure or replacement for qualified conservation authority.

## Eligibility
- Only tenant-scoped `released` and `not_releasable` cases may be proposed.
- At least one recorded care entry and the matching release decision are required.
- Released cases require at least one post-release monitoring observation, and every observation must have an independent M11 review.
- Each observation marked `follow_up_required` by an independent manager must have a subsequent manager disposition: `resolved` or `accepted_exception`, with a substantive rationale. A manager-approved exception remains visible in the closeout state and unresolved-concerns text; it is not silently treated as completed field work.
- Not-releasable cases require a recorded rejected release decision; post-release monitoring is not applicable.
- A single unique closeout record is allowed per organization and rescue case.

## Workflow
1. The assigned case owner, case creator where unassigned, or conservation manager proposes a closeout.
2. Proposal captures outcome timestamp, care summary, follow-up completion state, unresolved concerns, safe evidence references and a read-only snapshot of the assessment, care entries, release review, monitoring reviews and follow-up dispositions.
3. A manager can approve or return the proposal for follow-up. Reviewer must differ from proposer, case creator and assigned case owner.
4. Approval revalidates source eligibility and source version, then atomically marks the rescue case `closed` and the closeout `approved`.
5. Returned proposals can be resubmitted by the original proposer or a manager after the source records meet the eligibility rules. Every resubmission appends a new versioned snapshot.
6. Stale decisions return HTTP 409; duplicate proposals return HTTP 409.

## API
All endpoints are under `/api/v1/conservation/rescue-closeouts` and require authenticated tenant membership.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Bounded, paginated closeout queue with optional status filter |
| GET | `/:id` | Tenant-scoped closeout and up to 100 ordered decision events |
| POST | `/cases/:caseId/follow-up-resolutions` | Manager-only resolution or documented exception for an M11 follow-up |
| POST | `/cases/:caseId/proposals` | Create one eligible closeout proposal |
| PATCH | `/:id/decision` | Independent manager approval or return-for-follow-up |
| PATCH | `/:id/resubmit` | Resubmit a returned proposal with a fresh snapshot and expected version |

Evidence references accept only opaque `vault://`, `s3://` and `gs://` pointers; public HTTP URLs and path traversal are rejected. No binary upload or remote fetch is implemented.

## Integrity
- Tenant identity is derived from the authenticated access token and active membership, never from request body organization fields.
- Unique organization/case index prevents duplicate closeouts; unique organization/closeout/sequence index protects ordered event history.
- Conditional updates and expected versions prevent duplicate concurrent follow-up dispositions and stale closeout decisions.
- Approval, rescue-case closure, closeout state, append-only event and audit event are written in a MongoDB transaction.
- Snapshot history is appended on each resubmission; original snapshots are retained.
- MongoDB transactions require a replica-set or sharded deployment.
- Unit policy tests cover eligibility, follow-up resolution/exception, independent review and evidence-reference validation. MongoDB-backed API integration, adversarial cross-tenant and multi-user browser tests remain required before production use.

## CI and release gate
The repository CI workflow also targets pull requests whose base is `docs/m13-wildlifeos-scope`, so this stacked implementation receives the same typecheck, API policy tests and production build validation as a main-targeted pull request. A green workflow is necessary but does not replace the outstanding MongoDB-backed integration, adversarial tenant-isolation and multi-user browser tests.
