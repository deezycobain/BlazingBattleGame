# Encounter Director V1

`config/encounter-director.json` configures new Road battle attempts. `road.defaults` applies to every stage; `road.stages` can override by stage number. Existing attempts retain their saved enemy configuration even after settings change.

Settings: `composition` (`regular`, `boss`, `mixed`), optional `count` (2–6 regulars), `difficulty` (positive multiplier), `budget`, `bossId`, and `pool` (`id`, positive `weight`, positive `threat`, optional `maps` array). Without count, select 2–6 regulars, with early-stage caps. Boss-only ignores regular count. Only one battle-ready boss is allowed; Anubis is the existing approved boss definition. Impossible pools, budgets and terrain layouts fail explicitly rather than violating the requested composition. Road defaults select regular/mixed/solo-boss encounters at 65%/25%/10%; Castle retains its authored boss objective.

The pure `BlazingEncounterDirector.generate` API takes these settings plus `seed`, `stage` and a content `map`. It uses a seeded PRNG for weighted picks and terrain sampling, reserves enough budget for remaining units, enforces 48px separation and 28px clearance used by the final runtime terrain wrappers (above the content minimum of 18px), and caps scaled stats at 100.

A Road attempt uses `run_id:stage` as the seed and persists the complete result under `run.encounters[stage]` before entering battle. Run cloning preserves earlier configurations across HP/chakra updates, victories and advancement. Refreshing reuses that snapshot. This does not add mid-turn autosaving of all combat state; existing HP/chakra checkpoint semantics remain unchanged.

`BlazingRoadContent.stageConfig(stage)` still returns authored content for tutorials/scripted callers. Generated callers supply `{encounter}`. All existing terrain/opening-tuning wrappers forward those options. Opening-stage balance modifiers still apply to the generated stats.
