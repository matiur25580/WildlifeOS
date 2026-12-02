# M9/M10 — Wildlife rescue, rehabilitation and release governance

## M9 — Rescue intake and rehabilitation case management
- Tenant-scoped rescue cases linked to an existing species, protected area and optional habitat within the same area.
- Intake reference, reported time, location, reason, narrative and optional eligible team assignment.
- Manager-recorded condition assessment and treatment plan; field-team care entries for medical, feeding, rehabilitation and observation activity.
- Controlled reported → assessed → in-care progression, with append-only case status history and audit events.
- Tenant-bound list filters and case history endpoint.

## M10 — Release authorization and post-release monitoring
- Release review requires a stable assessment, at least one recorded care entry and four explicit readiness checks: veterinary clearance, independent feeding, normal mobility and threat assessment.
- Manager decision is recorded with reviewer, timestamp and reason; approval requires an actual release date.
- Released cases accept dated post-release outcomes: healthy, needs follow-up, unobserved or deceased.
- Tenant-scoped monitoring entries and append-only audit events.

## API
- GET/POST /api/v1/conservation/rescue-cases
- PATCH /api/v1/conservation/rescue-cases/:id/assessment
- PATCH /api/v1/conservation/rescue-cases/:id/care
- POST /api/v1/conservation/rescue-cases/:id/release-review
- PATCH /api/v1/conservation/rescue-cases/:id/release-decision
- POST /api/v1/conservation/rescue-cases/:id/monitoring
- GET /api/v1/conservation/rescue-cases/:id/history

## Safety and scope boundaries
This is an operational record workflow, not a veterinary diagnosis, wildlife handling protocol, legal permit, or regulator approval. Release checklist results are operator-entered and are not independently verified. No GPS collar integration, live animal tracking, emergency dispatch, file upload, clinical decision support, or deployment is included.
