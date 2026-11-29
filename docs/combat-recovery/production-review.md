# Production review

The existing Animation Lab remains a review tool, not an alternate battle renderer. Keep its atlas validation and browser suite. No engine or skeletal system was added. Use `config/motion-production-templates.json` for new motion; the fighter visual contract remains the final world-scale authority.

Approved Itachi motion is the reference. Preserve his existing 12-frame idle/run/basic and other approved legacy counts. New work normally uses 6–8 distinct frames, with up to 12 for complex attacks. A run requires both support legs alternating; body bobbing alone does not satisfy the gate.

The inventory distinguishes manifested frames, unmanifested files and legacy sheets. A file count cannot certify silhouette quality, limb alternation, clean transparency, or production readiness. All unreviewed states remain explicitly unreviewed. Several legacy manifests still describe 420×420 sources, while the production contract is 512×768, y=700 baseline, 600px body. Preserve those legacy assets and normalize future production against the contract.

Itachi and Obito have approved direct run frames. Scorpion's approved direct run is retained; V2 idle/basic/run must not override it. Scorpion's normalization pipeline previously deferred run decoding until the first drag. The recovery pass preloads the approved direct sequence and bypasses that startup delay. Itachi's run already played during the reproduced Road drag; no replacement was needed.

Dedicated run/recoil/jutsu coverage remains incomplete across the roster. The six basic enemy sheets expose idle and attack only. Anubis has an existing battle-ready boss renderer, but no complete dedicated body-motion set in the manifest. Existing flags are preserved for compatibility; this audit does not certify them as complete production sets. Inspect every marked state in Animation Lab before approving new sprites.

## Representative visual inspection

Reviewed first/middle/last manifested poses in three contact sheets and all four poses of the six basic enemy idle/attack sheets. This is a representative silhouette/mapping check, not full frame-by-frame animation approval. Diagnostics are in `test-artifacts/animation-audit/` locally.

- **Itachi:** coherent costume/silhouette across sampled idle/run/basic poses; retain approved motion. Dedicated recoil is absent from the manifest. Tsukuyomi has six cast frames in a nested manifest.
- **Obito / Scorpion:** approved direct twelve-frame runs exist. Obito's sampled stride changes are subtle; do not substitute bobbing for leg alternation in future work. Scorpion retains the approved legacy costume and six-frame idle/basic.
- **Senku / Lebee:** readable legacy body sets, smaller raw source occupancy than later fighters; keep the final scale authority. Nested Jutsu clips exist. Senku's six-frame retreat is a specialized attack movement, not a complete general run. Some Lebee legacy Jutsu frames contain effect/explosion content; future production must split body and VFX.
- **Crimson:** only two idle frames and essentially static basic/Jutsu pose coverage; incomplete dedicated motion set.
- **Sub-Zero:** the two manifested legacy basic files hash identically. Final build overrides include supplied sheet/uploaded motion, so this raw manifest is not the final playback authority. Legacy attack samples also include baked hand VFX.
- **Tyler:** source-sheet slicing/cleanup drives runtime playback; an empty `frames` array does not mean no runtime idle/basic. No complete separate-frame motion set is certified.
- **Kakashi / Jiraiya / Sasuke / Pain / Rock Lee / Mashle / Zabuza / Gabimaru:** sampled legacy idle/basic silhouettes remain recognizable. Several sampled attacks bake slash/energy effects into body art. Most lack dedicated manifested run/recoil/Jutsu coverage; Mashle also has later uploaded/V2 overrides.
- **Wong Fei-Hung:** sampled legacy art shows overlapping/multiple figure content in some poses. Preserve approved assets, but require production review before extending this pack.
- **Killua:** sampled idle contains a pronounced lightning/lunge pose while sampled basic looks like a guard loop; verify the idle/basic mapping before new production. No automatic remapping was made.
- **Madara:** the manifested run samples are a limited guard/hover loop, not a certified alternating-leg run.
- **Egyptian Gaara / Solar Pharaoh Naruto:** sampled legacy sets have coherent designs but some attack/recoil body-VFX overlap. Dedicated Jutsu body coverage remains incomplete; preserve current Basic routing and neutral Jutsu placeholders.
- **Anubis:** detailed single idle; no complete dedicated run/basic/recoil/Jutsu body set in the manifest. Existing boss mechanics and battle-ready flag are preserved, without asserting complete sprite production.
- **Road Rookie / Rogue Kunoichi / Masked Scout / Blond Rookie / Mist Rogue:** four-pose sheets have readable attack anticipation/contact/recovery but very restrained idle changes. Run/recoil/Jutsu are absent.
- **Purple Scarf Kunoichi:** the installed idle sheet visibly shows the Rogue Kunoichi character/kick poses while its attack sheet shows the intended purple-scarf/white-top fighter. This is an unresolved source mapping/design mismatch; do not certify this sheet as production-complete.
- **Onre / Gotoku / Yurei:** older ghost definitions lack canonical animation manifests; audit records them separately from the six active Road sheet units. Their full motion quality remains unreviewed.
