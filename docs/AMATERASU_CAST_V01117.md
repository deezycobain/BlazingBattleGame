# V0.11.17 Amaterasu cast

Base: feature/v0.11.16-hud-ultimate-vfx @ 0c6bd052accfbbf92b94dd8b5024015a52eaf33d. The user supplied the cast and blown-fire packages and approved battlefield testing.

- 60 cast cells and 45 blown flame cells at 30 FPS, each split across 3 WebP pages. Existing 120-cell Crossing engulf stays unchanged.
- Dedicated cast starts at 0, release at 700ms (frame 22), detected target arrival at 1500ms, damage/burn at 1750ms with existing 130ms splash stagger. One target finishes at 5500ms.
- Atlas rectangles use the existing idle registration, actor-facing transform, terrain depth, lighting and shadows. Estimate mouth position through initial lean; hold final emission point once body starts recovery. Last 180ms blends to idle; final 250ms of projectile fades into engulf.
- Ultimate HP damage occurs once on impact. Zero-HP targets stay renderable through the cast-local pending KO set and receive repeated presentation-only recoil; existing KO routine runs at the end. Global KO changes are intentionally not included; other attacks require separate audited coverage.
- Basic, regular Jutsu, costs, targeting, victory checks, burn and QA flags remain unchanged.
- Unit test covers timing, atlas indexing, single impact and deferred KO. Browser regression checks decoded art, pause/resume, costs and damage. Actual browser/visual quality must be verified by CI or playtest before promotion.
