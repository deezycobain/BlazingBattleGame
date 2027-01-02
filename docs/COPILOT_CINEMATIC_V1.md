# Project Ascension V1: Nio cinematic camera experiment

Branch: `experiment/copilot-cinematic-director`
Baseline: `checkpoint/v0.11.0-unified-landscape` (`b7a0dbef43cc445029880603a7376ceae5b6e9f6`).

## Implementation
- `runtime/rendering/experiments/copilot-cinematic-director.js`: optional wrapper around the existing `BlazingNioBeam.camera` function. Disabled by default; original camera remains the exact fallback. Camera framing moves from attacker to target, with zoom, impact shake, darkening, and return before the 2000ms beam presentation ends. It does not alter authoritative combat logic, movement, targeting, chakra, damage, turn order, sprite scale, or combat clock.
- `scripts/copilot-cinematic-postprocess.mjs`: copies the director into `dist` and inserts its script tag immediately after Nio's existing beam script in `dist/index.html`.

## Required build integration
The new postprocess script is committed but is **not yet invoked automatically** by the repository's npm scripts. After `npm run build:landscape`, run `node scripts/copilot-cinematic-postprocess.mjs` before serving the experiment. This is a known integration gap, not a verified working build.

## Design Lab
When the script loads after `nio-energy-beam.js`, pause a battle and expand **CINEMATIC DESIGN LAB (NIO)**. Controls: enable/disable experiment, zoom, transition speed, impact shake, environmental darkening, return speed, restore defaults. Default is disabled. Settings are session-local.

Recommended initial values: zoom 1.55; transition 1.0; shake 1.0; darkening 0.28; return 1.0.

## Regression tests for external developer
1. Run existing validation and build. Then run the cinematic postprocess and confirm `dist/index.html` references the director after Nio's beam.
2. Test Nio Kamehameha on Chromium and WebKit in mobile landscape, baseline disabled and experimental enabled.
3. Compare HP, chakra, target, damage events, turn order, movement and sprite alignment against baseline.
4. Pause/resume during charge and impact; test KO, target removal, repeated casts, exit and encounter reset.
5. Verify camera restoration, viewport clamping, orientation changes, QA privileges and no duplicate events.
6. Check reduced-motion behavior and mobile frame pacing.

## Known limitations
No build, automated browser test, deployment or playable preview has been verified by Copilot. The script is not automatically included in `npm run build:landscape` yet. The prototype targets Nio only. No hit-stop, slow motion, new assets or dependencies. Pause-time camera interpolation and defeated-target visibility require external QA.
