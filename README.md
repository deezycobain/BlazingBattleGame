# Blazing Battle — widescreen combat development checkpoint

**v0.8.0 · December 24, 2026 · playable QA / full-game shell milestone**

An anime-inspired tactical RPG with an original creative direction: widescreen cinematic battlefields, frame-by-frame fighters, turn-based movement and attacks, chakra, linked combat, summoning, progression and long-term Project Frontier exploration.

## Start here
- [Project master state](docs/PROJECT_MASTER_STATE.md) — current authority, roster, scope and priorities.
- [Widescreen checkpoint](docs/CHECKPOINT_WIDESCREEN_V080.md) — exact code snapshot, archives, completed work and outstanding validation.
- [Next handoff](docs/NEXT_HANDOFF.md) and [known issues](docs/KNOWN_ISSUES.md).
- [Working rules](docs/WORKING_RULES.md), [asset contract](docs/ASSET_CONTRACT.md), [animation pipeline](docs/ANIMATION_PIPELINE.md).
- [Nio arena QA](docs/NIO_ARENA_QA.md), [Johnny Fore QA](docs/JOHNNY_FORE_QA.md).

## Play and build

| Route | Purpose |
|---|---|
| [Arena QA](https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa) | Current combat playtest, new fighters, eight selectable arenas, isolated QA save/privileges |
| [Full game widescreen](https://experiment-johnny-fore-qa-blazing-battle-game.blazingbattle.workers.dev/widescreen.html) | Ordinary widescreen Home and game routes; not yet unified with all arena QA changes |
| `/ironveil-layered.html` | Non-QA arena preview |
| `/landscape.html` | Earlier landscape test, retained for regression/history |
| `/` | Retained portrait-compatible base build; not our future visual direction |

```sh
npm ci
npm run build:landscape
npm run serve:dist
```

Open localhost:4173/widescreen.html or localhost:4173/ironveil-qa.html. Build generates `dist/`; do not edit generated output by hand. Keep ordinary and QA saves distinct, and do not expose QA ownership, summon privileges or 4/8 starting chakra in ordinary gameplay without explicit design approval.

## Branch authority
- `main`: stable production, unchanged. Never promote without approval.
- `dev`: existing ordinary development baseline, unchanged until the landscape integration passes release gates.
- `experiment/johnny-fore-qa`: current working landscape/arena development line and live QA URL.
- `checkpoint/widescreen-v080-2026-12-24`: frozen full-source checkpoint. Use it for rollback and reference, not edits.
- Earlier portrait production/development builds are preserved in `checkpoint/vertical-production-2026-12-24` and `checkpoint/vertical-development-2026-12-24`. No history or assets have been deleted.

The checkpoint is a reproducible source snapshot, not a claim that all QA features are available in normal play. The complete landscape build passed; latest full browser gate stopped at a viewport resize timeout. See the checkpoint and known issues before promotion.



## V0.9 landscape integration (in progress)

[Landscape integration audit and staged roadmap](docs/V090_LANDSCAPE_INTEGRATION.md). Work on `experiment/v090-landscape-integration`; the V0.8 frozen checkpoint and Johnny QA branch are preserved. Normal widescreen remains `/widescreen.html`; experimental arena remains separate.


**V0.9 QA:** [Full-game QA menu](https://experiment-v090-landscape-integration-blazing-battle-game.blazingbattle.workers.dev/widescreen-qa.html) → Battle → Select Map opens the [Arena QA](https://experiment-v090-landscape-integration-blazing-battle-game.blazingbattle.workers.dev/ironveil-qa.html). Old portrait maps are excluded from this landscape picker; campaign-dependent files are retained until migration. See the V0.9 integration notes for the archive policy.
