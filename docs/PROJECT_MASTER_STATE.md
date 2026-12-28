# Blazing Battle — Authoritative Project Master State

## V0.11.0 Unified Landscape

V0.11.0 is the official complete-game baseline. Both `main` and `dev` start this release at the exact commit named by `checkpoint/v0.11.0-unified-landscape`. The [manifest](../MASTER_MANIFEST.json) records the runtime source commit, prior heads and verification. The served `BB_BUILD_META.commit` identifies each deployment.

- [Full-game playtest](https://blazing-battle-game.blazingbattle.workers.dev/)
- [Development preview](https://dev-blazing-battle-game.blazingbattle.workers.dev/)
- [Chromium and WebKit hosted candidate verification](https://github.com/deezycobain/BlazingBattleGame/actions/runs/52038866814/job/160902648561)

The default URL and standalone manifest start on Obsidian Ember Home. The shared account supports summon banners and reveals, collection and unit details, team editing, Forge, progression, Blazing Road, Phantom Castle and the selectable Arena. All combat modes render with the approved V0.10.14 arena. Road retains stage sequencing, encounters, shared HP, saved runs and rewards. Castle retains its existing boss encounter and rewards. The selected landscape map supplies the battlefield and movement geometry across modes.

QA privileges are enabled on both main and dev until the owner changes the policy. Summons are unlimited, the playable roster is unlocked, half-chakra starts and the existing test controls remain available. Core account keys retain saved teams, currencies and progression. Preview storage remains origin-specific. Dedicated historical QA routes retain their separate save namespaces.

## Battlefield and roster

The owner approved the battlefield on iPhone at `278a12c58e22ba78198294342633e1b8cb6e75e3`. The frozen ref is `checkpoint/v0.10.14-approved-2026-12-26` and the original [arena preview](https://feature-v105-floating-tactical-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa.html) remains available. The same art, camera, scale, floating HUD, relative drag, snap cancel, attack routing, adaptive lighting, shadows and environmental behavior form the unified battlefield.

- **Maps (16)** — Ironveil Bridge, Moonveil Shrine, Ashline Foundry, Crimson Beast Domain, Valley of the Titans, Devastation, The Iron Court, Eclipse of the Dunes, Crimson Colossus, Arcane Academy, Absolute Zero, Tokyo Beyond, Petrified Kingdom, Nether Court, Hollow Village and Ashen Expanse.
- **Playable roster** — Senku, Crimson, Sub-Zero, Lebee, Tyler, Itachi, Kakashi, Obito, Jiraiya, Sasuke, Pain, Scorpion, Rock Lee, Mashle, Wong Fei-Hung (Jackie Chan), Killua, Zabuza, Gabimaru, Madara, Egyptian Gaara, Solar Pharaoh Naruto, Sadao Maou, Nio and Johnny Fore. Canonical unit IDs live in `runtime/registry/unit-index.json`. The existing arena registration supplies Nio and Johnny Fore and enables the Sadao Maou candidate for QA. Anubis is a boss.
- **Incomplete** — Sadao Maou has a known strict artwork-contract failure. Some units retain provisional balance or incomplete abilities (see their unit data). Project Frontier and unimplemented home shortcuts are outside the release scope.

## Branches and recovery

- `main` is the official complete production line and `dev` is the complete development line. The branches diverged historically. Main-only starter-account and QA fixtures remain recoverable in the old production ref.
- Pre-promotion main `8f81696ab445ffc1d2715f8002c2609814762f82` is already frozen on `checkpoint/vertical-production-2026-12-24`. Pre-promotion dev `14ad3bc1afb7d4909cb875795942233779b25221` is preserved on `checkpoint/pre-v0.11.0-dev-2026-12-26`. Earlier V0.8 and vertical development checkpoints remain frozen.
- `feature/v105-floating-tactical` remains the working approved battlefield preview. Obsidian Ember, the V0.9 integration line, and older landscape arena experiments are already in dev history.
- All other refs remain available as historical references. Branches with commits outside pre-release dev include the two `assets/*` map branches, `chore/actions-artifact-retention`, the Scorpion frame/idle branches, `experiment/recovery-common-roster-2026-10-18`, the rig-recoil and Scorpion puppet experiments, `experiment/v1015-viewport-qa`, `experimental`, the Animation Lab and Motion Studio branches, `feature/combat-hud-v2`, `feature/landscape-foundation`, `feature/project-frontier`, the rig animation and Solar Naruto polish branches, `playtest/friend-full-game` and `studio/sprite-pipeline-pilot`. Their unique artwork, source, workflows and prototype functionality are retained on those refs.

## Roster Reset V1

The [roster matrix](ROSTER_RESET_V1.md) documents the isolated feature branch, its gameplay base and animation requirements.

## V0.11.1 Engineering Stabilization

The [stabilization notes](V0.11.1_ENGINEERING_STABILIZATION.md) describe the isolated candidate, reconstructed corrections, and browser verification.

## Known issues and next work

See [known issues](KNOWN_ISSUES.md) for verified limitations and [working rules](WORKING_RULES.md) for maintenance. The next content task is a distinct enemy sprite and encounter role using the existing encounter director and approved battlefield. Continue with roster and team synergies, replayable progression and incremental Frontier work.

### Feature branch — Common Fire roster (pending playtest)
- Ashbound Foot Soldier and Cinder Brute are new canonical Common/Fire entries on `feature/ashbound-cinder-brute`, based on V0.11.0. QA summon, inventory/team, and native Arena enemy registrations share their original art.
- Ashbound: HP 58 / ATK 29 / DEF 24 / SPD 65, mobile melee; 4 idle / 6 run / 6 attack / 3 recoil. Cinder Brute: HP 85 / ATK 36 / DEF 38 / SPD 38, 18% larger authored canvas scale, slower heavy walk; 4 idle / 4 walk / 6 attack / 4 recoil. Balance provisional.
- Temporary master-art cards and enhanced melee Jutsu reuse the six basic attack frames. Original 1024x1024 packs remain in the owner's Library; runtime frames are 512x512 alpha WebP, pivot (256,461). No newly generated art/VFX.
- Arena includes the two enemies in fire-themed map pools and fallback pools, with the Brute at the front of mixed formations. Existing Road/Castle authored enemy compositions are unchanged.
- User device feedback: both visual identities/scale fit the game; Ashbound six-frame run rejected; Cinder Brute four-frame walk needs smoother weight transfer. Keep both original motion sets provisional until replacement GIFs are approved. No art substitutions or auto-inbetween claims.
- Movement correction: remove the Common Fire-only 300/165 world-unit cap from unified drag, restoring V0.11 shared battlefield bounds, relative touch control and magnetic cancel. Stats, AI role cadence, attack/Jutsu reach, art, map/viewport geometry and QA privileges remain unchanged. Legacy movement_range metadata is not used as a unified landscape drag limit.
- No production promotion or physical-device approval yet. Browser/CI verification is separate from static frame and tactical tests.
