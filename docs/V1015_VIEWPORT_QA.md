# V0.10.15 viewport QA.1 (isolated experiment)
Base: 278a12c58e22ba78198294342633e1b8cb6e75e3 (V0.10.14). No approved artwork or camera scaling change.

## Scope
- display.js is the sole measured viewport owner. The launcher no longer writes viewport dimensions; both arena CSS rules consume the same value. CSS uses 100dvh only as fallback before JS. Legacy aliases are emitted by the same owner.
- Browser and standalone initially use the unzoomed visual viewport (fallback innerWidth/innerHeight); resize/orientation/pageshow/visibility events remeasure. Standalone 100vh is a QA-only comparison toggle, never a default fix. Status-bar meta remains unchanged pending phone evidence.
- QA-only build badge and opt-in metrics panel (click, or ?viewportDebug=1); screen, CSS viewport units, safe bottom, viewport, launcher, field, canvas, HUD and current map. No frame-loop polling. Readout refreshes at 500ms only while open.
- Floating arena rectangular bounds reserve a conservative full-width lower strip of 69 CSS px plus safe bottom for portraits, projected into world coordinates. Spawn uses the same floor; no artwork, fighter scaling or camera fit changes. Very short screens retain a minimal 52-world-unit formation depth, so overlap may remain there. Existing in-flight positions are not teleported on resize; verify real device and evaluate a local HUD exclusion if the full-width band cuts too much tactical space.
- Keep approved 3840×1656 map art standard.

## Phone test
1. Verify the branch is deployed and on-screen badge reads V0.10.15-viewport-qa.1. Do not mistake branch creation for deployment.
2. Use a fresh QA shortcut; removing an existing home-screen app may lose that app's isolated local saves. If needed preserve them, or simply install the new branch separately.
3. In Safari and separately from Home Screen: open viewport panel, start same map, capture screenshot and metrics including bottom gap. Rotate portrait/landscape, return from background, repeat.
4. In standalone only, if gap still exists, open panel and tap Test 100vh. Capture another screenshot. Revert with Use visible viewport. If still short, isolate a separate build using a non-black-translucent status bar and reinstall; do not conflate changes.
5. Inspect Ashline, Ironveil, Ashen, wide red-tree map. All controls reachable, no distortion, no unexpected letterboxing; test initial allied and enemy spawn and movements toward portraits, near floor boundaries and reinforcements. Check aim and drag alignment. Close panel for performance measurements.

## Local QA
Node syntax checks passed on changed JS and scripts. Existing arena encounter and movement/tactics tests passed. New HUD-floor test passed (4 viewport/inset profiles; 200 seeded formations; legacy unaffected). New Chromium diagnostic harness was authored but not run successfully locally: Chromium and Playwright binaries are absent in this environment. Full game build and physical iPhone WebKit/standalone behavior are unverified. Do not deploy as production or merge until tested.
