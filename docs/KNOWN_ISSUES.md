# Known Issues

- V0.10.14 received physical iPhone approval for its battlefield. Its [baseline CI](https://github.com/deezycobain/BlazingBattleGame/actions/runs/52030859075) built successfully and had outstanding impact timing and menu assertions. Earlier runs also observed intermittent WebKit per-pulse recoil and resize failures. These are baseline regression risks. The [previous dev build](https://github.com/deezycobain/BlazingBattleGame/actions/runs/52036642767) also failed legacy paired-team layout, combat-dock and Itachi checks. The legacy checks still run against the historical entry.
- The inherited Home requests for decorative leaf and branch textures and the old Kakashi banner fallback can return 404. The same files are missing on the V0.10.14 preview.
- Headless frame pacing varies by engine and runner. 60 FPS is a performance goal. Use physical-device testing for performance and Safari Home Screen behavior.
- Nio and Johnny Fore use the approved arena registrations and test balance. Sadao Maou remains a QA candidate whose original sprite pack fails the strict artwork contract. QA access is enabled across both release branches.
- Browser saves are scoped to their origin. Production, development and prior preview hosts each retain their own saves. Existing dedicated QA pages keep their original prefixed data.
- Blazing Road and Phantom Castle use the landscape battlefield selected in the picker. The previous portrait Road camera, terrain hooks and artwork are retained for historical regression testing on the legacy entry.
