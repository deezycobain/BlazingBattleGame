# Full Game Preview V1

Use `/widescreen.html` on the Cloudflare preview for `experiment/widescreen-full-game`. The original Ironveil test remains at `/landscape.html` and on its own branch. Use the full game branch alias for repeat testing so browser storage stays on the same origin. Saves are local to that origin, including player name, coins, Embers, ownership, teams and Road progress.

The widescreen entry uses the current game shell and its ordinary routes. It reflows Home and battle selection, first-login setup, team editor, collection, character details, Forge, summon banners, reveal and results, Road and Castle HUDs, and battle results. The team editor has assigned pairs alongside a scrollable roster. Character details have artwork beside the tabs. The ten-pull grid uses five columns. Road and Castle keep their authored playfields, camera timing and movement bounds. The landscape battle layout fits the full playfield next to the dock and suppresses camera magnification to keep it visible. Missions and other Home shortcuts with “coming soon” behavior still depend on the existing game providing a route.

Home and Settings expose the same display control. A tap requests browser fullscreen if supported. On iPhone Safari, Immersive View uses the available viewport and keeps Safari’s controls under Safari’s control. Add to Home Screen is optional and supports standalone launch. The preview requires a network connection.

The Ironveil source available in the repository is the **384 × 216** placeholder. A replacement needs the original uncropped **16:9** PNG or WebP at **1920 × 1080 or higher**, with the same composition and walkable floor alignment. The original combat launcher can load that file locally in the meantime.

Run `npm run build:landscape`, start `npm run serve:dist` and run `node scripts/widescreen-browser-smoke.mjs`. The smoke uses fresh browser storage, pays for its pulls and uses a finite test fixture for the ten-pull balance. It checks the reward screen using a deterministic final enemy state. The portrait entry and Ironveil combat entry also build independently of the widescreen layout.
