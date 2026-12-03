# Security controls — M13 rescue closeout

- All closeout and follow-up resolution endpoints require authentication and derive organization scope from the verified access token and active membership.
- Field users may propose only for cases assigned to them (or cases they created when unassigned); conservation managers may propose on behalf of the organization.
- Only owner, admin and conservation_manager roles may record follow-up dispositions or approve/return closeout proposals.
- A closeout reviewer must differ from the proposer, original case creator and assigned case owner.
- Follow-up dispositions require a manager-authored rationale and can be recorded once per observation. An accepted exception remains explicit in the proposal snapshot.
- One closeout per organization/case and unique ordered event sequences are enforced by compound indexes. Expected versions and conditional updates reject stale concurrent decisions.
- Approval transactionally updates the rescue case lifecycle, closeout, event history and audit record. MongoDB replica-set or sharded configuration is required.
- Evidence is reference metadata only. Only vault://, s3:// and gs:// references are accepted; no public URL fetch or binary upload is supported.
- Internal closeout is not a veterinary determination, proof of survival, conservation-impact claim, permit closure or regulator certification.
