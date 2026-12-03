# M12 — Post-release follow-up oversight

## Purpose
Provide conservation managers with a tenant-scoped summary of post-release monitoring evidence and a bounded queue of observations that an independent manager has explicitly marked as requiring follow-up.

## API
- `GET /api/v1/conservation/rescue-cases/monitoring-oversight`
- Requires an authenticated role permitted to read rescue cases.
- Aggregations match the authenticated organization and released rescue cases before unwinding monitoring observations.
- Returns released-case and observation counts, pending independent reviews, verified and follow-up-required decisions, field-recorded outcomes, review coverage, and up to 50 oldest manager-confirmed follow-up entries.
- Follow-up queue ordering is by observation date ascending with a stable case identifier tie-breaker.

## Dashboard
The monitoring review workspace displays released cases, observation volume, pending review count, review coverage and manager-confirmed follow-up items with reviewer rationale.

## Definitions and boundaries
- Review coverage is the percentage of monitoring entries with a recorded independent decision (verified or follow-up required).
- Field outcomes (healthy, needs follow-up, unobserved, deceased) are displayed as operator-entered observations; they are not independently inferred.
- The follow-up queue includes only entries explicitly marked `follow_up_required` by an independent manager.
- This milestone does not predict survival, population change, ecological impact or conservation effectiveness; it does not dispatch field teams or external notifications.
