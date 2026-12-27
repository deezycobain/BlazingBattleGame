# Blazing Battle

Blazing Battle is a landscape-first tactical RPG with turn-based movement, linked attacks, chakra, Jutsu, summoning, character collection and team progression.

See the [project master state](docs/PROJECT_MASTER_STATE.md) for current release status, roster, battlefield inventory, QA policy and recovery checkpoints.

## Build and playtest

```sh
npm ci
npm run build
npm run serve:dist
```

Open http://localhost:4173/ for the unified game. The same URL is the installed app's start page. Existing `/widescreen.html` installs use the unified game and keep their same-origin account. Open `/ironveil-qa.html` for the dedicated arena reference and `/legacy-portrait.html` for the historical portrait regression entry.

Run `npm run smoke:unified` against the running server to verify the release flow in Chromium and WebKit. The [known issues](docs/KNOWN_ISSUES.md), [working rules](docs/WORKING_RULES.md) and [asset contract](docs/ASSET_CONTRACT.md) cover development and verification. Use `dev` for ongoing work and the frozen checkpoints for recovery.
