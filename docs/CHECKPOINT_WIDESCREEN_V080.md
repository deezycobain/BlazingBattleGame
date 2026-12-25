# Widescreen combat + full-game shell checkpoint · v0.8.0

**Date:** 2026-12-24 (Pacific time)  
**Status:** approved direction / playable development milestone; not a production release or a fully unified full-game migration.  
**Runtime source commit:** `334d6dbaf51cba382a7a3fc3b7f8bc8126b4396e`  
**Immutable reference:** `checkpoint/widescreen-v080-2026-12-24` (the documentation commit on top of this runtime source)  
**Active development:** `experiment/johnny-fore-qa`  
**Playtest:** https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa  
**Full-game widescreen shell:** https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/widescreen.html

## What this saves

The entire Git tree: source, dependency lock, current asset libraries, runtime, tooling, build routes and tests. No generated dist binaries are separately archived; rebuild with npm ci and npm run build:landscape. The active branch was 61 commits ahead of dev and zero behind when captured. All subsequent changes should be small and reversible. Production and ordinary dev are untouched. Prior experiment commits remain recoverable.

| Historical reference | Commit | Disposition |
|---|---|---|
| `checkpoint/vertical-production-2026-12-24` | `8f81696ab445ffc1d2715f8002c2609814762f82` | snapshot of main, stable production preserved |
| `checkpoint/vertical-development-2026-12-24` | `31650c9a250f93d22bc050ec5558cb087ab336ff` | snapshot of dev before landscape consolidation |
| `experiment/landscape-combat` | `1d3c8fc0840e6afe60404c47e18a7eb647f2171a` | historical landscape prototype |
| `experiment/widescreen-full-game` | `885db977d78ad6be59e46aeae879465d70c0206a` | earlier full widescreen shell |
| `experiment/nio-combat-qa` | `0c2418c9d7cba93d647dd9b28ac124c71c262f36` | previous combat QA baseline |
| `checkpoint/combat-runtime-stable-2026-09-23` | `06319adbadec3b9eaf00f4a4b4a641c06158ef54` | earlier combat milestone |
| `checkpoint/project-continuity-atlas-v1-2026-09-23` | `40b02ca7e3f5d90969da943c998a9e13b11cd399` | asset continuity milestone |

Legacy branches are logically retired for new work, not deleted. main/dev remain available; no forced updates, destructive moves or changes to existing deployment aliases. Local storage is origin-scoped; do not assume saves transfer between preview URLs.

## Locked creative and gameplay direction
- Landscape-first, cinematic dramatic/hyper-surreal lighting and natural ultrawide landscapes; no repeating, mirrored or stretched scenic art to disguise narrow sources. Keep usable floor and horizon registration. Distinct map atmospheres and modest edge foreground occlusion/parallax; 88–112% actor depth ratio, consistent feet pivots.
- Premium dark/gold bottom combat dock; isolated battlefield resource pass under sprites, compact spaced HP/chakra; foreground-body depth sorting.
- Floating relative touch/mouse drag from anywhere during a selected unit's turn; magnetic origin cancel cue; direct sequential movement between combo contacts, no unnecessary run-in/out when already at contact.
- Frame-by-frame crisp 2D anime cel-shading. Body/impact/projectile VFX separate. Preserve approved run reference, fixed foot pivots and pose timing. Don't regenerate accepted identity art or change balance to fix presentation.

## Current implemented QA slice
- Eight selectable arenas: Ironveil Bridge, Moonveil Shrine, Ashline Foundry, Crimson Beast Domain, Valley of the Titans, Devastation, The Iron Court, Eclipse of the Dunes. Moonveil needs a natural wider plate; other maps remain subject to device QA. Crimson Beast has the approved revised crouched colossal pose and hard lighting. Newer five cinematic arenas verified in browser tests.
- Nio: small melee bubble, single auto-aimed forward rectangular energy Jutsu, horizontal body facing, angled beam independent of body, four synchronized damage pulses and bounded close-up. Latest commit rounds and feathers the beam tip into impact bloom (even before first hit) and versions renderer URL. Nio stationary punch/chain approach fixes covered by tests.
- Itachi: larger attack range and independent simultaneous crow strikes against eligible targets; range/crow presentation refined.
- Sadao Maou: cinematic single-target demonic awakening Jutsu, corrected display scale.
- Johnny Fore: original golf-themed Wind fighter; approved idle/run, full golf swing, 25-frame bicycle kick, recoil, card/Jutsu artwork; separate tossed ball, 430×48 auto-aim Jutsu lane, single target, kick-contact flash, 150 ms reduced-motion-aware camera impulse, moving glow/trail, fixed scale / run correction. QA-only starting 4/8 chakra, stats/balance provisional.
- Ordinary full-game shell includes Home, team editor, collection, summon, Forge, Road/Castle results, progression and save system. The newer arena pipeline and Nio/Johnny QA registration are not automatically active on ordinary routes; migration is a separate task, not a hidden side effect of this checkpoint.

## Verification and known limitations
Latest exact-runtime CI: [run 51734190955](https://github.com/deezycobain/BlazingBattleGame/actions/runs/51734190955) (completed, not fully green). Full build and source validators succeeded. Deterministic Nio, Johnny, arena fighter and stationary punch tests passed. Chromium and WebKit: Nio four hits/exact damage/recoil/camera, Itachi/Maou, corresponding five cinematic map paths, input/magnetic cancel/combo, landscape game entry/basic/Jutsu/chakra/AI/pause/results/replay, full widescreen journey passed. Final layered browser smoke failed because requested 932×430 viewport did not settle (reported 1366×631). A prior run failed Nio target recoil on every pulse; latest run passed this test, so classify as an intermittent regression risk rather than resolved forever. QA preview with versioned rounded-contact renderer was verified live; Rich approved the overall visual progress, no final full-device signoff. No new functional code introduced by checkpoint docs.

## Next sequence
1. Moonveil natural ultrawide outpainting + foreground/parallax continuity, not crop/repeat tricks.
2. Resolve viewport-resize regression, repeat exact build and mobile browser/device checks; keep test assertions meaningful.
3. Convert current arena polish and Nio/Johnny registration into canonical normal-mode data/runtime; preserve save compatibility, remove QA-only unlocks/test chakra from ordinary play, verify all routes, roster, progression, summon economy, Road/Castle. Integrate into dev only after validation and owner approval of release scope.
4. Introduce differentiated enemies (melee, ranged, tank, support, bosses); add passives/team synergy and progression/replayability.
5. Project Frontier stays a later incremental open-zone direction, no disruptive rewrite.

No merge to main without explicit approval.
