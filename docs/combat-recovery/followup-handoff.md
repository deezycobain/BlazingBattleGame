# Hosted preview, weighted encounters and sprite-production continuation

Continues `4776469f30585c023cd2a105a210fab39635fab2` on the same isolated branch. No merge into main or dev.

- Existing Cloudflare Workers Builds Git integration publishes branch previews. The successful prior check exposed both a version URL and the branch preview alias; local Wrangler login was not needed and no production `wrangler deploy` was run. The final build/check output supplies the exact new version URL and deployed commit.
- Normal Road selection is now configurable 65% regular / 25% mixed / 10% solo boss, deterministic from the attempt seed. All three are eligible early, with boss/add stat scaling and count caps to avoid an early difficulty spike. Existing attempts retain their saved configuration. Castle and scripted encounters stay authored. Road bosses use the existing boss-health HUD without changing Castle mode/objectives.
- Validation covers 1,200 map/composition cases plus 10,000 normal weighted attempts (6,500 regular / 2,520 mixed / 980 solo), deterministic selection, early-stage caps, threat budgets, terrain, stat ceilings and saved configuration retention. Normal Road-entry browser tests verify all three outcomes in Chromium and WebKit without injecting enemies or forcing composition.
- Road Rookie workspace: `/animation-lab/index.html?workspace=road-rookie`. Lossless existing-design master with provenance, readonly numbered Itachi references, normalized-phase side-by-side comparison, adjustable playback/loop/scrub, alpha/onion/baseline/body guides, append/reject/replace/approve controls and ZIP export. Replacement resets approval; run approval requires an explicit opposite-leg review. Candidate exports retain `battle_ready:false` and never alter gameplay. No replacement artwork or new animation engine.
- Production browser tests pass in Chromium and WebKit, including canonical rejection, replacement, all-slot approval, explicit run review and validation of the exported ZIP's PNGs and review manifest.
- All six original failures were tested against a clean build of original dev. See `regression-comparison.md`. Incorrect fixtures were corrected while preserving substantive assertions. The pre-existing Chromium HUD boundary defect remains open.

Approved sprites were not modified. The new master is an extraction into the review workspace only. Preparation script: `scripts/prepare-road-rookie-workspace.py`; source hashes and numbered references: `animation-lab/workspaces/road-rookie/manifest.json`. The existing motion-production templates remain the authority for new work.

Protected branch heads recorded before publication:

- dev: `00fd0158b89ca4aef039ffb50329dad2a2294428`
- main: `8f81696ab445ffc1d2715f8002c2609814762f82`
- playtest/friend-full-game: `f2a2344a2aea50b661f13e9328bd13a13acaad54`

Hosted verification command:

`BB_SMOKE_URL=<actual version preview URL from Cloudflare check> BB_EXPECT_COMMIT=<exact commit> node scripts/verify-hosted-preview.mjs`

This checks the normal game, six-fighter isolated QA and Road Rookie Lab on Chromium/WebKit iPhone-size contexts, including exact root build metadata. Actual deployment URLs and final SHA are reported in the delivery message rather than guessed in source documentation.
