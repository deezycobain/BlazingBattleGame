# Road Rookie frame-production workspace

Open `/animation-lab/index.html?workspace=road-rookie` on the isolated preview.

`master.png` is a lossless extraction of the first installed Road Rookie idle pose, preserving the existing approved gameplay design. It is **not** newly generated artwork or approval of a complete production animation. `manifest.json` records the source rectangle, SHA-256 hashes, and numbered approved Itachi reference paths. The original gameplay files are unchanged. The references already exist as individual extracted runtime poses; links reuse those files rather than duplicating approved sequences.

1. Select a motion. Itachi's approved idle/run/basic references retain all 12 frames, and Tsukuyomi retains six. No approved recoil reference exists; the tool says so rather than fabricating one.
2. Inspect the readonly character master and numbered reference downloads. Play/pause, scrub and adjust frame duration. The reference loop can play before a draft is imported.
3. Import individual generated transparent PNGs using the existing draft input or append them one at a time. Most new motions target 6–8 frames; use 12 only when warranted. Never replace an approved legacy sequence solely to match these counts.
4. Compare draft and reference side by side. For unequal counts, the production view aligns their normalized phase. Toggle alpha bounds, onion skin, the y=700 feet baseline, center line and 600px body-height guide.
5. Select any numbered pose; reject it or replace that exact slot. Replacement always resets its approval to pending. Motion changes reset all approvals and the run-leg review. Draft exports include pending/rejected decisions for iteration.
6. Approval requires 512×768 transparent frames, safe alpha bounds, feet at y=700±8 and body height 600±30. The human reviewer must also inspect identity, anatomy, costume, seamless loops, attack timing and separate body/VFX. For run, explicitly verify genuine alternating support legs; do not approve a one-leg/bobbing substitute.
7. Export a ZIP containing individually numbered PNGs and `review.json`. An approved candidate requires every target slot approved plus the explicit run-leg review. `battle_ready` remains false: the ZIP is a review artifact, never an automatic runtime integration or gameplay approval.

Drafts stay in browser memory and are never uploaded. Export before reloading. Integrate only after a separate source/manifest review, `qa-sprite-frames.py`, Animation Lab review and final built-game testing. This workspace adds no renderer or skeletal engine.

To reproduce the master/provenance extraction: `python scripts/prepare-road-rookie-workspace.py`. This reads the installed source and does not write to `assets/`.
