# M5/M6 — Monitoring intelligence and incident response

## M5: Biodiversity monitoring intelligence
`GET /api/v1/conservation/intelligence/monitoring` compares the number of observation records submitted in the most recent 30-day window with the preceding 30-day window, grouped by species. It includes recorded conservation status/trend metadata, current/previous record counts, high-confidence and verified record counts, plus open/critical incident pressure by protected area and incident status totals.

A rising/falling/stable label is a comparison of database record counts only. It is not a wildlife population estimate, ecological forecast or proof of abundance change. No external biodiversity source is queried.

## M6: Incident response management
- `PATCH /api/v1/conservation/incidents/:id/response` advances reported → under_review → actioned → resolved → closed.
- Every transition requires a meaningful response note. An optional assignee must be an active organization member with an eligible conservation role.
- `GET /api/v1/conservation/incidents/:id/history` returns the append-only response history.
- All reads and writes are organization-scoped from the authenticated membership; response changes create audit events.

## Boundaries
Incident status is an internal case-management workflow, not a verified law-enforcement outcome or regulator notification. Evidence references remain metadata; no file upload or remote fetch is added. Coordinates are user-submitted field records, not live ranger tracking.
