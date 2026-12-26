# V0.10.10 — app-mode camera and lateral movement
Playtest feedback: standalone iOS app framing crops the panoramas and appears soft, sideways movement feels limited, and foreground/background sprite scale separation needs more depth.
- On phone landscape aspect >= 2:1, the seven decoded 8:3 V5 plates use the entire native width. In taller app mode a centered plate leaves vertical breathing room instead of enlarging/cropping real art. Wider than 8:3 still uses the minimum width-cover crop.
- Older cinematic panoramas reveal up to roughly 9% more horizontal world than their previous framing, capped at authored extent. Legacy HUD and explicit contain comparison remain intact.
- V5 panorama-specific floor rectangles permit wider lateral movement only on visually clear ground; narrower village/ruins retain conservative margins. Clamp to active view, maintain original collision and attack systems, and preserve the original bounds on missing-art fallback.
- Floating camera depth multiplier now 0.84–1.16 (formerly 0.88–1.12). Legacy HUD unchanged; no change to combat stats or attack radius.
- Original assets retained; smaller 1536x576 art may still look soft on retina displays. Nether Court still needs a matching panoramic rendition, since its old 16:9 art cannot reveal additional width without a crop or side borders.
