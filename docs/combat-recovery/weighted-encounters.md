# Weighted Road encounters

The existing Director now uses a separate deterministic `seed:composition` roll for normal gameplay: regular 65%, mixed 25%, solo boss 10%. Configure `compositionWeights` in `config/encounter-director.json`; explicit `composition` overrides remain available for authored/configured callers. A complete saved encounter is still reused before considering new settings, so existing active attempts never reroll after this update.

Early stages keep all three outcomes eligible while limiting pressure. Stages 1–3 generate 2–4 regular enemies or a boss plus exactly two regular enemies. Stages 4–5 allow 2–4 regular enemies. Later stages allow 2–6. Explicit count overrides still accept 2–6. Road boss stats scale from 55% of canonical strength at stage 1 to 100% at stage 10, before existing opening-stage tuning. Mixed regular units start at 73% strength and grow to 100%; their threat cost scales by the same factor. Threat budgets reserve capacity for all required units, and invalid custom budgets fail rather than silently changing the requested composition.

Castle does not use this weighted selection and keeps its authored objective and boss stats. Scripted callers still use authored stage content without a generated encounter. Maximum one boss, 100-point stat ceilings, 28px terrain clearance and 48px spawn separation remain enforced.

Tests cover 10,000 normal configured attempts (6,500 regular / 2,520 mixed / 980 solo bosses for the recorded seed set), deterministic results, explicit compositions on all maps, budget/terrain validity, early-stage caps and saved snapshots. Browser tests enter normal Road battles using seeded run-save fixtures, without forcing composition or injecting enemies, and verify all three outcomes in Chromium and WebKit.
