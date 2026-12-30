BLAZING BATTLE - CHAKRA 4-BUBBLE ASSET PACKAGE V3
==================================================

DIRECTION LOCKED
- 4 chakra bubbles in a shallow half-moon arc under the circular icon.
- Chakra loads LEFT TO RIGHT, one per turn: far left, inner left, inner right, far right.
- Chakra spends RIGHT TO LEFT, so remaining chakra stays anchored on the left with no holes.
- The next bubble to fill is always the first empty socket from the left.
- Cost preview highlights the rightmost filled bubbles, equal to the skill cost.
- Ultimate-ready only at 4/4: blue orbs stay blue, red crimson halo appears behind the arc.
- Halo tips lowered to about the outer bubbles' center height, short smooth wisps, thin yellow lightning kept low.
- Empty sockets stay dark with a faint ghost swirl. Full vs empty must never be ambiguous.

FILES
assets/icon_frame_gold.png               1024x1024, outer diameter 960, center 512,512
assets/chakra_socket_empty.png           1024x1024, outer diameter 880, center 512,512
assets/chakra_orb_blue_full.png          1024x1024, orb diameter 850, center 512,512
assets/ultimate_halo_4bubble.png         2048x1024, halo width 1900, center 1024,512
assets/arc_shadow_soft.png               2048x1024, same alignment as halo
assets/rim_next_gold_overlay.png         1024x1024, same element size/center as socket
assets/rim_cost_preview_overlay.png      1024x1024, same element size/center as socket
assets/rim_ultimate_rosegold_overlay.png 1024x1024, same element size/center as socket
animation/chakra_orb_blue_sheet_6x4_512.png  24 frames, 6 columns x 4 rows, 512x512 per frame
animation/chakra_orb_blue_preview.gif    orb loop preview
previews/                                assembled previews using the actual assets
reference/                               approved direction mockups

LAYER ORDER (back to front)
1. arc_shadow_soft
2. ultimate_halo_4bubble (4/4 only)
3. character portrait inside icon
4. icon_frame_gold
5. For each bubble, in draw order outer-left, outer-right, inner-left, inner-right:
   chakra_socket_empty, then animated orb if filled, then that bubble's rim overlay.
   Rim overlay sits directly above its own bubble and below neighboring bubbles,
   so overlapping bubbles do not draw rim lines across each other.

ALIGNMENT
- Socket, orb, and all rim overlays share the same center. Layer them at the SAME element size, do not rescale the orb separately.
- Reference layout used in previews, relative to a 1024 unit canvas:
  icon center (512,415), icon outer diameter 630, bubble outer diameter 238,
  bubble centers on a 352 radius from icon center at -50, -17, +17, +50 degrees from straight down.
  Scale those numbers proportionally to your HUD icon size.
- Halo reference width in previews: 950 on the 1024 unit canvas, top edge at y=600,
  bottom peeking below the inner pair, tips curling just past the outer bubbles.
- Reserve safe space below the icon for halo peek plus pulse scale so it does not collide with the unit/UI below.

ANIMATION
- Blue orb sheet: play at 12 fps, 24 frames, seamless 2.0s loop.
  Desync the 4 bubbles with frame offsets 0, 6, 12, 18 so they do not pulse as clones.
  Do not add an extra blue glow on top; that merges the orbs into one cloud.
- Next bubble: pulse rim_next_gold_overlay opacity 0.45 to 1.0 over 0.9s, ease in-out.
- Cost preview: show rim_cost_preview_overlay on the rightmost filled bubbles equal to the skill cost, dim the other filled orbs to about 55% brightness.
- Ultimate halo idle: screen or additive blending preferred, opacity 0.82 to 1.0 and scale 1.00 to 1.035 over 1.4s, ease in-out, scale from icon center.
  If using normal blending, keep the soft shadow under it and test on red and bright maps.
- Ultimate ignition: far right bubble fills, sweep a spark across the arc, then bloom the halo from center with one quick brightness flash before settling into idle.
- Spending ultimate: collapse/fade the halo inward as the bubbles drain right to left.
- Gaining chakra each turn: small blue spark travels to the next socket, then that orb ignites with a brief scale pop 1.12 to 1.00 over 160ms.
- Spending normal chakra: drain from the rightmost filled bubble first, quick dim and shrink into the socket, no halo involved below 4/4.

NOTES
- Empty socket ghost swirl is intentionally faint: capacity should read at a glance.
- Test at actual HUD size on a red map and a bright map. The shadow asset is there for separation; keep it soft and feathered, not a solid plate.
- Preview silhouette is a placeholder only. Your character portrait goes under icon_frame_gold.
