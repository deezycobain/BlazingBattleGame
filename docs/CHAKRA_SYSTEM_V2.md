# Chakra System V2

Based on `codex/sadao-maou-common` at `724cbb1` (approved Maou and Sub-Zero sizes). Maou assets, combat recovery, fighter scale contract and Encounter Director remain unchanged.

## Resource lifecycle

Canonical `assets/characters/<id>/data/unit.json` owns start, capacity and Jutsu cost. Runtime units own independent balances and a serializable passive ledger. Normal completed personal turns grant one, including committed moves that miss. A Jutsu commits its canonical cost before presentation, including a committed miss; that personal turn also earns the completion point. Helpers, swaps, previews and canceled drags earn nothing. Combo positioning no longer adds unapproved chakra. Turn and cast operations are idempotent within a battle session. A new session cannot collide with a saved token.

Road saves all fighters at action commitment and completion, with passive markers. Victory records the final completion gain before stage advance. Existing checkpoint schema/key and encounter history remain compatible. Loading a pre-V2 checkpoint restores its saved chakra rather than re-awarding start bonuses. This is a local-save game; editing browser storage is outside the integrity boundary.

## Passive configuration

`BlazingChakra.configure({units,synergies})` accepts canonical unit IDs. Production configuration is deliberately empty. Example for approval/testing only:

```js
BlazingChakra.configure({
 units:{subzero:[{effect:'starting_chakra',amount:1,label:'Prepared'}]},
 synergies:[{id:'prepared-pair',name:'Prepared Pair',unit_ids:['subzero','senku'],
   effects:[{effect:'starting_chakra',amount:1}]}]
});
```

Starting effects are applied once to each fighter during battle construction, pair effects after both fighters exist, before Road checkpoint restoration. Markers and resolved effects travel in the checkpoint. Configure before creating a battle. Configuration is deployment data, not a player-facing balance editor. Team editor and unit details expose active configured labels.

Capability names: `starting_chakra`, `chakra_generation`, `chakra_capacity`, `jutsu_cost_reduction`, `partner_transfer`, `conditional_gain`. Generation, capacity and cost modifiers have extension points in the resource core. Partner transfer moves up to the configured amount from actor to living partner on completion, limited by available chakra and recipient capacity. Conditional gains accept `when: first_completed_turn`, `below_half_hp`, or `partner_defeated`; each effect ID (or stable configuration index) fires once per battle/run ledger. No event amounts are assigned to the roster. Only starting chakra is enabled in test fixtures; none is assigned to the shipped roster.

## Movement asset audit / intake

Sub-Zero: canonical runtime map retains `animateLunge` basic and `animateFreezeBlast` Jutsu. Existing idle/basic assets and the approved 0.90 relative body-size adjustment remain authoritative. No approved general-run sequence exists.

Senku: `senku.animation.retreat_run` is specialized close-range basic bomb retreat, not general movement. Existing near/far/melee routing, bomb release, recoil, and Ally Heal remain untouched. No approved eight-frame general-run sequence exists.

Both runtime maps now describe a separate pending `movement_intake.general_run`. Deliver eight transparent PNGs named `frame_01.png` through `frame_08.png` under `sprites/runtime/movement/general_run/`. Follow `FIGHTER_VISUAL_STANDARD.md`: shared frame canvas, fixed feet pivot, stable body size and one sequence scale. Do not normalize each frame independently. Audit contact, silhouette, frame order, pivot and all eight frames before setting `approved:true` in `runtime/animation/general-movement.js`. Final routing checks the approved sequence before legacy idle routing during personal drag, and returns no frames until all eight decode. No placeholders or bobbing runs were generated. Senku retreat remains a distinct path.

## Validation

`npm run build` runs the repository validators, then Chakra V2 before the mandatory final fighter visual-contract pass. `npm run test:chakra` checks resource invariants and save/advance restoration. `npm run smoke:chakra` exercises actual mobile portrait taps and pointer drags in Chromium and WebKit after normal Road entry, then uses stable authored combat fixtures for deterministic balances. Fixtures and perk assignments are test-process-only.
