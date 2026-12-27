# Known Issues — widescreen development checkpoint

## Open / release gates
- **V0.10.3 performance gate:** previous headless V0.10.2 WebKit menu was 14 RAF FPS versus Chromium 59. Candidate eliminates blend/duplicate surfaces and bounds mobile animation count. Require fresh CI, verified preview and actual iPhone landscape playtest before promotion. Hosted V0.10.3 first arena launch encountered a transient Nio idle decode failure; the exact asset URL was reachable and reload successfully entered combat. Arena-only failure recovery now returns to the picker with a reload action; validate the injected failure/recovery test. Headless RAF is not phone GPU output; native arena player-turn pacing is not an attack/thermal stress test.
- **Moonveil Shrine:** a 2231×705 naturally extended master is registered for QA, with original 1600×900 fallback retained. Device testing of coverage, scale, and camera shots remains open.
- **Viewport resize intermittency:** prior CI 51734190955 failed waiting for 932×430 (layout remained 1366×631). Baseline CI [51741041401](https://github.com/deezycobain/BlazingBattleGame/actions/runs/51741041401) passed the complete landscape suite. Retain strict regression and verify real phone orientation/standalone behavior.
- **Intermittent recoil risk:** preceding run 51733603906 failed "target reacts to every pulse"; latest exact runtime run passed Nio four ticks/four recoils in both browsers. V0.10.3 run 51878856664 reproduced the WebKit per-pulse recoil assertion; Chromium passed. Strict assertion retained with beat timing diagnostics. Do not promote while unresolved.
- **Full-game integration boundary:** arena QA has new fighters/targeting/rendering and test chakra. Ordinary full-game widescreen shell is retained but not yet unified with all arena behavior or canonical collectible roster. Do not redirect normal play into QA. Migrate with save compatibility and normal economy verified.
- Physical-device assessment remains necessary for map scale/parallax, animation and resource readability, especially stacked fighters. World-space foot gauges intentionally occlude behind nearer bodies, bottom dock remains available.
- Balance/test-only values (e.g. Johnny's inherited stats, 4/8 start) are provisional.

- **UI migration:** native Home/Settings first slice only; collection/team/details/summon/Forge/mode menus retain baseline reflows until redesigned. See [V0.9 integration plan](V090_LANDSCAPE_INTEGRATION.md).

## Technical debt and governance
- Generated shell still has ordered postprocessors and compatibility seams; favor incremental canonical migration rather than rewrite.
- Keep previous vertical builds recoverable; do not delete data or modify production during checkpointing.
- Keep one active landscape line; older experiments retained as historical refs. Legacy divergent experimental is not an active base.
- The exact baseline CI is green; integration commits need their own full CI. Main promotion requires explicit approval.

Older known-issues history remains in Git.

