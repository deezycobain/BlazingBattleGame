# Ascension V2.0 foundation

Baseline: d80b7ec3115e4f98115dfa248560b34e8b11f82a.

This stage adds `runtime/rendering/experiments/ascension-vfx.js`, an opt-in presentation-only bounded canvas emitter with quality caps (48/96/160), particle reuse, basic five-beat sampling, impact rings, and diagnostics. It has no authority to apply damage, spend chakra, change turns, or move actors. Original mode remains default.

IMPORTANT: This is a foundation module only. It is not yet connected to the battlefield draw lifecycle or the Design Lab, so it does not yet produce visible gameplay effects. The existing V1.1 postprocessor and camera are unchanged. No claims of successful build or browser testing are made.

Next integration requires verifying the existing draw order and rendering coordinate space. Do not call `render` in a different coordinate space from Nio's effect positions. Pause/resume and lifecycle hooks must be connected before enabling the module in gameplay. The current module's `begin` is for an isolated presentation context only until that integration is completed.

Deferred: premium QA interface, replay, preset persistence/import/export, all advanced emitters and asset interfaces, browser validation and deployment.
