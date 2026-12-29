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
