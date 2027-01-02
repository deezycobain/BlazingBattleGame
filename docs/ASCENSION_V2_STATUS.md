# Project Ascension V2 | Integration status

Starting branch HEAD: `5def493d621a23b87a40f727b64fd3946e5ebc0e`. Original checkpoint: `d80b7ec3115e4f98115dfa248560b34e8b11f82a`.

## Implemented experimental source
- `ascension-vfx.js`: bounded presentation-only particles, local energy aura, impact ring, five phase labels, pool of 160 objects, Low/Balanced/High limits 48/96/160, and diagnostics.
- `ascension-integration.js`: wraps existing Nio beam draw callback without changing the original draw, damage, chakra, turn or movement logic. Reuses the same canvas context and transform.
- `ascension-lab.js`: premium dark QA panel with categorized controls, functional supported sliders, preset selection, local saving, JSON export, quality choice, comparison toggle and isolated procedural preview.
- `scripts/copilot-cinematic-postprocess.mjs`: extends the existing postbuild integration. Preserves the versioned Nio beam script, injects VFX, camera wrapper, draw adapter and QA studio in that order into `dist/index.html` and `dist/widescreen.html`.

## User access
Build experimental branch. Enter battle, open Pause, expand ASCENSION · CINEMATIC & VFX STUDIO. Original remains default. Toggle Effects to enable VFX and camera experimentation. Replay VFX runs only in a separate preview canvas and does not call combat actions.

## Unsupported / incomplete
- Energy trails and debris sliders are explicitly marked deferred and disabled. Full five-phase configurable choreography, slow motion, hit-stop, distortion, external sprite-sheet interfaces and asset import are not implemented.
- Replay is a procedural isolated preview, not the character's actual animation.
- Camera darkening and VFX darkening are separate presentation paths. Mobile and pause/resume alignment require visual QA.
- Import JSON and per-setting enable toggles are not yet implemented.

## Validation not performed
The environment has no complete repository checkout. Direct Git transport previously returned sandbox HTTP 403. No `npm run build:landscape`, Chromium, WebKit, physical iPhone or Cloudflare deployment verification was completed. Do not promote this prototype without external testing.

## Required regression checks
1. Run `npm ci && npm run build:landscape` and check both output HTML files contain the versioned Nio beam and all Ascension modules in order.
2. Check original camera and combat presentation with effects disabled.
3. Enable effects and cast Nio's Kamehameha; verify impact rings and particles align with the beam under camera movement.
4. Compare HP, chakra, turn order, targeting, movement, recoil, KO and AI against baseline.
5. Pause/resume mid-cast; reset encounter; exit battle; switch maps; resize and rotate; verify no stuck camera or residual effects.
6. Test replay repeatedly while monitoring HP, chakra, rewards and turn state; verify no changes.
7. Verify preset saving and JSON export, quality caps, controls and touch behavior on Chromium, WebKit and a physical iPhone.
