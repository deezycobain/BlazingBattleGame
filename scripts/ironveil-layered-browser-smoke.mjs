import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const base = (process.env.BB_SMOKE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '');
const preview = base + '/widescreen.html';
const arena = base + '/ironveil-layered.html';
const viewport = { width: 932, height: 430 };
await fs.mkdir('test-artifacts', { recursive: true });

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  if (process.env.BB_SMOKE_BROWSER && process.env.BB_SMOKE_BROWSER !== name) continue;
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && message.text().includes('Blazing Battle render error')) errors.push(message.text());
    });
    const tap = selector => page.locator(selector).tap({ timeout: 15000 });
    const home = () => page.locator('#bbHomeApproved [data-nav="battle"]').waitFor({ state: 'visible' });
    const normalSave = () => page.evaluate(() => ({
      owned: window.BlazingCollection.load().owned,
      economy: window.BlazingEconomy.load(),
      team: eval('getActiveTeam()'),
    }));
    await page.goto(preview, { waitUntil: 'domcontentloaded' });
    await home();
    await page.locator('#bbHomeProfileGate input').fill('Ironveil normal');
    await tap('#bbHomeProfileGate button');
    const before = await normalSave();
    assert.equal(before.economy.embers, 3);
    await tap('#bbHomeApproved [data-util="settings"]');
    await page.getByRole('link', { name: 'Enter QA mode' }).tap();
    await page.waitForURL(/\/widescreen(?:\.html)?\?qa=1$/);
    await home();
    await page.locator('#bbHomeProfileGate input').fill('Ironveil QA');
    await tap('#bbHomeProfileGate button');
    const roster = await page.evaluate(() => {
      const collection = window.BlazingCollection;
      const registered = Object.values(window.BLAZING_UNIT_DATA).filter(unit => unit.role === 'playable');
      window.BlazingEconomy.save({ ...window.BlazingEconomy.load(), embers: 0 });
      return { count: registered.length, locked: registered.filter(unit => !collection.owns(unit)).map(unit => unit.id) };
    });
    assert.ok(roster.count > 10);
    assert.deepEqual(roster.locked, []);
    await tap('#bbHomeApproved [data-nav="summon"]');
    await page.locator('#summonScreen.active #emberCount').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#emberCount').textContent(), '∞');
    for (const [button, count] of [['#singleSummonBtn', 1], ['#multiSummonBtn', 10]]) {
      await tap(button);
      await tap('#bbSkipReveal');
      await page.waitForFunction(count => document.querySelectorAll('#pullResultsPanel.active .pullCard').length === count, count);
      assert.equal(await page.evaluate(() => window.BlazingEconomy.emberBalance()), 0);
      await tap('#returnToSummonsBtn');
    }
    await tap('#summonBackBtn');
    await home();
    await tap('#bbHomeDisplay .bb-qa-exit');
    await page.waitForURL(/\/widescreen(?:\.html)?$/);
    await home();
    assert.deepEqual(await normalSave(), before);
    assert.match(await page.locator('#bbHomeApproved .bb-home-v5-profile-copy').innerText(), /Ironveil normal/i);

    await tap('#bbHomeApproved [data-util="settings"]');
    await page.getByRole('link', { name: 'Ironveil layered battlefield' }).tap();
    await page.waitForURL(/\/ironveil-layered(?:\.html)?$/);
    if (process.env.BB_EXPECT_COMMIT) {
      assert.equal(await page.evaluate(() => window.BB_BUILD_META.commit), process.env.BB_EXPECT_COMMIT);
    }
    assert.equal(await page.locator('link[rel="manifest"]').getAttribute('href'), 'widescreen.webmanifest');
    const manifest = await (await context.request.get(base + '/widescreen.webmanifest')).json();
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.orientation, 'landscape');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.getElementById('bbIronveilStart').disabled);
    await page.setViewportSize(viewport);
    await tap('#bbIronveilStart');
    await page.waitForFunction(() => eval('S.phase==="player"') && window.BlazingIronveil.snapshot().loadState === 'layered');
    const initial = await page.evaluate(() => ({
      geometry: eval('({width:W,height:H,bounds:{...BATTLE_BOUNDS},mode:S.bbRunMode})'),
      props: window.BlazingIronveil.snapshot().props,
      master: window.BlazingIronveil.masterURL,
    }));
    assert.deepEqual(initial.geometry, {
      width: 960, height: 540, bounds: { left: 30, right: 930, top: 275, bottom: 512 }, mode: 'landscape',
    });
    assert.match(initial.master, /ironveil-master-v4\/ironveil_master\.webp$/);
    assert.ok(initial.props.every(prop => prop.ready && prop.opacity > .95 && prop.src.includes('/ironveil-master-v4/')));
    const game = page.locator('#game');
    const screenshot = label => page.screenshot({ path: `test-artifacts/ironveil-${name}-v4-${label}.png` });
    assert.equal(await game.evaluate(canvas => canvas.getContext('2d').getImageData(480, 20, 1, 1).data[3]), 0,
      'untouched sky stays transparent over the single master layer');
    await screenshot('layered');
    const start = await page.evaluate(() => window.BlazingIronveil.snapshot().steamTime);
    await page.waitForFunction(start => window.BlazingIronveil.snapshot().steamTime > start, start);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => !window.BlazingIronveil.snapshot().atmosphere);
    const frozen = await page.evaluate(() => window.BlazingIronveil.snapshot().steamTime);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.BlazingIronveil.snapshot().steamTime), frozen);
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    async function verifyFit(targetPage, size, insets) {
      await targetPage.setViewportSize(size);
      await targetPage.evaluate(insets => {
        for (const [edge, inset] of Object.entries(insets)) {
          document.documentElement.style.setProperty('--wide-safe-' + edge, inset + 'px');
        }
      }, insets);
      await targetPage.waitForFunction(({ width, height }) => {
        const root = document.documentElement.style;
        const field = document.getElementById('bbBattleField');
        const bounds = field.getBoundingClientRect();
        const scale = Math.min(bounds.width / 960, bounds.height / 540);
        // The field observer can run a frame after the visual viewport listeners.
        return parseFloat(root.getPropertyValue('--bb-wide-height')) === height
          && parseFloat(root.getPropertyValue('--bb-ironveil-viewport-width')) === width
          && Math.abs(parseFloat(field.style.getPropertyValue('--bb-ironveil-width')) - 960 * scale) < 1
          && Math.abs(parseFloat(field.style.getPropertyValue('--bb-ironveil-height')) - 540 * scale) < 1;
      }, size, { polling: 100, timeout: 10000 }).catch(async error => {
        const measured = await targetPage.evaluate(() => ({
          layout: [innerWidth, innerHeight],
          viewport: [visualViewport.width, visualViewport.height, visualViewport.scale],
          width: document.documentElement.style.getPropertyValue('--bb-ironveil-viewport-width'),
          height: document.documentElement.style.getPropertyValue('--bb-wide-height'),
        }));
        throw Error('Viewport sizing did not settle: ' + JSON.stringify({ size, measured }), { cause: error });
      });
      const layout = await targetPage.evaluate(insets => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const dock = rect('#bbBattleDock');
        const canvas = rect('#game');
        const field = document.querySelector('#bbBattleField');
        const bounds = field.getBoundingClientRect();
        const master = getComputedStyle(field, '::before');
        const grade = getComputedStyle(field, '::after');
        const expectedScale = Math.min(bounds.width / 960, bounds.height / 540);
        const expectedWing = Math.min((bounds.width - canvas.width) / 2, 870 * expectedScale);
        const near = (a, b) => Math.abs(a - b) < 1;
        return {
          insets: bounds.left >= insets.left && bounds.right <= innerWidth - insets.right + 1
            && dock.bottom <= innerHeight - insets.bottom + 1,
          controls: rect('.bb-worn-jutsu').width >= 44 && rect('.bb-worn-jutsu').height >= 44,
          field: near(bounds.bottom, dock.top) && canvas.bottom <= bounds.bottom + 1,
          scale: near(canvas.width, 960 * expectedScale) && near(canvas.height, 540 * expectedScale),
          centered: near(canvas.left - bounds.left, bounds.right - canvas.right),
          master: near(parseFloat(master.width), canvas.width + Math.max(0, expectedWing) * 2)
            && near(parseFloat(master.height), canvas.height)
            && master.backgroundImage.includes('/ironveil-master-v4/ironveil_master.webp')
            && master.pointerEvents === 'none',
          alignment: master.backgroundSize === 'auto 100%' && master.backgroundPosition === '50% 50%'
            && grade.backgroundImage === master.backgroundImage
            && grade.width === master.width && grade.height === master.height
            && grade.transform === master.transform && grade.pointerEvents === 'none'
            && grade.filter.startsWith('saturate(') && grade.maskImage.startsWith('linear-gradient('),
          scroll: document.scrollingElement.scrollWidth <= innerWidth && document.scrollingElement.scrollHeight <= innerHeight,
        };
      }, insets);
      assert.ok(Object.values(layout).every(Boolean), JSON.stringify({ size, layout }));
    }

    for (const size of [{ width: 667, height: 320 }, { width: 844, height: 390 }, viewport,
      { width: 932, height: 330 }, { width: 1024, height: 768 }, { width: 1366, height: 1024 }]) {
      await verifyFit(page, size, { left: 47, right: 47, bottom: 21 });
      await screenshot(`layout-${size.width}x${size.height}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await verifyFit(page, viewport, { left: 47, right: 47, bottom: 21 });
    assert.deepEqual(await page.evaluate(() => eval('({...BATTLE_BOUNDS})')), initial.geometry.bounds);

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    try {
      await desktop.goto(arena);
      await desktop.locator('#bbIronveilStart').click();
      await desktop.waitForFunction(() => eval('S.phase==="player"'));
      for (const size of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 1600, height: 300 }]) {
        await verifyFit(desktop, size, { left: 8, right: 8, bottom: 6 });
        await desktop.screenshot({ path: `test-artifacts/ironveil-${name}-v4-desktop-${size.width}x${size.height}.png` });
      }
    } finally {
      await desktop.close();
    }

    // Keep real input and action resolution. Only stage the actors and resources for deterministic edge tests.
    async function prepare(right, jutsu) {
      await page.evaluate(({ right, jutsu }) => {
        eval('invalidateActions()');
        const state = eval('S');
        const pair = state.pairs.find(p => p.units.some(unit => unit.name === 'Sub-Zero'));
        pair.active = pair.units.findIndex(unit => unit.name === 'Sub-Zero');
        const unit = pair.units[pair.active];
        const target = state.enemies[0];
        pair.x = right ? 755 : 205;
        pair.y = 475;
        target.x = right ? 875 : 85;
        target.y = 500;
        target.hp = target.maxHp = 100000;
        state.enemies.slice(1).forEach((enemy, i) => { enemy.x = 450 + i * 35; enemy.y = 310; });
        state.ready = { kind: 'pair', ref: pair };
        state.phase = 'player';
        state.action = 'normal';
        state.anim = null;
        unit.chakra = jutsu ? unit.maxChakra : 0;
        window.BlazingBattleDock.sync();
        window.__ironveilSmoke = { unit, target };
      }, { right, jutsu });
    }

    async function touch(type, x, y) {
      await game.evaluate((canvas, { type, x, y }) => {
        const rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 43, isPrimary: true, pointerType: 'touch',
          clientX: rect.left + x * rect.width / 960, clientY: rect.top + y * rect.height / 540,
        }));
      }, { type, x, y });
    }

    await prepare(false, false);
    await touch('pointerdown', 205, 475);
    await touch('pointermove', 12, 230);
    assert.equal(await page.evaluate(() => eval('S.ready.ref.y')), 275, 'top edge clamp');
    await touch('pointermove', 12, 538);
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [30, 512]);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props[0].opacity < .3);
    assert.ok(await page.evaluate(() => window.BlazingIronveil.snapshot().props[1].opacity > .95));
    await screenshot('left-fade');
    await touch('pointercancel', 12, 538);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props.every(prop => prop.opacity > .95));
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [205, 475]);
    await touch('pointerdown', 205, 475);
    await touch('pointermove', 12, 538);
    await touch('pointerup', 12, 538);
    await page.waitForFunction(() => window.__ironveilSmoke.target.hp < 100000);
    await page.waitForFunction(() => window.__ironveilSmoke.unit.chakra > 0 && !eval('S.anim'));

    await prepare(true, true);
    await tap('.bb-worn-jutsu');
    await page.waitForFunction(() => eval('S.action') === 'jutsu');
    await touch('pointerdown', 755, 475);
    await touch('pointermove', 948, 538);
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [930, 512]);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props[1].opacity < .3);
    await screenshot('right-jutsu');
    await touch('pointerup', 948, 538);
    await page.waitForFunction(() => window.__ironveilSmoke.target.hp < 100000);
    await page.waitForFunction(() => window.__ironveilSmoke.unit.chakra < window.__ironveilSmoke.unit.maxChakra && !eval('S.anim'));

    const economy = await page.evaluate(() => window.BlazingEconomy.load());
    await page.evaluate(() => {
      eval('S').enemies.forEach(enemy => { enemy.hp = 0; });
      eval('checkVictoryKillshot()');
    });
    await page.locator('#bbMatchResults.active[data-result="victory"]').waitFor({ state: 'visible' });
    assert.deepEqual(await page.evaluate(() => window.BlazingEconomy.load()), economy);
    await page.getByRole('button', { name: 'REPLAY', exact: true }).tap();
    await page.waitForFunction(() => eval('S.enemies.some(enemy=>enemy.hp>0)') && !document.querySelector('#bbMatchResults.active'));

    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.goto(arena + '?qa=1', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-bb-immersive'));
    await page.getByRole('button', { name: 'Edit test team' }).tap();
    await tap('[data-team-slot="1"]');
    await tap('[data-team-fighter="Itachi"]');
    await tap('#saveTeamBtn');
    assert.equal(await page.evaluate(() => eval('getActiveTeam()')[1]), 'Itachi');
    await tap('#teamHomeBtn');
    await page.getByRole('checkbox', { name: 'Steam effects' }).uncheck();
    await tap('#bbIronveilStart');
    await page.waitForFunction(() => eval('S.phase==="player"'));
    assert.ok(await page.evaluate(() => eval('S.pairs[0].units.some(unit=>unit.name==="Itachi")')));
    assert.equal(await page.evaluate(() => window.BlazingIronveil.snapshot().steamTime), 0);
    await verifyFit(page, viewport, { left: 47, right: 47, bottom: 21 });

    const masterDir = '**/ironveil-master-v4/';
    const legacyDir = '**/ironveil-layered-v1/';
    for (const { paths, mode, master, rightPipe } of [
      { paths: [masterDir + 'pipe_right.png'], mode: 'layered', master: true, rightPipe: 'ironveil-layered-v1' },
      { paths: [masterDir + 'pipe_right.png', legacyDir + 'pipe_right.png'], mode: 'partial', master: true },
      { paths: [masterDir + 'ironveil_master.webp'], mode: 'layered', master: false, rightPipe: 'ironveil-layered-v1' },
      { paths: [masterDir + 'ironveil_master.webp', legacyDir + 'ironveil_base.webp'], mode: 'fallback', master: false },
    ]) {
      for (const pattern of paths) await page.route(pattern, route => route.abort());
      await page.goto(arena, { waitUntil: 'domcontentloaded' });
      await tap('#bbIronveilStart');
      await page.waitForFunction(mode => window.BlazingIronveil.snapshot().loadState === mode && eval('S.phase==="player"'), mode);
      assert.equal(await page.evaluate(() => Boolean(window.BlazingIronveil.masterURL)), master);
      const right = await page.evaluate(() => window.BlazingIronveil.snapshot().props[1]);
      if (rightPipe) {
        assert.ok(right.ready && right.src.includes('/' + rightPipe + '/'));
      } else {
        assert.equal(right.ready, false);
      }
      const backdrop = await page.locator('#bbBattleField').evaluate(el => getComputedStyle(el, '::before').backgroundImage);
      if (mode === 'fallback') {
        assert.ok(await page.evaluate(() => eval('LEVEL1_PORTRAIT_MAP.complete && LEVEL1_PORTRAIT_MAP.naturalWidth > 0')));
        assert.match(await game.evaluate(el => el.style.backgroundImage), /ironveil-bridge-preview/);
        assert.match(backdrop, /ironveil-bridge-preview/);
      } else if (!master) {
        assert.match(backdrop, /ironveil_base/);
        await screenshot('missing-master-fallback');
      } else {
        assert.match(backdrop, /ironveil_master/);
      }
      for (const pattern of paths) await page.unroute(pattern);
    }
    await page.goto(preview, { waitUntil: 'domcontentloaded' });
    await home();
    assert.deepEqual(await normalSave(), before);
    assert.deepEqual(errors, []);
    console.log(`${name} Ironveil layered PASS: ${roster.count} QA unlocks, unlimited pulls, save isolation, bounds, fades, Jutsu, authored master, layered fallbacks and emulated standalone layout.`);
  } finally {
    await browser.close();
  }
}
