# Blazing Battle — Sadao Maou / MgRonald Worker

**Status:** user-approved visual motion; isolated development integration candidate, not a passing runtime build.

Common • Dark • Hybrid Striker • standard size class • three-quarter facing right.

## Contents
- `source/` preserves the approved animation inputs and reference masters. `master.png` is the selected named master; the alternate is reference-only. GIF sources retain their original bytes (the original upload names sometimes ended in .png).
- `sprites/` has 36 numbered, separate RGBA PNG animation frames (6 idle, 8 run, 8 basic attack, 6 recoil, 8 special) and one normalized master. Every candidate is 512×768. There is one fixed transform per animation, with the source sequence retained. This is not a claim of cross-set registration or strict gutter compliance.
- `vfx/` splits all eight original effect cells into charge, launch, travel, and impact. The travel pose is held/moved by the engine, not replaced with the impact on a fixed timer.
- `previews/` preserves the approved run and demon burst demo, plus idle/basic/recoil previews.
- `integration/unit_manifest.json` is a proposed handoff schema, NOT an engine-native config. `integration/frame_qa.json` records transforms and measured bounds.

## Critical animation rule
The corrected Maou running source is already in approved sequence **1,2,3,8,5,6,7,4**, referencing the original generator output. The delivered numbered run PNGs are in playback order 01–08. DO NOT apply the swap again. On future units inspect limb/arm phase continuity and test a reordered loop before regenerating. Do not automatically swap 4/8 for other characters.

## Contract checked against dev
`config/fighter-visual-standard.json` blob `e6d3706e1d82acd43dd25b5656abedd96ea426b3`: 512×768 RGBA; bottom center; standing height 600 ±30; baseline y=700 ±8; 64 px minimum transparent gutter; 96 logical runtime body height; no baked character VFX. `scripts/fighter-visual-contract-postprocess.mjs` is the final scale authority. This package does not modify those files. The supplied candidate PNGs fit the 512×768 canvas without newly clipping visible pixels, but long attack/run poses approach horizontal edges; run and attack were fit down to preserve the source silhouettes. Their body heights and margins and cross-animation anchors require review. Some source frames already touch cell edges. GIF sources are lower-resolution/palette-limited; upscaling adds no detail. Casting source includes hand glow baked into character art; do not falsely certify it as separate-layer clean. The approved combined preview is the timing and appearance reference, not runtime footage. The caster swaps hands during the windup. Keep that approved look for isolated preview testing, but avoid a double glow and do not bypass the strict production visual gate.

## Codex handoff
See `integration/CODEX_TASK.md`. No GitHub files or branches were modified by this packaging step.
