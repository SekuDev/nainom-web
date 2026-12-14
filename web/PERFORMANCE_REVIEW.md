# Foundation optimization

Baseline: QA workflow 49229842779 completed successfully.

Changes:
- Reuse one daily schedule expansion for progress and timeline. Index recorded dates once per calendar render rather than rescanning log keys for every cell.
- Render daily and weekly collections with document fragments, skip hidden heatmap work on Today.
- Limit initial journal rows to 40 per list; show more reveals all matching records in 40-row increments. Search always covers the full data and no longer rebuilds charts. Returning to the journal resets the initial window.
- Cancel superseded medicine searches and closed label requests; preserve 15-second request bounds and stale-result guards. No persistent medical-content cache.
- Remove fixed backgrounds and costly modal backdrop blur on smaller viewports, retaining color, glass navigation and Flow timing.
- Add large-journal and equivalent-progress tests. Initial row reduction for a 125-note fixture is 125 to 40, not a measured phone frame-rate claim. Real Android/iOS performance still needs profiling.
- Existing storage format, offline behavior and medical scope preserved.
