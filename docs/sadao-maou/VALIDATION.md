# Validation record

Base: `cd769a600748022c99be22df4badc772ebf8d06d`. These checks exercise the final built `dist`, not the standalone source shell. The deployment must additionally report this branch's actual deployed commit through `BB_BUILD_META`.

| Check | Result |
| --- | --- |
| ZIP CRC and 64 supplied SHA-256 entries | PASS |
| Exact runtime bytes: 36 body frames, eight VFX, master | PASS |
| Corrected run resolver order, no second 4/8 swap | PASS |
| `npm run validate` | PASS, including all existing validators and new Maou integration checks |
| `BB_BRANCH=codex/sadao-maou-common npm run build` | PASS; unchanged visual-contract finalizer remains last |
| `git diff --check` | PASS |
| Maou targeted browser suite, Chromium at 390×844 | PASS |
| Maou targeted browser suite, WebKit at 390×844 | PASS |
| Existing paired-team/browser QA smoke, Chromium and WebKit | PASS |
| Existing Legendary Itachi summon smoke, Chromium and WebKit | PASS |
| Existing combat-recovery smoke, Chromium | PASS |
| Existing combat-recovery smoke, WebKit (final serial run) | PASS |
| Completed Maou summon face / paid pull after WebKit CSS fix, both engines | PASS; screenshot inspected, front facing player, back hidden, one Ember / one duplicate |
| Strict Maou pixel/visual audit | **FAIL as required**: 29/36 frames have an unresolved issue; production readiness remains false |

The existing WebKit combat-recovery smoke initially failed its unchanged fixed 900 ms Scorpion capture (two and three distinct run frames observed, minimum four). Those loaded runs are failures, not passing evidence. The final serial run **passes the unchanged assertion and entire recovery smoke**. No production/test assertion was relaxed to hide this result. The unrelated full browser suite was not declared universally passing; the recovery handoff also documents an older Chromium Home HUD text-boundary issue.

## Targeted browser coverage

Both engines verify normal roster/starter defaults, a test grant of only Maou plus normal starters, inventory/card and level-1 progression, saved team selection, real UI Road entry, all 44 required body/VFX images decoded before gameplay, and first-drag rendering of all eight run frames with a fixed draw rectangle. The delivered frame order is read from the runtime resolver and checked against the exact imported PNG hashes.

Explicit deterministic combat scenarios verify one Basic damage event and all eight body poses, one special damage event during actual impact, eight casting poses, frame-6 release, three distances (70/210/340 logical px), left/right projectile mirroring, a single independent projectile, no damage on target death/token interruption, cleanup, all six recoil poses and recovery to idle. They use the existing `resolvePlayer`, configured melee driver and action tokens. Road initiative is excluded from those scenario fixtures, and a controlled browser clock supplies deterministic one-shot sampling. Normal entry, drag and paid summoning run on real browser clocks; sustained device FPS is not certified.

The final Chromium rerun also verifies the authored socket against the manually identified approved frame-6 palm through the actual canvas transform (less than eight logical px in both facings), and runs recoil through real `finishAction` cleanup so its six poses cannot be cut short by the legacy 220 ms delay. The full source validation/build and unchanged final scale authority pass again after these corrections.

The paid summon test selects Maou through the actual pool/paid-pull handler, shows **COMMON**, uses the delivered master, subtracts one Ember and adds one duplicate. The final normal-account check compares the original raw collection, progression, unit progression, team, wallet and Road-save values and confirms Maou is still unowned there. Browser page errors are required to remain empty.

Final screenshot inspection caught a WPE/WebKit back-face compositing problem that label/reward assertions alone did not detect. Maou's settled `done` state now explicitly flattens the front and hides the back. Focused Chromium/WebKit paid-pull checks and screenshot review pass after the fix; the targeted suite now asserts the computed face state as well. No preceding reveal stage or another fighter's CSS was changed.

The initial WebKit timing record verifies frame-6 release, arrival times that increase with distance, exactly one projectile/impact, and zero surviving projectile or casting-pose objects after cleanup. Final hand-placement review corrected the release socket to the approved raised palm (+22, −63 logical px), so exact travel times are rechecked on the deployed build. Timing samples use the controlled clock, not the supplied 2.3-second reference video's fixed duration.

## Limits

The full artwork blocker table and unchanged archive hash are in [INTEGRATION.md](INTEGRATION.md); every frame measurement is in [visual-contract-report.json](visual-contract-report.json). Idle passes the numeric source checks. Run/basic/recoil/cast art still requires revised approved sources for strict production compliance. Cold WebKit pose sampling under host load was unreliable before deterministic timing fixtures; real-device motion/performance remains a playtest concern.
