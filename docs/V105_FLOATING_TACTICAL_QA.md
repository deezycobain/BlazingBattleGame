# V0.10.5 floating tactical QA checkpoint

Base: V0.10.4 map/lighting checkpoint `bae34cb25d50cd0f7954659968f824937e498433` (feature/v5-arena-lighting-qa). Development-only feature branch; no production merge.

- Native Ironveil arena defaults to full safe-area battlefield and floating controls. Top-centre compact turn portraits/current actor, upper-left wave and team HP, upper-right pause; three lower-left active-slot portraits with chakra and contextual reserve on the active slot. Portrait activates/cancels jutsu through the existing canonical button; swap still uses the existing controller. Legacy rail can be tested via `?hud=legacy`.
- All 16 map selections remain available. Native scroll-snap single-column wheel previews the centered row after scroll settles, without reloading. Tap the row or Load to confirm, then Start.
- All eight V5 source plates retain their original 2048×1152 dimensions, map walk bounds and adaptive lighting. Remove artificial dock height from the renderer's available viewport; leftover edge margins use once-sampled map-colour gradients, non-playable. This is a temporary framing solution, NOT expanded art. True ultrawide gameplay needs artist-authored panoramas plus verified lighting-coordinate alignment. No cropped/stretched V5 art or new asset generation.
- Existing legacy HUD regressions are explicitly run in legacy mode; the new floating-tactical browser smoke verifies the actual default UI, wheel, fit, lighting, pointer pass-through, portrait activation/cancellation, available reserve swap, and pause. Performance remains advisory for this branch.
- Prior checkpoint's WebKit Nio recoil timing issue remains to be investigated separately. QA build/CI results and device playtest are required before promotion.
