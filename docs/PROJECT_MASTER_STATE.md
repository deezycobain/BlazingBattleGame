# Blazing Battle — Authoritative Project Master State

## Current approved checkpoint — V0.10.14 (December 26, 2026)

Owner accepted the physical iPhone playtest after the fullscreen/letterbox correction. This is the development baseline, not a production release. Frozen runtime: `278a12c58e22ba78198294342633e1b8cb6e75e3`; archive: `checkpoint/v0.10.14-approved-2026-12-26`; working preview: `feature/v105-floating-tactical`. Battle QA: https://feature-v105-floating-tactical-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa.html . Preserve approved camera, map proportions, floating HUD, movement, depth and lighting; no further exploratory viewport changes unless a new defect is demonstrated. Maps may have more battlefield and less scenery, never less than the established minimum. Main menu and summon are not part of the accepted battle preview; preserve existing implementations and integrate later. Next: new enemy sprite and roster/combat content. CI run 52030859075 built successfully; browser regression checks failed (including impact timing and menu assertions); performance gate emitted a warning. Owner accepts this checkpoint despite outstanding automated failures; do not describe as all-green. Main must remain untouched. Promote this baseline to dev, retaining history.


## V0.11.0 unified baseline — owner requirements (December 26, 2026)

V0.11.0 is the designated next baseline, pending integration and release verification. All builds (including main and dev) must retain existing QA privileges, including unlimited summons and unlocked test roster, until the owner explicitly changes this policy. This supersedes earlier QA isolation restrictions on privileges; do not conflate it with permission to overwrite saved accounts. Preserve the exact approved V0.10.14 battlefield behavior: map assets and original proportions, viewport coverage, camera, scaling, movement bounds, floating HUD and lighting. Integrate the latest menu and account routes around this runtime, not the reverse. Keep the frozen checkpoint intact. After unified verification, promote to main as authorized and treat experimental branches as reference only. No further exploratory map or camera work.

## Historical V0.8 checkpoint (superseded)

**Current development checkpoint:** December 24, 2026 · v0.8.0 widescreen milestone  
**Repository:** `deezycobain/BlazingBattleGame`  
**Source of truth:** GitHub code and verified tests; project source documents describe approved design.  
**Current QA working branch:** `experiment/johnny-fore-qa` (preserved)
**V0.9 integration branch:** `experiment/v090-landscape-integration` — [audit and migration plan](V090_LANDSCAPE_INTEGRATION.md)  
**Frozen checkpoint:** `checkpoint/widescreen-v080-2026-12-24`  
**Runtime source:** `334d6dbaf51cba382a7a3fc3b7f8bc8126b4396e`  
**Production:** main unchanged at `8f81696ab445ffc1d2715f8002c2609814762f82`; dev unchanged at `31650c9a250f93d22bc050ec5558cb087ab336ff`. No unapproved merge or production promotion.

Read [checkpoint details](CHECKPOINT_WIDESCREEN_V080.md), [known issues](KNOWN_ISSUES.md), [next handoff](NEXT_HANDOFF.md), [working rules](WORKING_RULES.md) before implementation. The previous v0.7-oriented master is retained in the Git history of the runtime source commit. The new checkpoint is a development milestone containing the full-game build and playable arena QA, not a verified unified release.

## Identity and art direction
Landscape-first tactical RPG. Turn-based drag movement, attacks/Jutsu/chakra, team synergy, cinematic maps, collection/summons, progression, Blazing Road. Project Frontier eventually evolves into interconnected 2.5D open zones, roaming encounters, Sanctuary, quests and day/night; preserve combat and build vertical slices later.

Hyper-surreal, detailed map scenery with dramatic harsh lighting and coherent natural ultrawide scenery. Distinct map atmospheres, restrained depth-separated foreground props, modest depth scale and dynamic projected shadows. Keep floor playable and never repeat or stretch art to fill widescreen. Crisp cel-shaded frame-by-frame bodies, 3/4 facing, transparent frames, stable registered foot pivot, separate VFX and card art. Master Run Reference V1 remains movement authority (8 frames/60 ms); preserve approved art, alternating limbs, body compression and follow-through. No skeletal/puppet pipeline rewrites.

## Implementation authority
- `assets/characters/<id>/data/unit.json`, runtime-map, runtime registries and resolver are canonical for migrated normal units. No second gameplay registry.
- `runtime/combat/`, `runtime/rendering/`, `runtime/ui/`, `runtime/modes/`, `runtime/animation/` own modular concerns; generated shell still has important orchestration and ordered postprocessor seams. Build from canonical files; never patch only dist.
- `scripts/ironveil-layered-entry.mjs` and related arena postprocessors implement recent QA-specific presentation and movement; `scripts/nio-ironveil-qa.mjs` and `scripts/johnny-fore-qa.mjs` inject test-only roster data and frames. Those need canonical migration for ordinary game play; do not assume QA-only units are collectible in the normal game.
- `runtime/rendering/experiments/nio-energy-beam.js` owns beam visuals; gameplay damage/pulse driver remains separate. Johnny socket/timeline and separate emerald ball/VFX are in his QA module.
- `_not_for_runtime/` stores staging/approved source packs that are copied by build scripts where required. Don't delete supposedly unused assets blindly.

## Roster status
| Unit | This checkpoint |
|---|---|
| Nio | Playable arena QA; idle/run/basic/energy Jutsu, hitbox/camera/rounded bloom and stationary punch polish. |
| Johnny Fore | Playable arena QA; completed sprite action set and card/Jutsu art; independently tossed/kicked ball and VFX; provisional stats. |
| Itachi | Existing roster, arena QA multi-target crow basic and range, visual-scale correction. |
| Sadao Maou | Existing test fighter, cinematic awakening, run/scale work. Verify normal roster release scope before promotion. |
| Other legacy roster | Existing repository data and historical assets remain preserved; verify each unit individually rather than inferring readiness from earlier chat. Lil Peep integration has not been established in this audit. |

## Current gameplay and QA scope
Eight selectable arena maps, modern landscape dock and field resources, floating relative input, snap-to-cancel, direct multi-target melee path, depth scaling, layered atmosphere, roster-specific attacks, Nio/Johnny visual polish. Ordinary widescreen shell retains home, summons, collection, Forge, team editing, Road/Castle and progression. The two paths are intentionally not yet fully unified. QA has isolated local saves and testing advantages, including test chakra 4/8; these must not leak to normal mode.

Current verified build and limitations are described in the checkpoint. Moonveil has a native wide master; baseline CI 51741041401 passed the final resize smoke. Physical-device and intermittent checks remain required. New development proceeds in staged V0.9 landscape UI and ordinary-combat integration. No exact production release claim; dev/main and old portrait builds are preserved. Next: fix Moonveil, stabilize viewport and combat, canonical ordinary-mode migration, enemy variety, synergies, progression, then Frontier. Keep user-approved checkpoints immutable. Explain likely trade-offs and advise a higher reasoning model for substantial cross-system integration, not everyday fixes.

