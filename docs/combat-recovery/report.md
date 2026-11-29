# Combat recovery and Encounter Director handoff

Branch: `codex/combat-recovery-encounter-director`.
Base: latest `dev` observed at checkout, `00fd0158b89ca4aef039ffb50329dad2a2294428`.
No changes to main, the friend playtest branch, approved character assets, or real player save files. No engine migration or new skeletal renderer. No replacement sprite generation.

## Root causes and recovery

- Source HTML is not the final runtime: many ordered build postprocessors replace animation, roster and UI behavior. The recovery pass runs after those historical integrations and before the required final fighter visual contract.
- Scorpion's approved run previously waited for lazy two-pass normalization on first drag. The recovery resolver preloads/uses the existing direct twelve-frame run. Obito's lazy approved run is warmed. Itachi's approved run already played during the reproduced baseline Road drag; it was retained, not replaced.
- Locked fighter protection targeted `.unitTile`, but the live team editor creates `.teamCandidate`. Assignment now checks ownership immediately, distinguishes locked/available/assigned states, and keeps save validation authoritative.
- Team validation accepted partner-only pairs that the battle builder initialized with an empty front. Front slots are now required; old partner-only saved pairs are promoted in memory without deleting the stored save or granting ownership. Empty reserves remain legal.
- Saving swallowed storage exceptions, so the UI could claim success without persistence. Storage must succeed before the active-team cache changes; the editor reports failures explicitly.
- The final starter-account pass replaced the six-fighter QA roster with three fighters plus empty partners. The QA default is now Itachi/Obito, Lebee/Zabuza, Sub-Zero/Senku. The missing `showTeamScreen` export is restored. All QA storage writes now use a separate namespace, including rewards, progression, collection and Road attempts; the established QA team key remains separate.
- Partner switching retains the existing battle action and adds ready-kind/null/empty/dead-reserve guards. Real Road portrait swaps and existing non-Road paired-team checks pass.
- Five Road content wrappers discarded new encounter options, and Lantern Garden reapplied fixed anchors. They now forward options and preserve generated positions. Generation uses 28px clearance to match final runtime constraints.

## Delivered behavior

Gold pulsing slot border, four corner markers, immediate portrait replacement, short assignment confirmation, assigned checkmarks with pair/slot labels, unsaved indicator, explicit save confirmation/failure, supported-device vibration, mobile touch targets, and reduced-motion handling.

Configurable Encounter Director supports 2–6 regular enemies, one boss alone, and one boss with 2–6 regular enemies. It enforces weighted/map-filtered pools, budgets, difficulty/stat ceilings, deterministic seeds, valid separated terrain positions and at most one battle-ready boss. Road defaults remain regular encounters; Castle keeps its authored boss objective. Configuration: `config/encounter-director.json`.

Each Road stage's complete generated configuration is saved under `run.encounters[stage]` before battle and retained by run cloning. Refresh does not reroll it. HP/chakra checkpoints, progression, rewards and stat caps remain in the existing systems. This does not add mid-turn combat autosaving. Authored `stageConfig(stage)` remains available to scripted/tutorial callers.

Animation inventory covers 31 definitions. See `animation-inventory.json`, `animation-inventory.md`, `production-review.md` and `config/motion-production-templates.json`. Representative visual review is documented separately from full motion approval. No readiness flags were promoted.

## Validation evidence

Passing:

- `npm run validate` and `npm run build`, including all pre-existing validators and the added Encounter Director validator.
- 1,200 seeded map/composition cases; budget limits, one-boss cap, map restrictions, 2–6 regular counts, 28px terrain clearance, 48px separation, invalid input handling and exact saved-config retention across reload/advance.
- Phase 1–2 paired-team and new pointer/touch regression checks passed in Chromium and WebKit before Director integration.
- Final recovery browser checks pass in both engines: assignment, portrait replacement, save/reload, gold border/corners, reduced motion, Road partner swap, actual rendered run frames, locked fighter feedback, empty partners and partner-only legacy-save repair.
- Reference run checks: all three fighters render distinct approved run frames through real pointer gestures in both engines. WebKit Scorpion was rerun separately after the longer reference run stalled.
- Encounter browser checks pass in both engines: exact refresh snapshot, valid terrain, actual battle victory (4 Chromium / 11 WebKit pointer attacks in the recorded attempts), and byte-for-byte isolation of normal account save entries.
- Animation Lab standalone validation and Chromium/WebKit browser tests: playback, scrubbing, comparison, local upload and export.
- Existing presentation, Road mobile visibility, enemy sprite, chain attack, Road pre-FIGHT, battle control, paired-team, Legendary Itachi and Itachi battle smoke families. The Itachi stun test was updated to inspect every living enemy rather than a fixed three-enemy slice; its retry passes both engines.
- Existing Road state validation covers HP/chakra persistence, defeat/failure, victories, advancement and completion. A real pointer-only defeat was not separately driven to completion.

The existing aggregate browser smoke was run. All families were also run independently so one failure could not skip later coverage. The full browser suite is **not green**. Remaining failures:

| Suite | Observed failure |
|---|---|
| Home HUD | Chromium text-boundary assertion for `4,321`; WebKit phone/desktop pass. |
| Home v9 | WebKit exceeded its outer timeout after reporting phone/desktop assertions passed. |
| Brush font | Countdown sampling observed `data-word=3` with glyph `1`. |
| Summon cinematic | Chromium portal-isolation opacity assertion; WebKit passes. |
| Legacy Shinobi | Ten-pull reveal never opens after the single pull; the fixture starts with 3 Embers, below the existing 10-Ember price. No free summons were introduced. |
| Additional Road gameplay | Old camera expectation requires combat scale 1.16 while the final mobile safety path uses scale 1; WebKit camera wait also times out. |

These failures are not represented as passing or conclusively established as pre-existing. They remain outside the targeted recovery assertions. Broad HUD/summon/camera changes were not made.

## Remaining sprite deficiencies

Missing dedicated run/recoil/Jutsu coverage remains widespread. The legacy Sub-Zero basic manifest contains duplicate files. Wong Fei-Hung has overlapping figure content in sampled art; Killua's sampled idle/basic pose sets need mapping review. Purple Scarf Kunoichi's installed idle shows Rogue Kunoichi poses instead of the purple-scarf design. Madara's run is a limited guard/hover loop. Some legacy body frames bake VFX. Anubis lacks a complete dedicated body-motion set, despite its existing battle-ready boss mechanics. The three legacy ghost definitions still lack canonical motion manifests. See the production review for per-unit findings and limits.

## Preview and environment

The built game runs on port 3000, bound to `0.0.0.0`. A live QA tab is retained in shared Chrome at `http://127.0.0.1:3000/?bbAnimationTest=1` (Cloud-local, not a hosted URL for another device). The environment advertises HTTP port 3000 but returns no hosted URL; no external preview URL was invented or production deployment performed.

WebKit required downloaded system libraries extracted under `/tmp`; its local launcher was configured to load them. The initial root installation attempt failed because this environment has no root password. This setup does not change repository dependencies or production code.

The exact delivered commit is available from `git rev-parse HEAD` and the final built `window.BB_BUILD_META.commit`.

## Files changed
- `config/encounter-director.json`
- `config/motion-production-templates.json`
- `docs/combat-recovery/animation-inventory.json`
- `docs/combat-recovery/animation-inventory.md`
- `docs/combat-recovery/encounter-director.md`
- `docs/combat-recovery/production-review.md`
- `docs/combat-recovery/report.md`
- `package.json`
- `runtime/combat/road-round-turns.js`
- `runtime/core/animation-qa-storage.js`
- `runtime/modes/blazing-road-battle-refinements.js`
- `runtime/modes/blazing-road-content.js`
- `runtime/modes/blazing-road-opening-tuning.js`
- `runtime/modes/blazing-road-run.js`
- `runtime/modes/encounter-director.js`
- `runtime/modes/south-sac-boundary-refinement.js`
- `runtime/ui/battle/road-feedback-fixes.js`
- `runtime/ui/inventory/team-feedback.css`
- `scripts/audit-animation-production.mjs`
- `scripts/blazing-road-postprocess.mjs`
- `scripts/combat-recovery-browser-smoke.mjs`
- `scripts/combat-recovery-postprocess.mjs`
- `scripts/encounter-director-browser-smoke.mjs`
- `scripts/itachi-battle-browser-smoke.mjs`
- `scripts/reference-run-browser-smoke.mjs`
- `scripts/road-gameplay-browser-smoke.mjs`
- `scripts/serve-dist.mjs`
- `scripts/team-pair-browser-smoke.mjs`
- `scripts/validate-blazing-road-content.mjs`
- `scripts/validate-encounter-director.mjs`
