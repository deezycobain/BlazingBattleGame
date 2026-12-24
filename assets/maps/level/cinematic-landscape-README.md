# Blazing Battle | Cinematic landscape maps — V1
Art review package. Open preview.html after extracting this zip. No web connection, account or installation required.

## Files
Three original ~16:9 backgrounds at 1672 × 941 px, each with two matching transparent RGBA atmosphere/foreground PNG overlays. The dramatic landmarks are baked into the background as requested. 
- **Crimson Beast Domain:** crimson desert, glowing beast, warm horizon dust and close embers.
- **Valley of the Titans:** ancient guardians and waterfall; mist and delicate reflective spray.
- **Devastation:** wide ruined plaza, distant floating antagonist and devastated city; dust and ash.

## Preview
Select a map, toggle motion/effects, move the pointer over the battlefield or drag on touch to see subtle foreground and distant movement. No audio. The ground is intentionally fixed. This is an isolated art preview, not the combat engine.
The map art presents approximately 48%, 41%, and 46% uncluttered open foreground respectively; these are visual estimates, NOT verified playable collision regions.
For integration, keep decorative overlays noninteractive and put gameplay sprites between the atmosphere and foreground. Render the UI above all. Avoid excessive opacity or camera movement. Match final combat bounds to the real engine camera and HUD. Prefer lightweight composited layers and stop movement when the game is paused or reduced motion is selected. The manifest gives starting-point artistic tuning only.

## Status
No Git branch, commit, deployment, or gameplay test. User approval and actual landscape combat-camera validation are still required.

Preview script passed static syntax validation, but live browser testing could not be completed because the local Chromium executable was missing. PNGs and archive integrity were validated.
