# M14 — Habitat restoration outcome verification & evidence review

## Purpose
M14 adds an internal governance review after a habitat restoration work item reaches `completed`. A field team member submits a substantive summary and optional opaque evidence references. An independent conservation manager reviews the point-in-time measurements and either approves the record or returns it for correction.

The system records what was submitted and reviewed; it does not certify ecological recovery, biodiversity gain, carbon impact, regulatory compliance or scientific validity.

## Eligibility and calculation
- Only tenant-owned completed restoration items can be proposed.
- At least one actual measured value (restored hectares or plant count) is required.
- Area and plant target attainment are calculated separately only where both target and actual are present and the target is greater than zero.
- Missing actual values are reported as not supplied; a zero target produces no percentage. Above-target values are flagged for attention.
- No composite score, ecological success threshold or predictive metric is produced.

## Data and lifecycle
- One unique review per organization/restoration item.
- Snapshot stores source version, project/area/habitat references, intervention, target/actual measurements, notes, creator/assignee and source update time.
- Resubmission after return appends a new snapshot version; previous snapshots and ordered events remain.
- Reviewer must differ from proposer, source creator and assigned field member.
- Approval revalidates the source snapshot and uses expected-version compare-and-set.
- Every mutation appends an audit event. Tenant identity is derived from authenticated membership, never request payload.

## API
All endpoints are tenant-authenticated:
- `GET /api/v1/conservation/restoration-reviews`
- `GET /api/v1/conservation/restoration-reviews/:id`
- `POST /api/v1/conservation/restoration-reviews/restoration/:restorationId/proposals`
- `PATCH /api/v1/conservation/restoration-reviews/:id/decision`
- `PATCH /api/v1/conservation/restoration-reviews/:id/resubmit`

Evidence references accept only opaque `vault://`, `s3://` and `gs://` identifiers. No binary upload, remote URL fetch or object-store access is implemented.

## Validation
Pure policy tests cover completion eligibility, missing and invalid measurements, independent review, safe evidence references and arithmetic. CI typecheck, tests and build must be checked against the exact final implementation commit. MongoDB-backed integration, adversarial cross-tenant and multi-user browser testing remain additional production gates.

## Limitations
The review status is an internal administrative decision about record completeness and review, not a scientific endorsement of measured outcomes. Field data and evidence references are user supplied and not independently verified by WildlifeOS.
