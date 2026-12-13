# Project Widescreen: Ironveil Bridge

Landscape-first is the owner-approved direction for the original tactical collection RPG. Production migration remains pending. Foundation V1 lives on `feature/landscape-foundation` from the playable fallback `experiment/landscape-combat` at `1d3c8fc0840e6afe60404c47e18a7eb647f2171a`.

## Foundation V1

The existing sibling generator embeds two source files. No additional build stage is needed. Keep the canonical portrait shell and results module intact until the remaining routes are ready.

- `scripts/landscape/viewport.js` owns the logical combat reference and floor, observes the available field after dock layout and scales both axes uniformly. The existing inputPoint inverse uses the live canvas rectangle. The renderer center-crops map images. Neither the camera zoom nor combat distances depend on screen width.
- `scripts/landscape/layout.css` provides visual viewport dimensions, safe padding and dock width. Future screens should consume these CSS variables once at the outer shell and keep scrolling local to their content. The launcher gates portrait starts. A running battle refits on rotation.
- Foundation uses `bbFoundationV1:` for storage methods. The original experiment keeps `bbLandscapeV1:`. Use separate preview origins as direct property access is outside the shim. Do not import test progress. Portrait storage keys and save schema are unchanged.
- Run the geometry suite for simulated inset, short viewport, rotation, input and storage regression coverage. Run the combat suite for live controls and fixture outcomes. Physical Safari and existing owner accounts require separate acceptance checks.

## Migration order

1. Combat HUD V2 should make pause, queue, reserve swap and chakra readable at 667 × 375 with safe insets. Test hit targets and compact layouts before changing field space.
2. Convert results and team editing with safe scrolling and persistent actions, then home, collection and navigation. Verify account round trips before routing normal sessions into landscape.
3. Give Road its own terrain, camera and persistence tests before expanding maps or changing the default entry.

**Separate portrait issue.** The experiment already recorded the team editor save bar above the viewport. Track it independently of landscape work. See recovery QA below.

## Build and test

```sh
npm ci
npx playwright install --with-deps chromium webkit
npm run build:landscape
npm run serve:dist
npm run smoke:landscape
```

Open `/landscape.html` in landscape orientation. The launcher offers START TEST BATTLE and an optional local full-resolution map file. Tap the active team portrait to arm/disarm jutsu; drag the ready fighter and release to commit. Pause is at the top right. Results offer REPLAY or RETURN TO MENU. A reserve portrait swaps partners when the team has one; the normal starter team has no reserves. `?bbAnimationTest=1` uses the existing isolated six-fighter QA team.

`npm run build` is restored exactly to the original pipeline: all validators run and the fighter visual contract remains its final postprocess. `build:landscape` runs that complete build, then generates the experimental sibling. Its replacements fail if expected anchors change. The battle `fresh()` match excludes the collection's namesake; the launcher matches the actual closing body/html rather than a script string. Neither the portrait HTML nor shared results module is rewritten by landscape generation. A generated results sibling adds experiment replay.

The experimental Actions workflow uses `build:landscape`. Existing Cloudflare Workers Builds runs the normal build; the Wrangler custom build hook generates the landscape sibling before its existing branch **version upload**. This branch must remain a preview: do not run `wrangler deploy` against the production worker, merge into main/dev, or replace the dev alias. No paid service or new deployment platform is required.

## Retained implementation

- 960 × 540 logical canvas, fitted without distortion; original movement and attack units.
- Ironveil Bridge monochrome dieselpunk arena; bundled WebP is a 384 × 216 compressed derivative, visibly low resolution. Optional original image loads locally.
- Flat foot bounds: x 30–930, y 275–512; three-player/four-enemy formations. Existing collision, fighter visual scale/feet pivots, combat, AI, VFX and chakra systems remain authoritative.
- Right-side dock retains portraits, chakra, turn order and pause with safe-area padding.
- Regular test battle only. Road persistence/initialization is bypassed. Foundation storage method calls use `bbFoundationV1:`; use the separate preview origin for full origin isolation. No other maps converted.

## Recovery QA (2026-12-13)

- Full `build:landscape`, including all existing static validators and fighter visual contract: passed.
- Chromium and WebKit mobile 844 × 390: map load, 960 × 540 logical size, 16:9 fit, spawn bounds, HUD outside field, screenshots, no page errors: passed.
- Both browsers: live-turn pause/resume, reserve swap, synthetic touch-pointer drag and cancellation: passed.
- Deterministic fixtures using retained engine and real mouse drag/release: Sub-Zero basic damage, completed-turn chakra gain, authored jutsu arming/damage/chakra spend, enemy AI movement/action completion, victory/defeat results and replay: passed. These are fixture checks, not claims of complete unmodified matches or physical touch hardware testing.
- Additional 667 × 375 and 932 × 430 viewport aspect/pause checks: passed.
- Existing portrait battle-pause smoke: passed in Chromium and WebKit (reset, pause/resume, exit and retained Road state).
- Existing portrait paired-team smoke reported a team-editor save bar above the viewport (`saveTop=-31.38`); no portrait source/runtime was changed in this recovery. Broader portrait/mobile regression remains a separate limitation.
- Screenshots: ignored `test-artifacts/landscape-{chromium,webkit}.png`; CI uploads them.

## Before production migration

Play complete matches on actual iPhone Safari: sustained performance, real touch drags, safe areas/browser bars, all fighters and jutsu VFX, range feel, body/feet alignment, HUD readability and replay. Current checks cover Sub-Zero combat and the existing QA team, not every character. Low-resolution map art, compact HUD and rectangular floor remain prototype limitations. Do not convert remaining maps until approved.

For an actual deployed run, use `BB_LANDSCAPE_URL=<verified-origin>/landscape.html BB_EXPECT_COMMIT=<full-sha> npm run smoke:landscape`; both tests reject a mismatched embedded commit. 

## Verified Cloudflare deployment

The established Workers Builds integration successfully uploaded experiment versions without a production deployment. The isolated branch entry is:

https://experiment-landscape-combat-blazing-battle-game.blazingbattle.workers.dev/landscape.html

Version `ff981246-1188-4fcb-9906-b4135d524a3c` deployed `64c12da29a4975a8e2e62d261f2bc0fd0e322b04`; both Chromium and WebKit passed the hosted geometry and combat suites with exact embedded SHA checks. Immutable entry:

https://ff981246-blazing-battle-game.blazingbattle.workers.dev/landscape.html

The subsequent visibility-gate commit `bd5c587593a876664a8f32f1a1f78a5c7d228916` passed GitHub Actions run `49157885364` and Cloudflare built version `4ae99a64-745d-428d-9553-09d761e61cf4`. Later documentation commits may advance the branch alias; verify metadata when comparing versions. No local Cloudflare credential was required.

## Combat HUD V2

The isolated `feature/combat-hud-v2` preview builds on Foundation V1. The right-side dock shows the current phase and the first three turn entries. Each team row shows the lead fighter's portrait, chakra and action state. The lead button arms or cancels jutsu when the existing combat rules permit it. A separate reserve button swaps fighters. Basic attacks still use drag and release on the field.

The landscape CSS reserves at least 44 × 44 CSS pixels for the pause button, lead action and reserve swap. The dock and safe-area padding determine the available canvas rectangle. Combat coordinates remain 960 × 540. The shared dock keeps the portrait markup and interaction path for portrait routes.

The combat smoke verifies target dimensions, dock fit, reserve swap and armed jutsu on a 667 × 375 viewport with simulated side and bottom insets. It saves the compact layout in the landscape screenshot artifact. Physical iPhone Safari playtesting is still needed.
