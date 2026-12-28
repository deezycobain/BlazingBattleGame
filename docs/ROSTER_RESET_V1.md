# Roster Reset V1

The gameplay base is `5d12997248e7dc9a8ce673e6db903174477dfdc3` on `feature/ashbound-cinder-brute`. The inspected `main` and `dev` heads both pointed to `c07b3e5f8bb039028bc369df6379584c557304db`. The Common Fire branch is two commits ahead of that Unified Landscape base. Its build, Unified Landscape smoke and Common Fire checks passed. The same legacy paired-team, boot and Itachi checks failed on both baselines.

## Playable development roster

Normal summons and team selection use the combat-ready subset. The existing animation test route (`/?bbAnimationTest=1`) and dedicated arena QA keep archived and development fighters available with separate test saves. Generic encounter content uses the existing enemy catalogs.

| Wave | Character | Canonical ID | Eligibility | Remaining animation work |
| --- | --- | --- | --- | --- |
| 1 | Nio | `nio` | Combat-ready | Arena idle, run, Power Punch and Kamehameha. |
| 1 | Johnny Fore | `johnny_fore` | Combat-ready | Arena idle, run, Golf Drive and Emerald Bicycle Kick. |
| 1 | Itachi | `itachi` | Combat-ready | Active crow-strike and Amaterasu routes. |
| 1 | Sadao Maou | `sadao_maou_mgronald` | Development | Existing MgRonald preview has all four actions. The strict art contract still flags gutters, height/baseline and baked glow. |
| 2 | Senku | `senku` | Development | Validate and complete a general movement run. The existing retreat sequence is tied to the bomb presentation. Review recoil separately. |
| 2 | Tyler | `tyler` | Development | Dedicated Jutsu is pending. Verify general run against his idle and basic footprints. |
| 2 | Mashle | `mashle` | Development | Dedicated Jutsu and VFX are pending. Existing normalized run remains available in QA. |
| 2 | Labee | `lebee` | Development | General run and Meteor presentation still need review. Keep the signed-off artwork and existing persisted ID. |
| 3 | Obito | `obito` | Development | Dedicated Jutsu is pending. Great Fireball serves as the Basic, alongside existing idle and run. |
| 3 | Egyptian Gaara | `gaara` | Development | Sand Blast Basic is implemented. Replace or approve the separate placeholder Jutsu sequence and check run cadence. |
| 3 | Solar Pharaoh Naruto | `naruto_solar` | Development | Solar Rasengan Basic is implemented. Replace or approve the separate placeholder Jutsu sequence. |
| 4 | Ashbound and Cinder Brute | `ashbound`, `cinder_brute` | Generic enemies | Existing battle animation packs remain in use. Ashbound run and Cinder Brute walk remain provisional. |

Sub-Zero, Kakashi, Jiraiya, Sasuke, Pain, Scorpion, Rock Lee, Wong Fei-Hung, Killua, Zabuza, Gabimaru and Madara are archived from normal play. The Treasury cards remain in the isolated QA pool. Anubis remains a boss. Generic Road, Castle and Arena enemy registrations remain independent of the playable roster.

Crimson is removed from the current unit and asset registries, game rosters and published dedicated QA entries. His exclusive character directory and menu portrait were removed. His former shared stat defaults were carried into Nio's definition directly. The similarly named maps, shared summon effects and Git recovery history are retained. The historical standalone build template still contains intermediate migration anchors that are removed from assembled game entries.

Legacy ownership IDs, QA team namespaces, currencies and progression keys are retained. Labee accepts the original name on saved teams and reads historical progression entries. Normal battle entry repairs invalid team slots without rewriting the saved team before an explicit save. Existing active Road runs with ineligible fighters keep their stage and matching fighters' state when the fallback team takes over.

## Engineering verification

- The baseline already has configured-melee return/defer logic and action token guards. Nio's stationary-punch fixture exercises exact reach, genuine travel and combo settlement.
- The baseline's 2,600 ms watchdog expired after Meteor damage but before the final flash completed, leaving the Chakra turn record uncleared. Meteor now computes its watchdog from the cast, staggered impacts and final fade. Its flash callbacks respect the action token. The archived-roster browser smoke tests Meteor damage, cast completion and Chakra with the legacy Labee save spelling.
- Scorpion has the baseline approved-frame routing and shared sequence scale/anchor normalization. Sub-Zero has the baseline normalized Basic Attack sheet and dedicated Freeze Blast path. The specific later Foundation V2 fixes were unavailable. This milestone leaves inactive-fighter rendering and selection rehabilitation for QA.
- Build Integrity V1 comes from `4847c1923a6aad6d5f151c9bfe638cca2e590f29`. The original 11 negative cases are retained. Three roster-specific negative cases cover Crimson registration, Labee's saved ID/display contract and the active roster marker.
