# Next Handoff — landscape checkpoint

Start with [master state](PROJECT_MASTER_STATE.md), [checkpoint](CHECKPOINT_WIDESCREEN_V080.md), [known issues](KNOWN_ISSUES.md), [working rules](WORKING_RULES.md).

- Active landscape QA branch: `experiment/johnny-fore-qa`. Start from its current Git head, not from main, the archived snapshots, or old chat history.
- Baseline: `checkpoint/widescreen-v080-2026-12-24`, full source preservation; runtime `334d6dbaf51cba382a7a3fc3b7f8bc8126b4396e`.
- Playtest: https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa. Ordinary widescreen route: https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/widescreen.html. Verify live revision before declaring a test ready.
- Main remains production. Dev remains pre-migration baseline. After viewport/ordinary-mode integration passes agreed gates, consolidate into dev; only promote main with explicit owner approval.
- Retired vertical and earlier experimental builds are retained as snapshots and historical refs. Do not delete until archived and independently approved.

## Next work, in order
1. Moonveil Shrine: existing plate is too narrow on the owner's phone. Reuse approved landscape; naturally outpaint a true ultrawide plate, register horizon/floor, preserve subtle foreground parallax and correct map-specific effects.
2. Fix/diagnose resize smoke at 932×430 and any intermittent Nio recoil timing; verify both engines and actual phone.
3. Full normal-mode landscape integration. Reuse arena renderer and source data/runtime contracts; migrate Nio/Johnny and other approved QA mechanics into canonical units with normal progression, ownership, chakra and save compatibility. Test Home, team, summons, Forge, Road, Castle, results, pause, battles, all maps, enemy/AI, PWA and resize. Preserve a separate explicit QA route. Do not simply redirect the root to QA or globally turn on QA flags.
4. Add enemy roles and distinct encounters/boss mechanics; then passive/team synergies, replayable progression and Frontier slices.

For the complex integration use higher reasoning when needed, but maintain affordable scope and avoid needless rewrites. Update master state/known issues/changelog after meaningful changes.
