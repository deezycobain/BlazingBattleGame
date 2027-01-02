# Asset pipeline

## Where assets belong

| Class | Authoritative location and ownership | Delivery |
| --- | --- | --- |
| Home shell and controls | `runtime/ui/home/`, `assets/ui/home/`, shared atmosphere, branding, fonts and navigation styles | Requested by Home HTML, styles and HUD. |
| Character and enemy combat | Named entries in `runtime/registry/asset-manifest.json`, unit data, `animation_standard` frame lists and the V2 atlas registry | The Arena entry, frame runtime and configured attack presentation resolve the selected fighter and encounter. Some legacy adapters still preload at script evaluation. |
| Arena maps | `assets/maps/`, Ironveil manifests, `runtime/rendering/experiments/ironveil-layered.js` and the Arena launcher | The selected battlefield resolves base, optional overlays, masks and geometry from its manifest. Map comparison and QA retain all approved alternatives. |
| Summoning and collection | `assets/summons/`, named card paths in the character and progression manifests, `runtime/ui/progression/` | The Summons lobby warms the shared reveal. Treasury in animation QA and the Legendary banner warm their own layers on selection. A direct pull initializes its reveal as needed. Hidden banner images use browser lazy loading. |
| Development and QA | `animation-lab/`, explicit QA entries, approved experimental maps and importer inputs under `_not_for_runtime/` | Generated QA routes and the fixtures they require remain available. Pipeline validators read importer inputs from the checkout. |
| Production originals and historical reference | Trees listed in `scripts/deployment-asset-policy.mjs` plus the existing ZIP-name exclusions in the deployment copier | Source-controlled. The final artifact verifier rejects these directories if copied to `dist/`. |

`runtime/registry/asset-manifest.json`, unit configurations and authored animation manifests supply canonical paths. Use these paths when a card and an artwork share bytes. A path appearing in a provenance field, an old changelog, or a QA snapshot needs its consumer identified before it changes. Layout QA, generated pages, unpacked entrypoints and local saves can expose routes absent from the Home screen.

## Build and runtime dependencies

1. `scripts/build-cloudflare.mjs` copies the runtime tree and externalizes inline battle images into content-addressed `dist/_embedded/` files. The declared source-only directories are excluded here. `scripts/verify-final-artifact.mjs` validates the generated route inventory and runtime references against the same exclusion policy. `scripts/test-final-artifact.mjs` exercises rejection of a source-only directory.
2. `scripts/postprocess-build.mjs` and the character and animation postprocessors resolve data/manifests and write generated route code. Arena and fighter QA import steps use explicit file paths and ledgers. Keep the vetted Nio and Johnny inputs in `_not_for_runtime/`, even when the final path is generated inside `dist/assets/characters/`.
3. The Legacy Shinobi adapter consumes normalized `animation_standard.animations.*.frames`. The manifest `source_sheets` and unpacked event art record production provenance. The generated animation pipeline uses the normalized runtime frames. Itachi's retired sources serve the source validator and historical review. The active Itachi card and full-art consumers use `assets/characters/itachi/art/itachi_full_art.png`.
4. Arena selects the team, encounter and map through its launcher and registered map modules. The Arena fire-entry and Common Fire registrations expose Ashbound and Cinder art to production and QA encounters. FrameRuntime and combat presentation resolve idle, movement and configured action frame sets. Active chakra and targeting presentation remain available through the battle HUD and targeting lab.
5. `runtime/ui/progression/summon-cinematic.js` owns reveal warming and the existing decode/paint handoff. Shared portal/card, Treasury, and Legendary Itachi are distinct asset families. Canonical URL sources are reused across pulls and artwork views. Progression builds the collection from roster/progression data; browser lazy images gate offscreen card art.

The Phase 5 inventory includes paths emitted under `dist/`, observed network initiators, source mentions, and exact duplicate dispositions. Use those together when deciding whether to move a path. The generated route fixture, QA access and source validator are all consumers worth preserving.

## Asset change checks

- Check current and historical manifests, generated routes, computed frame names, CSS URLs, and QA/animation-lab modes before changing a path.
- For exact duplicates, compare file size and cryptographic digest, point consumers at the canonical bytes, verify final references, and preserve the prior commit or original source copy.
- Compare landscape Chromium and WebKit for load order, transparency, frame offsets, effects and route handoffs. Exercise Home, a seeded Arena turn, standard and special summon reveals, collection and QA controls.
- Evaluate any recode by decoded pixel equality, alpha bounds, color metadata, size and decode costs. Atlas sampling does not justify converting a full animation set. Do not add a runtime rewrite to route around an asset path conflict.

The build dependency register remains [BUILD_POSTPROCESSOR_MAP.md](BUILD_POSTPROCESSOR_MAP.md). The first post-cleanup gameplay milestone remains combat readability and QA usability refinement.

## Phase 6 loading contract

- The unified Home can initialize without drawing the battle canvas, loading the selected battlefield, or creating registered combat images. The picker warms the active team once it becomes visible. A direct combat entry uses the same readiness gate even when the picker is skipped.
- `runtime/animation/frame-runtime.js` owns deferred frame arrays and encounter registration. Readiness in `runtime/combat/combat-presentation-controller.js` joins selected idle and Basic frames with registered movement, recoil, casts and VFX. The first frame access starts the sequence. Already instantiated images are reused within the document.
- `runtime/rendering/experiments/ironveil-layered.js` creates one artwork promise for the selected map. The landscape touch and desktop browser entry logic can use it without changing Home's readiness definition. The generated Arena encounter still prepares all distinct enemy families in its seeded plan, including later waves, so reinforcement transitions require no asset download.
- The optional owner-preview configuration negotiates Brotli for the original archive fonts. Content-addressed embedded files can be reused as immutable resources. Other files revalidate with representation-specific ETags. Generated game configuration and production cache settings retain their separate ownership.
