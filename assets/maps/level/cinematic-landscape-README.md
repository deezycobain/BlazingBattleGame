# Blazing Battle | Dramatic cinematic realism — landscape V4

## Locked art direction
The user approved the strong-toned crimson style study and asked to center the beast and apply the same extreme dramatic lighting to the other environments.
- Real photographic material detail; no anime rendering, cel shading, cartoon or painted fantasy treatment for backgrounds.
- Harsh directional light, near-black saturated shadow masses, bold flat color fields, deep navy skies and selective vivid color accents.
- Keep the landmark imposing, tactile and cinematic; quiet negative space and scale carry mood, not excessive particles or clutter.
- Preserve a broad continuous playable lower foreground, preferably about half the screen, with restrained texture. No foreground obstruction.
- Preserve original fictional designs, and keep environmental landmarks baked into the scene as directed.

## V4 backgrounds
- `crimson-beast-domain/background.png`: centered crimson spirit, scarlet and deep navy.
- `valley-of-the-titans/background.png`: hard-lit stone guardians, bright waterfall and open shallow teal water.
- `devastation/background.png`: front-facing, small distant levitating mystic and high-contrast dust-ringed city.

All three background PNGs are 1672 × 941. The approximately 47–48% open foreground is a visual estimate, not a collision contract.

## Parallax / preview
V1 transparent atmosphere and foreground overlays remain present on this branch. Their preview opacity has been reduced to protect the V4 contrast. This is provisional tuning: the original effects have not been recolored or vetted with V4 in live gameplay.
Open `cinematic-landscape-preview.html` beside the map folders for a local static art preview. Layer intended draw order: background, atmosphere, gameplay units/effects, foreground, UI. Never move the static combat ground relative to units.
Manifest settings are art-review starting points. Test effects against mobile and desktop gameplay, HUD placement, sprite legibility and reduced motion before approval.

## Status
V4 is an art-only candidate on an isolated branch; no combat engine or map selector integration, no live browser playback, no deployment, and no changes to main/dev. V1 backgrounds remain on their prior asset branch.
