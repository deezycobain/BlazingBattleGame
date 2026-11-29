# Approved battlefield size adjustment

The user approved Maou's live artwork and requested Maou +8% / Sub-Zero −10%. `approved_body_scale` in the existing fighter visual standard now owns these presentation factors. Legacy compensation, global size classes, and all other fighters stay unchanged.

The final visual-standard build pass applies the factors after the existing animation selection and placement, uniformly to idle, movement, Basic, cast, recoil and pickup-ghost body rendering. Scaling pivots around the existing feet baseline (canonical y=700 for Maou; the existing measured foot pivot for legacy Sub-Zero). Attack sockets, projectiles, hitboxes, movement, timing, stats and original asset files are untouched.

Validation: full `npm run build` and existing validation chain pass. `scripts/maou-scale-browser-smoke.mjs` checks frame-placement factors and invariant feet pivots, including an unchanged Senku control. Its Road comparison places Maou and Sub-Zero at exactly y=560 so perspective is identical. Screenshots and measurements are saved in `test-artifacts/maou-subzero-equal-depth.png` and `test-artifacts/maou-body-scale.json`.
