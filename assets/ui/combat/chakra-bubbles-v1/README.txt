BLAZING BATTLE - CHAKRA BUBBLE ASSETS
=====================================

ALIGNMENT (important)
- Every PNG is 1600 x 1600 with a transparent background.
- Every asset is centered at 800, 800.
- Empty socket diameter: 1200 px.
- Regular / ultimate orb diameter: 1020 px (85% of the socket).
- Layer assets at the SAME element size and position. Do not crop them
  individually, or the alignment will break. Scale the whole stack down
  together in the engine / CSS.

FILES
01_chakra_empty.png                    Empty socket, dark gray gradient, thin gold rim
02_chakra_empty_shadow.png             Same socket with dark separation shadow (recommended
                                       where bubbles overlap the gold avatar ring)
03_chakra_regular.png                  Blue Rasengan-style regular chakra orb
04_chakra_ultimate.png                 Dark crimson ultimate orb, thin yellow lightning
05_chakra_glow_blue.png                Soft blue halo, separate layer
06_chakra_glow_red.png                 Soft red halo, separate layer
07_chakra_flash_white.png              White flash / bloom overlay for gain + conversion
08_chakra_spend_outline.png            White outline ring overlay for spend preview
09_chakra_regular_spend_preview.png    Dimmed regular orb + outline, ready to swap in
10_chakra_ultimate_spend_preview.png   Dimmed ultimate orb + outline, ready to swap in
11_chakra_empty_ultimate_ready.png     Brighter-rim socket with red/gold halo for full charge
preview_dark.png                       Contact sheet on a dark UI background

RECOMMENDED LAYER ORDER (bottom to top)
1. Glow (05 or 06)
2. Empty socket (02, or 11 when ultimate-ready)
3. Orb (03 or 04, or 09 / 10 for spend preview)
4. Flash (07, only during gain / conversion) or spend outline (08)

ANIMATION NOTES
- Gain pop: orb scale 0.80 -> 1.08 -> 1.00 over about 180 ms, ease-out.
  Flash opacity 0.85 -> 0 over about 160 ms at the same time.
- Idle pulse: orb scale 1.00 -> 1.03 -> 1.00, glow opacity 0.55 -> 0.85 -> 0.55,
  about 1.6 s ease-in-out loop for regular chakra.
- Ultimate idle: same pulse a little faster, about 1.1 s. Flicker the red glow
  or a very low-opacity flash occasionally for lightning energy, not constantly.
- Spend preview: swap in 09 / 10, or keep the orb, dim it to about 55% and
  show 08 on top, for exactly the bubbles a selected skill will spend.
- Ultimate ready: swap the socket to 11 and raise red glow opacity. Use this
  as the single full-charge signal for the whole arc.
- Fill order: start at the bottom-center pair and expand outward, alternating
  sides, so the arc stays symmetric as it fills between turns.
