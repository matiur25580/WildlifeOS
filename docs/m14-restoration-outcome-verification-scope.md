# M14 — Habitat restoration outcome verification & evidence review

## Purpose and boundary
Add an auditable review step after a habitat restoration intervention is marked completed. A field team submits a point-in-time outcome record; an independent conservation manager checks that the measured values and supporting references are complete and either approves the record or returns it for correction.

This is a records-governance workflow. It does not determine ecological success, habitat recovery, biodiversity gain, carbon impact, regulatory compliance or scientific validity. Measurements and evidence references remain user-supplied and require qualified field verification outside this software.

## Eligibility and source integrity
- Only a tenant-owned restoration work item with status `completed` can be proposed.
- The linked project, protected area and optional habitat must still belong to the same authenticated organization.
- At least one measured outcome already recorded on the source work item is required: actual restored area or actual plant count.
- A proposal captures the source work item version, target metrics, actual metrics, outcome notes, project/area/habitat references and opaque evidence metadata.
- A source item can have one active review record; returned proposals can be resubmitted as a new immutable snapshot version.
- Approval is rejected if the source restoration record changed after proposal.

## Deterministic review indicators
- Completeness: target and actual metric pairs are compared only when both values exist.
- Area attainment and plant-count attainment are calculated independently as actual / target, where target is greater than zero.
- A target with no corresponding actual value is reported as not supplied, never assumed to be zero.
- Actual values exceeding targets are flagged for reviewer attention, not automatically treated as success.
- No combined score, ecological impact estimate or pass/fail threshold is generated.

## Workflow
1. An active field team member or conservation manager proposes an outcome review for a completed restoration item.
2. The proposal records a reasoned field summary, safe evidence references and immutable source snapshot.
3. A conservation manager independent of proposer, restoration assignee and original creator approves or returns the proposal with a substantive rationale.
4. Approval revalidates the current source version and records the decision; it does not modify the original measurements or claim scientific validation.
5. A returned proposal may be resubmitted with a fresh source snapshot. Prior versions and decision events remain available.
6. Expected-version checks reject stale or duplicate decisions with HTTP 409.

## API
All endpoints require authenticated tenant membership under `/api/v1/conservation/restoration-reviews`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Bounded, paginated review register with status filter |
| GET | `/:id` | Tenant-scoped review detail and ordered events |
| POST | `/restoration/:restorationId/proposals` | Create one eligible outcome-review proposal |
| PATCH | `/:id/decision` | Independent manager approval or return |
| PATCH | `/:id/resubmit` | Resubmit returned review with fresh snapshot and expected version |

Evidence values are opaque `vault://`, `s3://` or `gs://` references only. No upload, URL fetch, object-store credential handling or file-content validation is introduced.

## Security and integrity
- Organization scope is derived exclusively from authenticated membership claims; request-body organization IDs are not accepted.
- All restoration/project/area/habitat references are resolved within the authenticated organization.
- Unique organization/restoration index prevents duplicate reviews.
- Reviewer must differ from proposer, assigned field member and source creator.
- Snapshots and ordered events are append-only; decisions use optimistic concurrency.
- Every mutation appends an organization-scoped audit event.
- Source-version revalidation prevents approving stale outcome data.

## UI and validation
- Field workspace to submit outcome summary and evidence references.
- Manager queue/detail view with target-versus-actual indicators and approve/return controls.
- Unit tests for eligibility, metric calculation, reviewer separation and evidence-reference validation.
- API authorization, tenant-isolation and stale-version tests where the repository's existing test setup supports them.
- README, roadmap, architecture, API and security documentation.

## Production gate
The workflow remains an internal review register. MongoDB-backed multi-user integration tests, adversarial cross-tenant tests, evidence-vault integration, operational backups/retention and independent conservation/scientific review remain outside this milestone. No production deployment or ecological certification is implied.
