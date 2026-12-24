# Nio landscape QA — second pass

Branch: `experiment/nio-combat-qa`. These changes are experimental only; neither dev nor production is promoted.

- Install the standalone QA page `/ironveil-qa.html` from its stable branch preview origin. The static QA manifest uses a unique, query-free start URL and app ID. Legacy `/ironveil-layered.html?qa=1` links redirect to that page. `/widescreen-qa.html` also has a separate static manifest; Nio remains exclusive to Arena QA.
- The existing QA save namespaces and normal release guard are unchanged. Old Home Screen shortcuts may need removal/recreation to adopt the new launch path; actual iOS Home Screen verification is required.
- The generated arena presentation controller increases existing body dimensions by 12%, using the existing approved feet-pivot placement. The portrait controller and attack/target ranges, coordinates, combat stats and engine are unchanged. Check everyone visually and verify hand/VFX offsets on actual device before accepting.
- Nio's provisional splash card art is in `_not_for_runtime/nio-qa/runtime/card-art.webp` (1024 × 1536 WebP). His supplied master and eight idle frames are unchanged. QA card, summon metadata and team-editor art reference the new illustration; the supplied master remains unchanged in the asset pack. Still uses placeholder combat and needs authored action frames.
- Arena selector offers Ironveil Bridge, Moonveil Shrine and Ashline Foundry. New plates are 1600 × 900 WebP and use reflected scenery wings while allowing movement across the full visible flat floor. They have no collision obstacles, foreground props, or independent campaign encounters; the Ironveil master remains the authored wide reference. Selection is isolated by mode and retained on reload. Art is candidate pending user review.
- Browser smoke exercises static manifest launch, QA roster, sprite foot pivot, card decode, selection persistence, expanded bounds, Nio combat and existing art fallbacks in Chromium and WebKit. CI is configured to run on this branch.

Live desktop preview check (Dec 22): dedicated QA route opened without query; Nio appeared in the test team with his new card art and started battles on both new arenas. The flat map selector persisted across navigation. The launcher background URL and shallow Nio card crop were refined after this check. Physical iPhone installation and full mobile action/VFX verification are still required.


## Touch and scale follow-up
- iOS standalone report: the native map dropdown did not open. Replaced it with large individual battlefield buttons with a selected state; selection retains the existing isolated save and reload mechanism. Browser smoke now taps actual buttons rather than programmatically setting a native select. Physical iPhone verification remains necessary.
- Nio alone gains an additional 15% body size over the previous arena test, retaining the fixed-canvas feet pivot. All other units retain the earlier 12% arena increase. No hitboxes, action range or character stats modified.

## Nio action art follow-up
- User approved idle appearance during device testing. The idle assets remain unchanged.
- Replaced the provisional arms-crossed card with a dynamic Nio splash illustration at the same QA WebP path (1024 × 1536); original previous art is retained in Git history.
- Candidate transparent eight-frame run (60ms/frame) and single punch (90ms/frame) GIFs recorded in `_not_for_runtime/nio-qa/candidates/`, separate from runtime assets. Run was generated from the actual approved pose guide, but opposite-leg alternation is unclear; not approved. Attack is visually promising but needs consistent runtime canvas registration, frame-by-frame playback QA, impact timing and approval. Neither replaces current combat fallback yet.

Live check: direct map buttons changed Moonveil to Ashline and the chosen map opened a battle with the enlarged Nio; selection persisted after reload. Dynamic card was visible in the QA team editor after its deployed update. Physical iPhone touch confirmation remains outstanding. Run v2 was archived separately as rejected for unresolved leg alternation; do not use either generated run as runtime.

## Combat animation wiring (third pass, QA candidate)
- New isolated run frames 01–08, derived from Master Run Reference V1 and Nio's approved idle identity. The new set visibly alternates the leading leg (wing-marked and P-marked shorts); uses 60ms per frame, consistent common resize and fixed 512 × 768 registration with a 700px baseline. Passing-to-flight transitions and drawing proportions remain candidate art pending playback approval; do not mark them approved.
- Basic Power Punch uses eight 90ms frames, with the approved idle as the opening and final frame; damage fires at frame 5 (360ms) through the existing configured melee controller. The existing stats and placeholder jutsu are unchanged.
- QA renderer selects the run while dragging and during configured melee approach/return, locks travel facing, and preloads both sequences. The animation assets are isolated to the Ironveil QA build. Other fighters are unchanged.
- Targeted validator checks all 16 RGBA canvases and the punch timeline. Extended Chromium/WebKit smoke asserts loaded frame dimensions, multiple run frames drawn on the gameplay canvas, punch impact frame drawn and damage completion; full deployment/browser verification is separate.

## Ninja sprint refinement (fourth pass, QA candidate)
- User reported exaggerated stride and unnatural opposing limbs. A compact arm-pumping pass was rejected as a power walk. User selected a generic forward-leaning, trailing-arms ninja sprint instead.
- Replaced exactly eight run images. Both arms trail behind a stable forward-leaning torso; opposite near/far leg phases are evident from the wing/P shorts markings (P occasionally occluded). Frame 1/5 and 2/6 demonstrate opposite contact and compression; 3/7 and 4/8 exchange the passing and push-off leg.
- Generated a single eight-frame motion candidate, then extracted isolated transparent RGBA PNGs. A single shared 1.4x resize and (-40,+102) canvas translation preserve authored pose registration. Visible bounds remain inside 512×768 and the foot baseline stays at 687–700 px; no individual frames are resized or re-centered. Retain locked 60ms timing and 480ms loop. The source was an indexed GIF, so the art has less tonal precision than the original full-color PNGs; actual game-scale review required.
- The run URL has a version query to refresh cached run art. Idle, Power Punch, card, body scale, map selection and gameplay stats are unchanged. Retain old run in Git history. New run remains a candidate pending Rich's device playback approval.


## Relative battlefield drag (fifth pass)
- User reported the trailing-arm ninja sprint is much better. Keep the current run candidate and move on to the shared control refinement.
- Only the two Ironveil landscape entries (normal and QA) accept a primary touch or left-click on any open portion of the battlefield canvas. The initial pointer-to-fighter world offset is preserved, so the fighter does not jump to the finger/cursor. Existing terrain limits, targeting, action and turn rules remain intact. HUD buttons are separate; portrait and earlier experimental entries are unchanged.
- A second pointer is ignored; native gesture cancellation, lost capture, tab backgrounding and window blur restore the original drag position without committing an action. An unmoved tap/click follows the established move-cancel path.
- Added dedicated browser regression for native desktop mouse and simulated touch pointer gestures in Chromium/WebKit, covering off-fighter pickup, relative displacement, cancellation, tap, right click, second finger, and normal attack damage. Physical iPhone touch verification remains required.
- Next roster work: Nio recoil/hit reaction, then original jutsu/action VFX; leave existing run/idle/basic art stable.
- Live Chromium desktop verification: an empty-space click left Nio in place; dragging from near the sky shifted him into enemy range, dealt damage and increased chakra from 2 to 3. Desktop battle canvas suppresses the native context menu to avoid interrupted left-click gestures after a right-click.

## Magnetic cancel and continuous multi-target Basic (sixth pass)
- User's iPhone recording confirms touch relative input is much better. Two remaining issues: precise cancellation and an unnecessary home return between Nio's Basic targets.
- Arena-only 40-world-pixel magnetic entry, 54-world-pixel exit hysteresis; origin ring is subtle during movement, pulses gold and shows CANCEL MOVE when latched. Initial movement is free, returning inside the capture radius snaps home. Dropping there cancels via the original engine settlement, preserving turn, chakra and position. All fighters share the rule.
- Ordinary moving Basic drivers now use per-action visual contact positions for consecutive targets, then return once to the logical committed positions. Includes configured and legacy melee plus Madara's staff wrapper. Preserve target membership/order, KO skips, ranged/projectile drivers, Senku's special range-dependent retreat, Jutsu and single-target return; no stats or range changes. Nio shows idle if magnetically docked or waiting at contact. Re-arm the existing watchdog per committed strike.
- Deterministic controller tests exercise two retained contact positions and unchanged single-target return. Browser smoke covers magnet enter/exit/label and a staged two-target Nio action by sampling its actual animated positions and damage between impacts. Physical phone and cross-roster visual approval remain necessary.
- QA correction: the focus-loss regression deliberately triggers the existing auto-pause overlay. Resume via its actual UI before testing a new gesture; otherwise the expected pause blocks subsequent input.
