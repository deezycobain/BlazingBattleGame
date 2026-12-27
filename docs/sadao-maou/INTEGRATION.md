# Sadao Maou isolated gameplay candidate

This document records the original isolated candidate. V0.11.0 includes it in the main and dev QA sandbox under the [current project policy](../PROJECT_MASTER_STATE.md). Strict artwork approval remains pending.

Use the deployed branch preview with `/?bbMaouTest=1`. Choose **Battle → Blazing Road**. Maou occupies the first front slot with Sub-Zero and Senku in the other front slots. The existing Road initiative determines turn order. Basic uses the normal movement/release controls; his four-chakra special is Minimum Wage Mayhem.

This is an isolated test, not strict production approval. No main, dev, or friend-playtest merge/deployment is authorized. The build pass rejects those branch names. The existing Cloudflare Workers Builds Git integration publishes this feature branch as a preview version.

## Base and approved inputs

- Requested base: `cd769a600748022c99be22df4badc772ebf8d06d` on `codex/sadao-maou-common`.
- Its parent contains the active recovery/encounter work at `680f3ee3e9ad2b9f5ecfffce5c60c5434569d46c`. Inspected the recovery handoff and current dev (`00fd0158b89ca4aef039ffb50329dad2a2294428`); the supplied branch is the appropriate continuation.
- ZIP extracted under `_not_for_runtime/sadao-maou-approved/BlazingBattle_SadaoMaou`. All 64 supplied SHA-256 entries verify. The original ZIP remains unchanged and is excluded from deployment output, like the other import ZIPs.
- ZIP CRC checks also pass; archive SHA-256: `be587ef14687532db2aee3c9739e9d75ec8f642ca86cd8888e9a7989a690c761`.
- Runtime import: 36 character PNGs, eight separate VFX PNGs, and the delivered master for temporary art/card/portrait. Every imported image is byte-identical to its package entry. No approved pixels were trimmed, warped, scaled, repainted, or regenerated.
- Run PNGs **01–08 already contain** the approved original-source order **1,2,3,8,5,6,7,4**. Runtime plays the delivered PNGs in numeric order. No second swap, interpolation, ping-pong extension, or frame replacement.

## Native integration

Canonical unit data, asset manifest, runtime map and unit index register `sadao_maou_mgronald`: Sadao Maou / MgRonald Worker, Common, Dark, hybrid striker, standard size. Source readiness and ownership remain false. The isolated URL activates preview collection/battle eligibility in memory and grants only Maou in addition to the three normal starters.

The shared placement controller now accepts canonical `frame_registration: fixed_canvas` metadata to preserve a single rectangle for all poses; the unchanged final Fighter Visual Standard postprocess remains the scale authority. No Maou compensation was added. Authored registration defects remain visible rather than being hidden with pose-specific correction. Existing units retain their existing placement path.

Basic uses `BlazingCombatPresentation.runConfiguredAttack` through `animateLunge`, with one frame-4 impact (300 ms after the punch starts), the existing melee approach/contact/return, and normal combat damage/defense/chakra handling. Idle (150 ms/frame) and run (90 ms/frame) loop; eight-frame Basic, six-frame recoil (100 ms/frame), and eight-frame special play once.

The shared action cleanup retains its token invalidation boundary and waits for any active hit reaction to finish before clearing animation state. This prevents the older 220 ms cleanup from cutting Maou's 600 ms recoil short; the existing shorter reactions keep their normal cleanup timing. The browser fixture exercises recoil through `finishAction`, not just an isolated hit-pose call.

Special releases at frame 6 (500 ms), then moves one separate projectile at 420 logical px/s toward the live target. Impact VFX and one shared combat damage event occur on actual arrival. The existing action token, facing lock, target death, pause and recovery boundaries are used. The hand socket is authored at **(+22, −63) logical px**, mirrored with facing, from the approved frame-6 palm reference (392,229) on the 512×768 canvas using the contract's 600→96 body-height relationship and the existing renderer's +12 logical-px actor-to-feet offset. It is never derived from sprite bounds. Separate charge assets are retained/preloaded; an additional charge overlay and generic active bloom are suppressed during casting to avoid doubling the approved baked glow. No passive was added.

Balance is provisional. Tyler supplies the current Common-like melee baseline (36 ATK, 64 SPD, movement 88, Basic range 76); Maou trades durability (76 HP / 40 DEF) for a 1.6× single-target ranged special, four chakra, range 220. The existing unit progression, duplicate, Forge, inventory and paid summon systems are reused. This is not an approved balance pass.

## Save and roster isolation

The test URL prefixes every localStorage get/set/remove/clear with `blazing.maou.qa.v1:` before account systems start. It uses its own active-team key. Normal saves, starters, currency, ownership, progression, Road attempts and the six-fighter animation QA team remain separate. The plain URL omits Maou from runtime data, playable selection and summons. The test wallet retains normal limits; Maou is eligible as a Common in the test summon pool, with no unlimited-wallet change.

Screenshot review found WPE/WebKit displaying the hidden card back after Maou's completed Common reveal. A scoped settled-state CSS rule flattens Maou's front and hides his back **only after** the existing `done` stage. The existing flip animation, other fighters' reveals and all supplied artwork remain intact. The browser test checks the visible face state as well as labels/rewards.

## Strict artwork blockers — still failing

See [visual-contract-report.json](visual-contract-report.json) for all 36 measurements. Body/baseline measurements use alpha >128 as in the supplied QA; transparent gutters include **every nonzero-alpha pixel**. The 512×768 RGBA canvas passes for all frames. **29/36 frames have at least one strict failure.**

| Set | Body heights (px) | Minimum fully transparent gutter | Remaining issue |
| --- | --- | --- | --- |
| Idle | 573–603 | 65 px | Numerically passes sampled body/baseline/gutter checks |
| Run | 548–572 | 7 px | Seven frames fail a body/gutter rule; final baseline is 671 versus required 700±8 |
| Basic | 546–562 | 6 px | All eight fail standing-body height; gutters below 64 px |
| Recoil | 582–600 | 52 px | All six fail gutter requirement |
| Special | 589–600 | 26 px | Faint edge/glow pixels breach gutters; all eight contain approved baked hand aura |

Run frame 7 and the special source cells already contact source edges. Palette-limited GIF sources cannot acquire missing detail by upscaling. Casting switches hands during windup. The dedicated master is temporary card art, not a newly approved summon-card composition. Cross-animation silhouette size and the run foot shift remain visible; they cannot be certified as stable strict registration.

Resolving these blockers requires revised, explicitly approved source art with sufficient gutters, consistent registration/body occupancy and clean character/VFX layers. That would change approved artwork and is outside this task. No validator or contract was weakened. `npm run audit:maou` intentionally exits 1 while these defects remain; a successful preview build does **not** mean strict artwork approval.

## Reproduce

```sh
npm ci
BB_BRANCH=codex/sadao-maou-common npm run build
PORT=3000 npm run serve:dist
npm run smoke:maou
npm run audit:maou # expected exit 1: documented production blockers
```

Install Playwright Chromium/WebKit and their native dependencies as usual. For hosted tests, set `BB_SMOKE_URL` to the actual preview origin and `BB_EXPECT_COMMIT` to its exact deployed commit. Browser artifacts go to ignored `test-artifacts/`. The Maou test covers real-clock UI Road entry and first-drag playback, then explicit deterministic combat fixtures with the Road initiative scheduler separated from those fixtures and Playwright's controlled clock sampling one-shot events. It does not claim those scripted scenarios are natural encounter playthroughs or a device frame-rate benchmark. Cold WebKit runs under host load sometimes skipped pose samples; sustained real-device performance remains a playtest concern.

The prior recovery handoff documents a pre-existing Chromium Home HUD text-boundary defect. This task does not certify the unrelated full browser suite as universally passing.
