import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const url = process.env.BB_WIDESCREEN_URL || 'http://127.0.0.1:4173/widescreen.html';
await fs.mkdir('test-artifacts', { recursive: true });

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  if (process.env.BB_SMOKE_BROWSER && process.env.BB_SMOKE_BROWSER !== name) continue;
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await context.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const home = page.locator('#bbHomeApproved');
    const tap = selector => page.locator(selector).tap({ timeout: 15000 });
    const capture = async label => {
      await page.locator('#bbNavTransition.is-running').waitFor({state:'hidden'});
      await page.screenshot({path: `test-artifacts/widescreen-${name}-${label}.png`});
    };
    const waitHome = async () => {
      await home.locator('[data-nav="battle"]').waitFor({ state: 'visible' });
      await page.locator('#bb-loading-screen').waitFor({ state: 'hidden', timeout: 45000 });
    };
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (process.env.BB_EXPECT_COMMIT) assert.equal(await page.evaluate(() => window.BB_BUILD_META.commit), process.env.BB_EXPECT_COMMIT);
    await waitHome();
    const setup = page.locator('#bbHomeProfileGate input');
    await setup.fill('Widescreen QA');
    await capture('setup');
    await tap('#bbHomeProfileGate button');
    await capture('home');
    await tap('#bbHomeApproved [data-util="settings"]');
    const fullscreen = await page.evaluate(() => document.fullscreenEnabled === true && !!document.documentElement.requestFullscreen);
    await tap('#bbWidescreenSettings [data-display-toggle]');
    await page.waitForFunction(() => document.fullscreenElement || document.documentElement.hasAttribute('data-bb-immersive'));
    if (!fullscreen) assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    await tap('#bbWidescreenSettings [data-display-toggle]');
    await tap('#bbWidescreenSettings .collectionBack');
    // Explicitly cover unsupported and rejected requests in engines that support fullscreen.
    for (const supported of [false, true]) {
      await page.evaluate(supported => {
        Object.defineProperty(document, 'fullscreenEnabled', {configurable: true, value: supported});
        document.documentElement.requestFullscreen = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'));
      }, supported);
      await tap('#bbHomeApproved [data-util="settings"]');
      await tap('#bbWidescreenSettings [data-display-toggle]');
      await page.waitForFunction(() => document.documentElement.hasAttribute('data-bb-immersive'));
      assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false);
      await tap('#bbWidescreenSettings [data-display-toggle]');
      await tap('#bbWidescreenSettings .collectionBack');
    }
    await page.evaluate(() => {
      delete document.fullscreenEnabled;
      delete document.documentElement.requestFullscreen;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => matchMedia('(orientation: portrait)').matches);
    await page.setViewportSize({ width: 667, height: 375 });
    await page.waitForFunction(() => parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height')) === 375);

    await tap('#bbHomeApproved [data-nav="summon"]').catch(async error => {
      console.error(await home.evaluate(el => ({width: innerWidth, height: innerHeight, vv: [visualViewport.width, visualViewport.height, visualViewport.scale, visualViewport.offsetLeft, visualViewport.offsetTop], home: el.getBoundingClientRect().toJSON(), button: el.querySelector('[data-nav="summon"]').getBoundingClientRect().toJSON(), dock: el.querySelector('.bb-home-v4-dock').getBoundingClientRect().toJSON()})));
      await capture('rotation-failure');
      throw error;
    });
    await page.locator('#summonScreen.active #singleSummonBtn').waitFor({ state: 'visible' });
    await capture('summon');
    const embers = await page.evaluate(() => window.BlazingEconomy.emberBalance());
    await tap('#singleSummonBtn');
    await page.locator('#summonPullScreen.active #bbSkipReveal').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('#pullScene.phase-reveal, #pullScene[data-bb-reveal-stage="done"]'), null, {timeout:15000});
    await capture('reveal');
    await tap('#bbSkipReveal');
    await page.locator('#pullResultsPanel.active .pullCard').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => window.BlazingEconomy.emberBalance()), embers - 1);
    await tap('#returnToSummonsBtn');
    // Give this isolated browser context exactly enough currency for the paid ten-pull.
    await page.evaluate(() => window.BlazingEconomy.save({ ...window.BlazingEconomy.load(), embers: 10 }));
    await tap('#multiSummonBtn');
    await tap('#bbSkipReveal');
    await page.waitForFunction(() => document.querySelectorAll('#pullResultsPanel.active .pullCard').length === 10);
    assert.deepEqual(await page.locator('#pullResultsGrid').evaluate(grid => {
      const rows = new Map();
      for (const card of grid.children) rows.set(card.offsetTop, (rows.get(card.offsetTop) || 0) + 1);
      return [...rows.values()];
    }), [5, 5]);
    assert.equal(await page.evaluate(() => window.BlazingEconomy.emberBalance()), 0);
    await page.locator('#pullResultsGrid .pullCard').last().evaluate(card => Promise.all(card.getAnimations().map(animation => animation.finished)));
    await capture('ten-pull');
    const owned = await page.evaluate(() => window.BlazingCollection.load().owned);
    assert.ok(owned.length > 3);
    await tap('#returnToSummonsBtn');
    await tap('#summonBackBtn');
    await waitHome();

    await tap('#bbHomeApproved [data-nav="units"]');
    await page.locator('#bbInventory .bb-inventory-grid').waitFor({state:'visible'});
    await capture('collection');
    await page.locator('#bbInventory .bb-fighter-item').first().tap();
    await page.locator('#bbUnitDetails .bbud-shell').waitFor({state:'visible'});
    await capture('details');
    await tap('#bbUnitDetails [data-action="back"]');
    await page.getByRole('button', { name: 'EDIT TEAM', exact: true }).tap();
    await page.locator('#teamScreen .teamBody').waitFor({ state: 'visible' });
    await tap('[data-team-slot="0"]');
    await tap('[data-team-fighter="Sub-Zero"]');
    await tap('#saveTeamBtn');
    const team = await page.evaluate(() => eval('getActiveTeam()'));
    assert.equal(team[0], 'Sub-Zero');
    await page.locator('#teamScreen .teamBody').evaluate(el => el.closest('.screen').scrollTop = 0);
    await capture('team');
    await tap('#teamHomeBtn');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitHome();
    assert.deepEqual(await page.evaluate(() => eval('getActiveTeam()')), team);
    assert.deepEqual(await page.evaluate(() => window.BlazingCollection.load().owned), owned);
    assert.match(await home.locator('.bb-home-v5-profile-copy').innerText(), /Widescreen QA/i);
    assert.equal(await page.evaluate(() => window.BlazingEconomy.emberBalance()), 0);
    await page.setViewportSize({ width: 932, height: 430 });

    await tap('#bbHomeApproved [data-nav="battle"]');
    await capture('battle-select');
    await tap('#bbHomeApproved [data-mode="road"]');
    await page.waitForFunction(() => eval('S.bbRunMode==="road"') && !window.BlazingRoadCamera?.isCombatLocked?.() && eval('S.phase==="player"'), null, {timeout: 45000}).catch(async error => {
      console.error(await page.evaluate(() => ({mode: eval('S.bbRunMode'), phase: eval('S.phase'), camera: window.BlazingRoadCamera?.snapshot?.(), view: document.querySelector('#battleScreen')?.className, rect: document.querySelector('#game')?.getBoundingClientRect().toJSON(), height: document.documentElement.style.getPropertyValue('--bb-wide-height')})));
      throw error;
    });
    await capture('road');
    await tap('#bbBattlePauseButton');
    await tap('[data-pause-action="resume"]');
    const moved = await page.evaluate(() => {
      const state = eval('S');
      const pair = state.ready.ref;
      const canvas = document.getElementById('game');
      const rect = canvas.getBoundingClientRect();
      const startX = pair.x;
      const send = (type, x) => canvas.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 3, pointerType: 'touch', isPrimary: true,
        clientX: rect.x + x * rect.width / 480, clientY: rect.y + pair.y * rect.height / 720
      }));
      send('pointerdown', startX);
      send('pointermove', startX + (startX < 240 ? 35 : -35));
      const moved = state.drag && Math.abs(pair.x - startX) > 4;
      send('pointercancel', pair.x);
      return moved;
    });
    assert.ok(moved, 'touch coordinates move the ready fighter');
    const coins = await page.evaluate(() => window.BlazingEconomy.balance());
    // Finish the encounter with a deterministic fixture and exercise the actual reward path.
    await page.evaluate(() => {
      eval('S').enemies.forEach(enemy => { enemy.hp = 0; });
      eval('checkVictoryKillshot()');
    });
    await page.locator('#bbMatchResults[data-result="victory"].active').waitFor({ state: 'visible' });
    assert.ok(await page.evaluate(() => window.BlazingEconomy.balance()) > coins);
    await capture('victory');
    await page.getByRole('button', { name: 'MAIN MENU', exact: true }).tap();
    await waitHome();
    await tap('#bbHomeApproved [data-nav="forge"]');
    await page.locator('#resonanceScreen.active .forgeBody').waitFor({state:'visible'});
    await capture('forge');
    await tap('#forgeBack');
    await waitHome();
    await tap('#bbHomeApproved [data-nav="battle"]');
    await tap('#bbHomeApproved [data-mode="castle"]');
    await page.waitForFunction(() => eval('S.bbRunMode==="castle"') && document.querySelector('#battleScreen.visible'));
    await capture('castle');
    await tap('#bbBattlePauseButton');
    await tap('[data-pause-action="exit"]');
    await waitHome();
    assert.deepEqual(errors, []);
    console.log(`${name} widescreen journey PASS, fullscreen support=${fullscreen}`);
  } finally {
    await browser.close();
  }
}
