# Ironveil master artwork V4

Deliver a **5400 × 1080 px** opaque background master at **5:1**. This is the maximum authored battlefield viewport ratio above the HUD. The renderer uses one uniform scale and reveals equal amounts of scenery to either side. At ratios below 16:9 it fits the entire combat plate and leaves framing above and below. At ratios above 5:1 the remaining outer margins receive neutral framing.

## Alignment

Coordinates are measured from the top-left of the master. Runtime coordinates are measured from the top-left of the 960 × 540 combat plate. Convert a runtime point to master pixels with `masterX = 1740 + 2 × worldX` and `masterY = 2 × worldY`.

| Region or guide | Master pixels | Runtime coordinates |
| --- | --- | --- |
| Left scenery extension | x 0–1740, y 0–1080 | x −870–0 |
| Central combat plate | x 1740–3660, y 0–1080 | x 0–960, y 0–540 |
| Right scenery extension | x 3660–5400, y 0–1080 | x 960–1830 |
| Combat-safe floor, actor foot positions | x 1800–3600, y 550–1024 | x 30–930, y 275–512 |
| Bridge skyline-to-deck seam | approximately y 360 | approximately y 180 |

Continue the bridge deck to the bottom of the plate and across both extensions. Match its perspective, scale, texture and lighting at both seams. Keep the combat-safe floor visually flat, continuous and readable for fighter feet, shadows and attack shapes. Leave clearance above it for character bodies and animations. Continue skyline, railings, building silhouettes and deck lines into the wings. Keep major landmarks inside the central plate and stage wing silhouettes as scenery outside the movement bounds.

## Foreground

Supply two separate transparent RGBA PNGs at **180 × 308 px** each. Use these placements and bottom anchors.

| Asset | Runtime top-left | Master top-left | Runtime bottom anchor |
| --- | --- | --- | --- |
| Left pipe | (0, 386) | (1740, 772) | y 540 |
| Right pipe | (870, 386) | (3480, 772) | y 540 |

Keep visible pipe silhouettes inside their specified rectangles. The alpha channel drives occlusion fading for the active fighter, targets and aiming shapes. The runtime draws both pipes after the depth-sorted fighters and restores the relevant indicators above them.

## Lighting and atmosphere

Bake distant haze, sky glow, window lights and their deck reflections into the opaque master. Keep static reflections consistent across the two seams. Character contact shadows are drawn in world space below the fighter bodies. Leave pipe vent origins at world x 24 and 936, y 403 (master x 1788 and 3612, y 806) for the existing procedural steam. Steam runs above foreground props, respects their opacity and can be disabled. Keep gameplay indicators legible above it. Deliver the master without baked contact shadows, moving steam or gameplay effects.

The experimental renderer paints the supplied WebP as one centered layer behind the combat canvas. The previous layered artwork and reflected wings load if the master is unavailable. Each supplied pipe can fall back to its previous sprite at the same world coordinates.
