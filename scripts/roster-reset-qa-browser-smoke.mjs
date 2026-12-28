import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const base = new URL(process.env.BB_SMOKE_URL || 'http://127.0.0.1:4173/');
base.searchParams.set('bbAnimationTest', '1');
const engines = { chromium, webkit };
for (const name of process.env.BB_SMOKE_BROWSER ? [process.env.BB_SMOKE_BROWSER] : Object.keys(engines)) {
  const browser = await engines[name].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await context.addInitScript(() => {
      localStorage.setItem('blazing.qa.v1:bb_player_profile_v1', JSON.stringify({ username: 'Roster QA' }));
      localStorage.setItem('blazingBattle.animationTestTeam.v1', JSON.stringify(['Lebee', null, 'Scorpion', null, 'Sub-Zero', null]));
      localStorage.setItem('blazing.qa.v1:blazing.unitProgression.v1', JSON.stringify({ units: { Lebee: { level: 6 } } }));
    });
    const page = await context.newPage();
    const errors = [];
    const recoveries = [];
    page.on('console', message => {
      if (message.text().includes('Blazing Battle recovered action:')) recoveries.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base.href, { waitUntil: 'domcontentloaded' });
    await page.locator('#bb-loading-screen').waitFor({ state: 'hidden', timeout: 45000 });
    const gate = page.locator('#bbHomeProfileGate input');
    if (await gate.isVisible()) {
      await gate.fill('Roster QA');
      await page.locator('#bbHomeProfileGate button').tap();
    }

    await page.locator('#teamScreen .teamBody').waitFor({ timeout: 45000 });
    assert.deepEqual(await page.evaluate(() => getActiveTeam()), ['Labee', null, 'Scorpion', null, 'Sub-Zero', null]);
    assert.equal(await page.evaluate(() => window.BlazingUnitProgression.unit('Labee').level), 6);
    await page.evaluate(() => { window.BlazingBattleEntry.startArena(); });
    await page.waitForFunction(() => eval('S?.phase==="player"'), null, { timeout: 45000 });

    const selected = await page.evaluate(() => {
      const state = eval('S');
      eval('invalidateActions()');
      const pair = state.pairs[0];
      const unit = pair.units[0];
      const enemy = state.enemies[0];
      Object.assign(enemy, { x: pair.x + 12, y: pair.y, hp: 100000, maxHp: 100000, gauge: 0 });
      for (const other of state.enemies.slice(1)) Object.assign(other, { hp: 0, gauge: 0 });
      unit.chakra = unit.maxChakra;
      Object.assign(state, { phase: 'player', ready: { kind: 'pair', ref: pair }, anim: null, action: 'jutsu' });
      window.bbMeteorProbe = { state, enemy, unit };
      eval('resolvePlayer()');
      return state.log;
    });
    assert.match(selected, /Labee activated Meteor Jutsu/);
    await page.waitForFunction(() => {
      const { state, enemy } = window.bbMeteorProbe;
      return enemy.hp < 100000 && state.phase !== 'resolve' && !state.anim;
    }, null, { timeout: 7000 });
    assert.equal(await page.evaluate(() => window.bbMeteorProbe.state.bbChakraTurn), null);
    assert.ok(await page.evaluate(() => window.bbMeteorProbe.unit.chakra < window.bbMeteorProbe.unit.maxChakra));
    assert.deepEqual(recoveries, []);
    assert.deepEqual(errors, []);
    console.log(name + ': archived fighters selectable in isolated QA; Labee save alias and Meteor impact, turn completion and Chakra verified');
  } finally {
    await browser.close();
  }
}
