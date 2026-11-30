# Project Frontier — World Lab 001

## Design contract (approved 2026-11-29)
Combat remains the core of Blazing Battle. Exploration becomes the primary RPG experience over time, with existing modes preserved as shortcuts. Original crossover world; handcrafted interconnected tile maps and randomized events; angled 2.5D visual depth with non-pixel anime semi-chibi sprites. Portrait mobile, floating joystick plus tap-to-move, one visible character, instant switching among active team members. Random starter team with fair combat composition. Visible encounters by contact or enemy detection/pursuit. Defeat returns to Sanctuary; HP persistence varies by region/mode. Soft progression gates. Summons remain primary recruitment; rare, complex world recruitment is secondary. Day/night from the beginning. Equipment and crafting deferred.

## Current isolated prototype
Open `frontier-lab/index.html` via a static HTTP server at the repo root. Existing Cloudflare build script copies this directory into dist. Placeholder Canvas art, two 26×24 handcrafted maps, camera follow, Y depth sorting, tile collision, BFS pathfinding, floating joystick, keyboard, reciprocal portals, three fixed demo character selectors, NPC/chest/encounter interaction anchors, 24-minute day cycle, advance-time button and separate local save key. No shared roster, real combat, reward grant or main-game storage writes. Not yet browser-tested or deployed.

## Next Codex task
Use this branch (base 7bacf184b3631c6d0f82775e6fe8ad49745b9454, Chakra V2). Do not merge or modify main/dev. Inspect existing runtime/modes, runtime/combat, registry, encounter director, persistence and deployment workflow. Keep lab isolated. Refactor prototype to reusable map, collision, input, entity and renderer modules as needed. Replace placeholder party with validated active team adapter only after identifying canonical game state. Avoid duplicated combat or economy logic. Implement actual encounter bridge only after defining battle entry/result contract and safe test account. Preserve team HP rules, starting chakra, battle outcome, idempotent reward grants and return position. Defeat returns to Sanctuary. Never write to live save from test lab. Keep day clock paused during battle and background. Add deterministic event anchors and test aggressive/passive enemy behaviors. Do not generate final art until camera scale is approved.

## Acceptance checks
- Chromium and WebKit at mobile viewport; pointer cancellation, diagonal joystick and tap path around buildings; no stuck movement.
- Cross map boundary in both directions; correct spawn and no portal bounce.
- Collision radius and corner pathing; cannot walk through water/buildings/trees.
- Instant switching, night lighting, advance time, reload persistence, reset and separate save namespace.
- Verify normal game and existing animation lab unchanged.
- Run existing build and regression tests; publish a separate Frontier-only preview (never replace active gameplay deployment); report exact URL and commit.
- Current pure logic checks passed for all portal targets and spawns, direct route (21 steps), obstacle detour (12 steps), blocked target rejection. Browser behavior and full build still unverified.

## Validated continuation (2026-11-30)
The approved design contract above is unchanged. The lab now loads `world.js`
(reusable map definitions, circle collision, tile-center BFS, camera bounds and
foot-depth ordering) and `lab.js` (isolated input, persistence and Canvas adapter).
No production runtime is imported. The independent deployment contains only
`index.html`, `world.js` and `lab.js`; its root opens directly into the lab.

Fixes: circle/rectangle corner collision; center the starting tile before routing
from an off-center joystick position; stop the old route on pointer down; clear
movement/capture on blur, background and reset; validate saved coordinates and
character index; support shifted WASD; resize the backing canvas with its element;
phone safe-area spacing, larger button labels and a viewport-aware world height.

Checks: `node scripts/test-frontier.mjs`,
`node scripts/frontier-browser-smoke.mjs` (after `npm run build` and starting
`scripts/serve-dist.mjs`). See [QA-2026-11-30.md](QA-2026-11-30.md) for results,
known baseline failures, deployment and integration boundaries.
