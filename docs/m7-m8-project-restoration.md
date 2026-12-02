# M7/M8 — Conservation projects and habitat restoration

## M7 — Conservation project governance
- Tenant-scoped projects linked to a protected area and active conservation-manager lead.
- Project objective, date window, funding source, currency, approved budget, expenditure and dated milestones.
- Controlled draft → active → on-hold/completed/cancelled lifecycle; completion requires all milestones complete.
- Expenditure updates require a reason and cannot exceed the approved budget; changes append audit events.
- Paginated project listing and operational summary.

## M8 — Habitat restoration execution
- Restoration work linked to an active project, the same protected area, and optionally a habitat within that area.
- Native planting, invasive removal, erosion control, waterway rehabilitation, wildlife corridor and habitat monitoring interventions.
- Scheduled window, optional field-team assignee, target hectares/plants, measured completion outcomes and notes.
- Controlled planned → in-progress → completed/cancelled lifecycle; completion requires notes and at least one measured outcome.
- Tenant-scoped work history and audit events.

## API
- GET/POST /api/v1/conservation/projects
- PATCH /api/v1/conservation/projects/:id/status
- PATCH /api/v1/conservation/projects/:id/budget
- PATCH /api/v1/conservation/projects/:id/milestones/:milestoneId/complete
- GET/POST /api/v1/conservation/projects/restoration
- PATCH /api/v1/conservation/projects/restoration/:id/status
- GET /api/v1/conservation/projects/summary

## Boundaries
Budgets are operator-entered controls, not accounting ledgers or audited financial statements. Restoration outcomes are user-reported measurements, not independently verified ecological recovery. No GIS boundary analysis, remote sensing, procurement, donor portal, grant compliance certification, offline sync, uploads or deployment is included.
