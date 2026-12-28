# Blazing Battle — Battlefield Art Standard V1
Approved direction, December 26, 2026. Supersedes previous provisional asset-generation sizes and ground-percentage targets in V1011_APP_MODE_ART_CONTRACT.md and earlier panorama notes. Existing approved assets do not need to be regenerated solely to meet this standard.

## Master format
- Preferred native master: 3840 × 1656 pixels (160:69, approximately 2.319:1).
- Acceptable: 3200 × 1380; minimum target: 3072 × 1325 (~2.319:1). Prefer a clean original over an artificially upscaled image.
- Reason: the observed iPhone screenshot is 1536 × 707 full-app (2.17:1), and about 1536 × 620 in-browser gameplay (2.48:1). A 2.32:1 master balances these two viewport shapes with modest edge cropping where ratios differ. Actual device viewports vary.
- Source: high-quality PNG/WebP; preserve original delivered files and verify decoded dimensions. No grain, noise, blur, excessive sharpening, artificial upscaling, borders, lettering, characters or UI.

## Composition — flexible, gameplay-first
- At least 60% of the vertical image must be a genuinely usable, broadly connected combat surface, not just a nominal floor region. Never less than this established minimum for new maps.
- Preferred 65–75%; 75–85% or more is welcome where the concept benefits. 60–65% is acceptable for landmark-heavy environments. There is no maximum floor fraction or mandatory amount of sky.
- Position the rear edge of the main playable floor at roughly the upper 40% or higher, with clear lateral lanes and foreground space. Keep landmarks behind or safely outside combat space. Avoid oversized obstructing foreground objects or implausibly narrow approaches.
- Medium-wide, modestly elevated tactical three-quarter perspective; choose scene-specific camera height/tilt and distance. Use visible depth cues, preserve monumental scale, and avoid low-angle close-up framing. Ashline Foundry is the camera/composition reference; Ironveil Bridge the environmental clarity reference. Do not copy another game's assets.
- Monumental Surrealism / cinematic anime environmental realism: sharp sculptural forms, deliberate color separation, clean painterly terrain, harsh directional sunlight and bold defined shadows, sufficient sprite readability.
- Every map can have its own atmosphere, palette, architecture and scenery budget. The 60% floor minimum is a design acceptance gate, not a fixed scene template.

## Integration and playtest
- V0.10.14: all normal floating-arena maps use minimum uniform cover of the actual browser or standalone viewport, including legacy `?fit=full` and `?fit=contain` links. Never stretch, apply additional camera zoom, or introduce letterbox bars. Different source/display ratios require some edge cropping; preserve source pixels and use `?fit=source` for whole-art inspection. Narrow legacy maps may need future panoramic outpainting if their required crop is too large. The HUD alone respects safe areas.
- Keep terrain bounds, lighting masks, sprite depth, hitboxes and input aligned with the native artwork. Legacy map framing and temporary combat cinematic effects are separate.
- Calibrate the actual walkable floor per scene, including side and rear margins; permit movement close to safe visible boundaries without reaching scenery, HUD-blocked controls or clipped sprites. Confirm depth scaling, spawn placement, drag input, contact/cast shadows and sprite readability.
- Validate browser and iPhone standalone dimensions and fit. Do not replace approved maps arbitrarily. Native aspect ratio and art quality are verified on the actual files before import, not on previews or screenshots.
- Playtest feedback: newer maps, floating HUD and movement approved as a direction; Ashen Expanse was replaced in V0.10.13 with a 1536 × 662 source; native framing is now required, pending playtest. Ashline Foundry is approved as composition reference. Other older maps may need a small scene-specific pullback where real source pixels allow; some maps slightly restrict side/rear movement. These refinements remain pending; no global camera changes or art regeneration authorized by this documentation.

## Review gate
Generate one map, inspect actual dimensions and ground composition, integrate as an isolated QA asset, compare both viewport modes, play/test the boundaries and shadow registration, then approve before batch generation.


## V0.11.3 revised-map candidate (December 27, 2026)
The user approved the revised Imperial District as **Monumental Surrealist Realism V1**, replacing the overly illustrated batch style. Preserve realistic architectural geometry, restrained natural surface textures, sharp realistic material response, impossible monumental worlds, saturated cinematic color separation, near-black directional shadows and luminous highlights. Avoid conventional cartoon cel shading on environments; character sprite art remains unchanged. Keep the approved pulled-back tactical composition (60% or more usable floor, 65–75% preferred). The five revised plates are native, approximately 1910 × 824 lossless WebP conversions, below the preferred master dimensions and still QA previews. Exact dimensions are in the manifest and checked against the actual WebP headers and browser-decoded sizes. Original 1536 × 662 JPEGs remain for rollback. No global camera, roster, input or QA-policy change. Map-specific floor bounds and directional color grades are provisional until device playtest. Warm light is sampled using red-minus-blue and luminance; Void uses luminance with a violet key. The color-grade cache preserves alpha and black outlines. The 16 existing maps retain their lighting behavior. User approval of art direction is not final gameplay approval.
