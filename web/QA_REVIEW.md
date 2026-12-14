# Foundation quality-control review

Baseline: Foundation runs 49225596543 and 49225767919 both passed. This review adds failure-path coverage beyond green normal-path CI.

- Compare saved snapshot before each local write. Refuse known stale or unreadable data; persistent status, retry transient failures and explicit reload. Protect backup restore with same guard. Best-effort conflict detection, not atomic multi-tab transactions or cloud synchronization.
- Verify backup dose record identifiers, dates and scheduled times. Reject malformed records without overwriting storage.
- Bound date navigation and guard date arithmetic against invalid/out-of-range inputs.
- Prevent updates during backup operations and stale barcode results; clarify medicine label error wording.
- Existing storage key, medical restrictions and infrastructure retained. No claim of protected live storage or clinical validation. Physical Android and production verification outstanding.
