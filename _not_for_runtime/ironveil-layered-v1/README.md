# Ironveil Layered V1 — test arena

Prototype art and standalone render-order test. Repository integration and physical iPhone QA are not complete. Checked branch `experiment/widescreen-full-game` at `7fa1355ce9a276a0b132cf4ebb45c6bb65e2c947` before preparing this pack. Recheck HEAD before edits.

## Assets
- `ironveil_source.png`: original generated 1672 × 941 base (near 16:9); no foreground obstacles baked into the walkable floor.
- `ironveil_base.webp`: 1920 × 1080 LANCZOS resample of the source, not native 1080p detail. Use as runtime candidate. This is a new composition, not a faithful replacement of the original placeholder.
- `pipe_left.png`, `pipe_right.png`: antialiased RGBA cutouts from earlier dieselpunk map artwork; intentionally terminate at screen edges. These are fixed foreground decoration, not collidable or freestanding objects.
- `manifest.json`: logical 960 × 540 alignment and proposed placements using the existing experimental landscape bounds.
- `Ironveil_Layer_Test.html`: self-contained browser demo using proxy units, fixed foreground compositing and optional procedural steam. No combat engine or live saves. Chromium test at 956 × 440 verified decode, pointer positioning, foreground/fade toggles, reset and no page errors using the HTML content loaded into a test page. WebKit and physical device remain untested.

## Integrate in Codex
1. Recheck branch head; add runtime art and manifest under `assets/maps/experiments/ironveil-layered-v1/`. Keep source PNG and demo as development-only assets. Preserve existing original `/landscape.html` launcher and its fallback map. Do not change main/dev.
2. Add an opt-in Ironveil layered battle test entry within the experimental widescreen preview, using the existing 960 × 540 landscape combat implementation as the geometry starting point (see `scripts/landscape-experiment-postprocess.mjs`). Reuse the V3 bottom dock and actual combat state. Do not apply a global geometry change to authored Road/Castle portrait maps. Keep experimental battle rewards/progression isolated. Do not replace the original fallback entry.
3. Draw the base with the same world-to-canvas transform as units. Render ground shadows and target shapes, then Y-sorted units, then the two fixed foreground props. Keep active unit indicators, health bars and essential aiming information readable above decorative occluders. Fade a pipe to roughly 20–30% only while it would obscure the active unit or target; restore opacity afterward. Use the same camera crop/scale for art, props and hit testing. This pass has no real elevation, collision, freely depth-sorted props or parallax. Those need separate assets and validation later.
4. Add optional low-cost procedural steam (small number of particles near map edges, delta-time based, no gameplay effects). Pause when hidden, honor reduced motion, and allow effects off for QA. Avoid per-frame image decoding, full-screen blur or expensive filters.
5. Test actual drag targeting and jutsu across all bounds, including at both edge props. Preserve unit scale, attack radii, AI turn order, HP/chakra and existing UI. Test missing-asset fallback, resize/rotation and existing save isolation. Run `npm run build:landscape`, `npm run serve:dist`, `node scripts/widescreen-browser-smoke.mjs` and `npm run smoke:landscape`; add specific layered-arena tests. Verify that Road/Castle and original Ironveil fallback are unchanged.
6. Deploy only to isolated Cloudflare branch preview. Update `docs/WIDESCREEN_PREVIEW.md`, report commit and direct route, screenshots, tests and outstanding iPhone QA. Do not claim deployment if not verified.

## Pending QA conveniences from prior request
Implement separately from map rendering: an explicit preview-only QA roster unlock and unlimited summon option, preferably isolated save namespace and reversible toggle. Preserve normal economy, roster and production saves; never ship cheats to main/dev. Fullscreen on iPhone: maximize available viewport with safe areas and offer standalone Add to Home Screen; don't promise Safari browser chrome can always be hidden programmatically. Verify on actual device.
