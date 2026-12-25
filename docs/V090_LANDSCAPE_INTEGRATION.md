# V0.9.0 — Unified widescreen development plan

**Status:** integration branch, not a release. V0.8.0 remains frozen. Baseline source: `19191c5d3751441a44c42762a52b42b2d048ef25` on `experiment/johnny-fore-qa`. The Moonveil panorama and prior improvements are included. Main/dev and checkpoint refs remain untouched.
 
## Audited foundation

- Main: `8f81696ab445ffc1d2715f8002c2609814762f82`; dev: `31650c9a250f93d22bc050ec5558cb087ab336ff`; frozen V0.8: `e480921356367233385c00684e795e844c7a4602`.
- Older full-game branch `experiment/widescreen-full-game` at `885db977d78ad6be59e46aeae879465d70c0206a` is not the base. The newer QA branch contains the full-game shell too. Hosted normal and arena routes served exact baseline metadata for the audit.
- Baseline [CI 51741041401](https://github.com/deezycobain/BlazingBattleGame/actions/runs/51741041401) succeeded, including full build, cinematic/relative input, combat, both full widescreen and final layered arena browser smoke (Chromium/WebKit). Cloudflare check succeeded. The previous viewport/recoil failures are not reproduced in this run; remain physical-device/intermittency QA gates, not reasons for an untested rewrite.
- `scripts/widescreen-preview-postprocess.mjs` emits normal and explicit QA entry pages from the generated portrait shell. `runtime/ui/widescreen/layout.css` contains substantial existing landscape reflows. Preserve those working screen paths until each design is reviewed.
- `scripts/ironveil-layered-entry.mjs` transforms the landscape experiment into the isolated arena, injecting relative pointer, magnetic cancel, chained movement, Nio/Johnny registration and arena-specific HUD/renderer. The normal Road/Castle entry still uses the legacy field/camera and dock. Do not point campaign navigation at the arena.
- `runtime/registry/unit-index.json` has 23 entries (including Anubis). Nio/Johnny are absent from canonical index; Sadao is listed as playable but collection flags inventory_visible=false, battle_ready=false. Itachi, Senku, Sub-Zero and Obito have visible/battle-ready canonical entries. Obito's canonical Jutsu is pending. Itachi ordinary basic circle radius 112 and 2 starting chakra; QA multi-target behavior is not canonical ordinary play. Sadao's canonical chakra starts 0. Nio/Johnny preview definitions and 4/8 chakra must not silently become production values.
- Normal mode uses ordinary local storage on that origin. QA uses `preview-session.js` storage prefixes plus ownership/economy wrappers. New branch preview is a new origin; existing local saves are not automatically copied. No migration/reset of existing origins in this first slice.
- `runtime/ui/home/home-*.js` and build inline compatibility styles still produce many portrait-era rules. The right architecture is a narrowly scoped landscape layer and reuse of established route handlers, not a new SPA or recreated UI flows.
- Home utility shortcuts Missions/Inbox/Shop/Chat/Friends/Menu call legacy route lookup and show “coming soon” if no real route exists. Audit actual systems before assigning fabricated features to a visual menu. Summon and Forge are working routes, not proof of a standalone shop economy.

## Screen-by-screen inventory

| Surface | Verified source state at baseline | V0.9 plan |
| --- | --- | --- |
| Home, profile setup & profile | Live Home shell, battle/units/summon/forge routes, currencies, player profile; existing landscape CSS; old art/buttons still used | Native wide scene, clear navigation, touch-safe utility, shared tokens. First slice in this branch |
| Battle mode selection | Home modal, Road/Castle buttons | New landscape framing, retain existing handlers. First slice |
| Display settings | Dialog / fullscreen / QA controls | Two-column landscape layout and portrait rotate cue for mobile; keep QA routes visible in development. First slice |
| Collection | `runtime/ui/inventory/inventory-screen.js`, existing responsive grid; canonical ownership; details open on card | Persistent screen header, compact card grid, focused detail pane; preserve selected item and existing back/home/team routes |
| Team | Generated `#teamScreen`, three pairs and six slots, scrollable roster, stored team | Landscape two-pane formation/roster, stable selections and Save, no new save format |
| Details / full art | `runtime/ui/unit-details-screen.js`, tabs, resonance, stats/abilities, overlay art | Full-height split, no clipped art or stats; preserve canonical stats/abilities |
| Summon lobby & reveal/results | Generated `#summonScreen`, `#summonPullScreen`, 5-column ten-pull, normal paid & isolated QA pulls | Wide banner/action layout, cinematic reveal, five-by-two results; paid costs and rewards unchanged |
| Forge | `.forgeShell`, current progression bridge and existing crafting/rerolls | Wide art + action panels, verify balance/duplicate shard handling |
| Road/Castle intro/results/pause | Existing mode/controller/reward logic | Landscape screens and then shared battlefield/HUD; preserve pair/reserve initiative, run/reward/defeat semantics |
| Missions/inbox/shop/social | Shortcut handlers exist, some routes not implemented | Design only after route/data inventory; no dummy purchases or fabricated daily content |

## Integration sequence and release gates

1. **Foundation:** one landscape-first UI token/viewport contract, native Home/Battle selector/Settings, install portrait cue, no modification of arena renderer or battle rules. CI covers existing normal journey and arena regressions plus new native home geometry and rotation cue. Physical device/user visual signoff required.
2. **Menus:** collection and team first, then details/full art, summon/reveal/results and Forge, profile/pause/result screens. Update only scoped presentation and existing route handlers. Screenshot at 667×320, 844×390, 932×430 and desktop, inspect standalone safe areas. No placeholder screen advertised as functional.
3. **Combat extraction:** from QA, consolidate world-coordinate mapping, relative input/cancel, renderer/HUD, animation placement and attack sequencing behind shared modules; preserve campaign encounter/turn/cost/reward semantics. Start with one Road wave and legacy roster, verify ordinary and arena via same primitives, then Castle/reserves and fallback maps. Avoid wholesale postprocessor substitution.
4. **Roster promotion:** canonical Nio/Johnny unit/data/runtime maps, asset manifests, ability IDs/costs and routing, approved stats/rarity/starting chakra from owner, normal collection/summon unlock and exact save ID/alias compatibility. Sadao separately gated by complete roster review. No QA unlock/free summon/forced starting chakra leaks into normal mode.
5. **Release gate:** normal profile/ownership/team/progression reload, paid summons/Forge, Road/Castle victory and defeat/reward, normal-vs-QA save isolation, full smoke matrix, phone landscape/standalone controls, visual signoff. Keep prior branches and do not merge main without approval.

## First slice decisions

The new `data-bb-v09-shell` applies only to ordinary widescreen and ordinary widescreen QA. It adds scoped `landscape-hub.css`, using the existing approved Iron Court panorama as a provisional home stage, existing game logo, prior hidden-leader/social presentation and actual Home buttons. The asset choice is reversible and requires visual review. Old navigation image art is retained in the repository/portrait/arena; ordinary landscape displays legible native black/gold controls. Landscape settings retains display and test links. Other menus keep their current working reflows until their individual redesign. Mobile portrait shows a rotate prompt without resetting battle/account state. No new paid services or third-party art.

No claim of full V0.9 completion or normal combat parity.


## Visual pass 2 — unified landscape menus

Owner feedback: the first hub pass was not visually cohesive; legacy portrait controls and mixed light/dark themes were still prominent. The second pass uses a dark lacquer/brass palette, panorama-backed navigation and mode cards, compact profile/currencies, consistent headers and touch controls. Inventory is a wider card gallery; team formation has three horizontal front/partner pairs with a separate roster; detail art and scrolling stats/abilities sit side by side. Summon lobby, reveal results and Forge receive matching panel styling and maintain their current authored content and economic rules. Existing artwork is reused; no new art or game systems are implied.

The two prior CI attempts failed at different existing combat smoke assertions (WebKit Nio impact beat; WebKit reserve portrait tap). Neither reached the full widescreen smoke. Separate menu and combat CI steps now run independently after a successful build, with formation geometry, detail panel separation and touch target assertions. Physical device visual signoff remains mandatory. No combat logic, account values, roster or storage changes in this visual pass.

Live Chrome review of visual pass 2 confirmed all 21 inventory card images loaded and the new gallery opened. It exposed a legacy runtime pinning the old scroll backgrounds via inline important styles, a V8 two-row deck rule, and old team parchment/row alignment. Follow-up fixes disable only the legacy background pin in the V0.9 shell, retain the same profile/economy sync, resolve the grid conflict, and apply dark formation panels, clearer roster names and independent scrolling. The first menu CI hit a 43.8px animated slot measurement; the follow-up waits for navigation settling and adds touch-size margin. The same run also failed late in the arena viewport resize test; arena combat code is unchanged. Await follow-up regression and mobile signoff.

Live follow-up confirmed the old scroll textures were removed and the three pair rows rendered. A remaining roster grid intrinsic-height overlap was corrected with explicit row tracks, dark empty slots and a regression assertion for non-overlapping cards.


## Landscape map QA and legacy archive policy

The full-game QA Battle menu now links to the separate Arena QA launcher (Select Map). The launcher remains the single source of selectable maps and retains the last selection in the arena QA save. Its catalog is Ironveil Bridge, Moonveil Shrine, Ashline Foundry, Crimson Beast Domain, Valley of the Titans, Devastation, The Iron Court, and Eclipse of the Dunes. Only landscape assets may be added to that catalog. The earlier standalone Ironveil test shortcut is no longer advertised in settings; its route remains available for historical regression checks. Arena QA has a return link to the full-game QA menu. These environments still have independent saves and roster definitions.

Legacy portrait build history is preserved by the existing `checkpoint/vertical-production-2026-12-24` and `checkpoint/vertical-development-2026-12-24` branches. The old portrait battle assets are excluded from the active arena picker, but physical asset deletion or relocation is deferred: `runtime/modes/blazing-road-content.js` still binds five old Road maps (South Sac Approach, Moon Statue Garden, Lantern Garden, Shinobi Overlook and Training Grounds) under `assets/maps/blazing-road/` to required walk polygons, perspective, spawn anchors and stage rotation. Replacing these in ordinary Road/Castle requires adapting each encounter to the new landscape coordinate contract and validating the full campaign before retiring the legacy files. This pass does not change normal map rotation or promote QA-only units into the canonical roster.

## QA continuity follow-up

The exact hosted baseline `680c95d4e637a928d4824504bd81a7c1c0214a1e` was verified. [CI run 51750464678](https://github.com/deezycobain/BlazingBattleGame/actions/runs/51750464678) passed the full build, both Chromium/WebKit widescreen journeys, Itachi/Maou and Nio arena checks. The cinematic smoke stopped because its old blanket ban on widescreen links rejected the intentional QA return link. The corrected test permits exactly the two intended routes and still rejects legacy entry routes.

Live browser review selected Moonveil, verified all eight catalog choices, inspected the arena test team (Nio, Johnny Fore and Sadao Maou present), and returned to the full-game QA profile. Re-entering the arena had an intermittent incomplete launcher load; one refresh restored Moonveil. The legacy arena team editor still displayed the parchment theme and overlapping roster cards. The follow-up loads the existing V0.9 stylesheet in the arena and shares only team-screen styling and color tokens, leaving Home, the launcher, battle and QA storage unchanged. The new browser assertions enforce non-overlap, horizontal pair geometry, roster availability, account return, and persisted map choice. Full browser validation of the follow-up and on-device visual review are still required. Track intermittent hosted loading separately from CSS or combat issues.

Normal full-game collection and campaign still use canonical data and legacy Road geometry; no new unit promotion, battle rule, map deletion, or save migration is part of this pass. Next: verify the arena team visual fix, then start the shared landscape campaign battlefield extraction before canonical promotion.

## V0.9.1 — Landscape visual direction and Road tactics experiment

Home moves from a stacked utility menu to a horizontal, artwork-backed destination deck: Battle, Summon, Units, Forge. All four retain their actual route handlers. Reuse existing map/card imagery for the first art pass; the Iron Court backdrop and Ashline Foundry Forge tile are provisional until dedicated wide Sanctuary/Forge art is approved. The duplicate Legacy event shortcut is hidden on the V0.9 landscape Home because the Summon destination already opens it. Player profile, wallet, display and settings controls remain.

Summon uses one fixed landscape banner stage and a separately scrolling control pane. Legacy, Legendary Itachi and Treasury Collection I share the selector; selecting a banner does not spend currency. Existing pulls, Treasury test actions, exchange, banner details, Forge routes and reveal animation are reused. The existing paid single/ten-pull regression remains, with new geometry and banner switching checks across phone sizes. No new economy rules or asset generation.

Road AI audit: random personality selection and re-sampling random scores during sorting made targeting inconsistent. The initial isolated tactics layer scores each candidate once. For ordinary Road enemies, stage 1 prioritizes proximity; stages 2–6 progressively blend toward stable roles. Rookies pressure nearby units, blond rookies and masked scouts value allied combo formations, rogue kunoichi seek clustered targets, and purple-scarf kunoichi/mist rogues prefer separated targets. Approach weights also favor role-appropriate hit count or combo support and hitting the intended target. This respects Road's shared team HP rather than incorrectly treating individual fronts as weakened. Castle/boss and Arena targeting retain legacy weights. No damage, HP, turn speed, evade chance, terrain, or roster changes. Pure scoring tests cover roles, stage ramp, stable ranking, approach priorities and boss isolation.

**Remaining AI work:** verify on actual battles; replace the legacy attack fallback only once misses/terrain paths are validated in both combat shells. Then add readable enemy intent telegraphs, movement budgets, meaningful enemy archetype actions (guard/support/ranged, crowd control), authored role formations and boss phases. Tune difficulty by player decision pressure and counterplay, not HP inflation. Integrate with the shared landscape campaign battlefield before expanding the system into Arena/Frontier. This first pass does not yet supply new enemies, abilities, boss phases, or full difficulty balancing. Live phone review and full build/CI are required.

Live desktop QA confirmed the new deck and banner switching. Visual follow-up corrects Treasury legacy absolute positions, removes the overlapping redundant ten-pull ribbon, aligns secondary controls in one row, clarifies QA vs paid pull copy, and uses clean Tyler character art and the Ashline Foundry panorama for Units/Forge. These remain temporary art choices pending on-device art direction review.

Actual QA single and ten-pulls returned cards successfully; all ten cards occupied two rows. A final results-only landscape style removes the inherited parchment surround, centers single cards, keeps a five-column ten-pull gallery, and leaves the reveal effects unchanged. Banner detail contrast is also improved.

Landscape reveal pass. In the V0.9 shell the existing portal, flip and special effects play centered. On completion the card moves left and the outcome and actions sit to its right. Standard cards keep 3:4 proportions and Treasury keeps 3:2. The menu uses directional transitions and press feedback, with reduced motion support. The browser smoke checks settled reveal geometry across short phone sizes. No changes to pulls, saves or combat.
