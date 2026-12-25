# Known Issues — widescreen development checkpoint

## Open / release gates
- **Moonveil Shrine:** a 2231×705 naturally extended master is registered for QA, with original 1600×900 fallback retained. Device testing of coverage, scale, and camera shots remains open.
- **Viewport resize regression:** latest CI [51734190955](https://github.com/deezycobain/BlazingBattleGame/actions/runs/51734190955) completed full build and multiple Chromium/WebKit suites; final layered browser smoke failed waiting for 932×430 (layout remained 1366×631). Investigate without weakening the test; test real mobile orientation/standalone behavior too.
- **Intermittent recoil risk:** preceding run 51733603906 failed "target reacts to every pulse"; latest exact runtime run passed Nio four ticks/four recoils in both browsers. Retest, don't claim all intermittency resolved.
- **Full-game integration boundary:** arena QA has new fighters/targeting/rendering and test chakra. Ordinary full-game widescreen shell is retained but not yet unified with all arena behavior or canonical collectible roster. Do not redirect normal play into QA. Migrate with save compatibility and normal economy verified.
- Physical-device assessment remains necessary for map scale/parallax, animation and resource readability, especially stacked fighters. World-space foot gauges intentionally occlude behind nearer bodies, bottom dock remains available.
- Balance/test-only values (e.g. Johnny's inherited stats, 4/8 start) are provisional.

## Technical debt and governance
- Generated shell still has ordered postprocessors and compatibility seams; favor incremental canonical migration rather than rewrite.
- Keep previous vertical builds recoverable; do not delete data or modify production during checkpointing.
- Keep one active landscape line; older experiments retained as historical refs. Legacy divergent experimental is not an active base.
- No full CI green claim. Main promotion requires explicit approval.

Older known-issues history remains in Git.
