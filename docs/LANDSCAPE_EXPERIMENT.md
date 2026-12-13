# Project Widescreen: Ironveil Bridge
Status: experimental, pending build and browser QA. Not approved for migration.

Base: dev at 31650c9a250f93d22bc050ec5558cb087ab336ff. Branch: experiment/landscape-combat.

## Test entry
Run npm ci, npm run build, and npm run serve:dist. Open /landscape.html in a landscape browser. The normal index.html remains the original portrait build. The experimental page is generated only after the existing complete build pipeline. No main/dev merges or edits.

## Decisions
- 960 × 540 logical canvas; preserve original attack and movement units rather than stretch the old 480 × 720 canvas.
- Ironveil Bridge is a monochrome dieselpunk arena. The bundled WebP is a verified 384 × 216 compressed derivative of the new generated artwork, not a production-quality map. The launcher accepts the original full-resolution image locally.
- Flat rectangular foot bounds exclude the horizon/railings. New three-player/four-enemy formations keep opening distances relatively compact.
- Right-side dock retains existing team portraits, chakra, turn order and pause. The prototype retains the underlying combat code.
- Regular test battle only. No Road run initialization; no castle or Frontier conversion. Storage method calls are prefixed for the experiment; use a separate preview origin or clean browser profile for additional isolation. The experimental screen is not production-ready.
- CI smoke verifies entry, map readiness, logical dimensions, aspect ratio, spawn bounds, dock placement and runtime errors on Chromium and WebKit. It does not yet prove movement, targeting, animation or victory behavior.

## Before approval
Play several complete matches on actual phones; verify drag, attack ranges, jutsu targeting, swaps, AI, VFX, pause, results, replay and character readability. Compare with portrait. Replace the bundled preview with the full-resolution optimized source if approved. Do not convert remaining maps until the experiment passes.
