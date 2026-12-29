# V0.11.5 — Arena combat polish

- Nio and Johnny Fore perform stationary Basics when already within their authored strike radius (including the target body radius). Genuine approach and chain return movement remains intact. No attack damage, targeting, chakra or frame asset changes.
- Dynamic arena enemies use the full map floor; role-specific mobility remains a tactical preference and movement animation speed, not a hard distance cap. Legal landing separation and attack range remain enforced.
- Five native map rear floor boundaries have individually conservative expansions (6–15 world units). Floating camera perspective is now 79–121% vs 84–116%, still 100% at the center; no gameplay scale change. Existing art and lighting remain untouched.
- Circular fighter portraits without shuriken backing, closer electric-blue chakra energy orbs with a bright core and breathing. Reduced-motion support preserved. Future ultimate charge art direction: red energy with yellow lightning (not implemented).


### V0.11.6: grounded actors and two-tier chakra
- Flat-map shadow clipping follows the actual calibrated rear walk line (with 16 world-unit contact margin); layered maps retain their explicit horizon. No movement or depth-scale changes.
- Four lower-arc slots: 1–4 blue; 5–8 replace them individually with crimson/yellow lightning. Existing extra-capacity perks retain their exact count.
- Default gain remains one per personally completed turn; existing conditional bonuses and per-unit Jutsu costs are unchanged. Standard jutsu typically costs 4, but authored costs can be 2, 6, etc. Future ultimate threshold is 8; this release displays its visual charge tier only, without adding ultimate actions.

### V0.11.7: official chakra artwork
- User-supplied chakra pack is the official HUD art. All eleven aligned RGBA PNG originals are retained in the supplied archive; runtime uses uniformly scaled 256×256 lossless WebP copies (no crop, recolor or generated art).
- On landscape floating portraits, layer halo, shadowed socket, orb, then gain flash. Center-first alternating fill; crimson upgrades the same four slots. Full eight uses the red/gold ready socket. Armed jutsu previews the actual configurable cost by dimming precisely the slots whose tier will decrease; cancellation restores the unspent visual. Alternate plain socket and standalone spend outline remain included; composite spend art already has the outline.
- Mechanical gain, spending, caps, QA privileges and legacy HUD are unchanged. Ultimate charge visuals do not add ultimate actions.

### V0.11.8: living chakra energy (visual-only)
- Four slightly smaller official cores sit in a detached shallow arc below the portraits; extra bottom safe-area spacing protects the glow.
- Continuous 2.35s blue / 1.75s crimson spin, stronger independently breathing halos with staggered phases, intensified full-charge crimson glow. Armed costs retain the supplied dimmed outlined art and breathe until cast/cancel.
- Actual slot gain flashes for 1.05s; spend leaves a 1.2s outlined afterglow, with the old tier halo on now-empty sockets. Brief floating delta remains readable for 1.15s. Feedback does not change cost, gain, targeting, readiness or QA privileges. Swapping clears old feedback. Reduced motion gets static highlights.

### V0.11.9: official Live Chakra Orbs V3
- Source: user-supplied `blazing_battle_chakra_live_orbs_v3.zip` (unchanged original 512px master sheets retained in the supplied archive, SHA-256 `8915bbf2d961432cd2dc9a06a0a999a91ff0b44f4ab79240a02f67fc8e30f0a4`). Regular master SHA-256 `fe7959f5a5ce8df91373191ac87afb66cd6907d7ca7cabdb091c3a2a433075aa`; ultimate master `8754188d65289a64a8025ef5bf6ea24f1981b897d8693a40cb3aaf6efaba9476`.
- Runtime uses two 768×512 lossless WebP atlases, 24 aligned 128×128 cells in original 6×4 reading order. Each clipped SVG cell uses a discrete 1.6-second timeline (15 FPS), staggered 0/6/12/18 frames. No continuous rotation, rescaling or separate halo; the original baked glow, energy flow and lightning animate unmodified apart from resolution. Reduced motion shows the first frame.
- Four 14.5-unit sockets are detached below the portrait. The orb and socket occupy identical geometry. Preview dims the animated orb and overlays the approved spend outline without changing charge; actual gains/spends retain independent 1.05s/1.2s event feedback and readable floating delta. Full eight retains the ready socket. No gameplay/QA changes; legacy HUD remains untouched.

### V0.11.10: wrapped organic chakra
- Four same-size socket cells follow a 160-degree lower semicircle with the side orbs near the portrait midline. Increased inter-seat clearance and left inset protect against clipping.
- Retain the official 24-frame atlases and their order. Per-seat and per-slot stable phase and loop durations (1.46–1.94s), independent 1.54–2.92s breathing cycles with subtle alternating rotation, and brightness modulation make the orbs drift organically. No new glow overlay or generated art; reduced motion disables both animations.
- Chakra state, spend preview, gain/spend feedback, QA, and legacy HUD unchanged.

### V0.11.11: tighter chakra fit
- Reuploaded V3 ZIP and both PNG masters match V0.11.9 recorded SHA-256 exactly. Reuse the existing verified runtime textures; no duplicate uploads or re-encoding.
- Four 17.5-unit cells (previously 14.5) follow a 144-degree lower arc at radius 31.5, tightening the gaps while remaining wrapped. Existing independent animation and tier mechanics unchanged.
