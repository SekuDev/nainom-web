# Trust and UpdateCore patch

- Remove development jargon from ordinary UI; distinguish examples and cloud demo from actual records. Keep clear non-personal data limit until protected storage is implemented, and retain source/medication warnings.
- Preserve data schema, storage keys, existing user-entered values and install routing. No automatic data deletion or relabeling of previously entered records.
- UpdateCore: existing background prefetch; ready, activation requested (1/3), active controller (2/3), verified running release (3/3). Percent represents completed steps, not bytes. Build embeds release ID in app and worker. MessageChannel confirms new controller after restart; session marker is time-limited. No completion without verification. Failures permit retry, unsaved forms protected, no forced refresh from another tab. Reduced motion, screen reader status, optional completion feedback.
- Test browser layout, source copy, offline launch, deferred update, open form, progress completion, data persistence.
