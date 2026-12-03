# M11 — Post-release monitoring review governance

## Purpose
Add a controlled, independent review step for field-submitted post-release monitoring observations. The workflow improves accountability without treating operator-entered observations as a veterinary or ecological determination.

## Workflow
- Field team members continue to record dated outcomes against released rescue cases.
- Conservation managers can review each observation once, selecting `verified` or `follow_up_required` and providing a reasoned note.
- The observer cannot review their own entry.
- The decision records reviewer identity and timestamp; conditional database updates prevent duplicate concurrent decisions.
- All records remain scoped to the authenticated organization and generate an audit event.

## API
- PATCH `/api/v1/conservation/rescue-cases/:id/monitoring/:entryId/review`
- Request: `{ "decision": "verified" | "follow_up_required", "notes": "..." }`
- Manager roles only: owner, admin, conservation_manager.
- Existing monitoring entries are immutable after review; a second decision returns conflict.

## UI
The monitoring review workspace lists recent released cases and their observations, showing pending, verified, and follow-up-required states. Managers can submit a decision and rationale from the workspace.

## Boundaries
This is an internal review and follow-up flag only. It does not send alerts, dispatch field teams, alter animal-care plans, determine animal health, issue permits, or provide veterinary advice. Automated alert delivery, GPS tracking, partner exchange, and regulator integrations remain out of scope.
