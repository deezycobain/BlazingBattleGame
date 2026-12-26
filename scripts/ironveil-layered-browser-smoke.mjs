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
    await context.addInitScript(()=>{window.__BB_ARENA_CLASSIC_FIXTURE=true;window.__BB_LEGACY_HUD=true});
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
    await page.waitForURL(/\/widescreen-qa(?:\.html)?$/,{waitUntil:'domcontentloaded'});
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
    await tap('#bbHomeApproved [data-util="settings"]');
    await page.getByRole('link', { name: 'Exit QA mode', exact: true }).tap();
    await page.waitForURL(/\/widescreen(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await home();
    assert.deepEqual(await normalSave(), before);
    assert.match(await page.locator('#bbHomeApproved .bb-home-v5-profile-copy').innerText(), /Ironveil normal/i);

    await tap('#bbHomeApproved [data-util="settings"]');
    await page.getByRole('link', { name: 'Landscape arena (separate preview save)', exact: true }).tap();
    await page.waitForURL(/\/ironveil-layered(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    if (process.env.BB_EXPECT_COMMIT) {
      assert.equal(await page.evaluate(() => window.BB_BUILD_META.commit), process.env.BB_EXPECT_COMMIT);
    }
    assert.equal(await page.locator('link[rel="manifest"]').getAttribute('href'), 'ironveil.webmanifest');
    const manifest = await (await context.request.get(base + '/ironveil.webmanifest')).json();
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.orientation, 'landscape');
    assert.equal(manifest.start_url, './ironveil-layered.html');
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
    const { bounds, ...logical } = initial.geometry;
    assert.deepEqual(logical, { width: 960, height: 540, mode: 'landscape' });
    assert.ok(bounds.left < 0 && bounds.right > 960);
    assert.deepEqual([bounds.top, bounds.bottom], [275, 512]);
    assert.match(initial.master, /ironveil-master-v4\/ironveil_master\.webp$/);
    assert.ok(initial.props.every(prop => prop.ready && prop.opacity > .95 && prop.src.includes('/ironveil-master-v4/')));
    const game = page.locator('#game');
    const screenshot = label => page.screenshot({ path: `test-artifacts/ironveil-${name}-v5-${label}.png` });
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
        const span = Math.min(2700, Math.max(960, Math.floor(bounds.width / Math.min(bounds.width / 960, bounds.height / 540))));
        const scale = Math.min(bounds.width / span, bounds.height / 540);
        // The field observer can run a frame after the visual viewport listeners.
        return parseFloat(root.getPropertyValue('--bb-wide-height')) === height
          && parseFloat(root.getPropertyValue('--bb-ironveil-viewport-width')) === width
          && Math.abs(parseFloat(field.style.getPropertyValue('--bb-ironveil-width')) - 960 * scale) < 1
          && Math.abs(parseFloat(field.style.getPropertyValue('--bb-ironveil-height')) - 540 * scale) < 1
          && window.BlazingIronveil.snapshot().view.width === span;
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
        const { view, props } = window.BlazingIronveil.snapshot();
        const combat = eval('BATTLE_BOUNDS');
        const expectedScale = Math.min(bounds.width / view.width, bounds.height / 540);
        const pause = rect('#bbBattlePauseButton');
        const near = (a, b) => Math.abs(a - b) < 1;
        return {
          insets: bounds.left >= insets.left && bounds.right <= innerWidth - insets.right + 1
            && dock.bottom <= innerHeight - insets.bottom + 1,
          controls: rect('.bb-worn-jutsu').width >= 44 && rect('.bb-worn-jutsu').height >= 44
            && !document.getElementById('bbIronveilFullscreen')
            && pause.width >= 44 && pause.height >= 44
            && pause.top >= bounds.top && pause.bottom <= canvas.top + 275 * expectedScale,
          field: near(bounds.bottom, dock.top) && canvas.bottom <= bounds.bottom + 1,
          scale: near(canvas.width, view.width * expectedScale) && near(canvas.height, 540 * expectedScale),
          centered: near(canvas.left - bounds.left, bounds.right - canvas.right),
          master: near(parseFloat(master.width), canvas.width)
            && near(parseFloat(master.height), canvas.height)
            && master.backgroundImage.includes('/ironveil-master-v4/ironveil_master.webp')
            && master.pointerEvents === 'none',
          alignment: master.backgroundSize === 'auto 100%' && master.backgroundPosition === '50% 50%'
            && grade.backgroundImage === master.backgroundImage
            && grade.width === master.width && grade.height === master.height
            && grade.transform === master.transform && grade.pointerEvents === 'none'
            && grade.filter.startsWith('saturate(') && grade.maskImage.startsWith('linear-gradient('),
          pipes: props[0].x === view.left && props[1].x + props[1].width === view.right
            && props.every(prop => prop.y + prop.height === 540 && prop.width === 90),
          combat: combat.left === view.left + 30 && combat.right === view.right - 30
            && combat.top === 275 && combat.bottom === 512,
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
    assert.equal(await page.locator('[data-display-toggle], #bbIronveilFullscreen').count(), 0);

    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await desktop.addInitScript(()=>{window.__BB_ARENA_CLASSIC_FIXTURE=true;window.__BB_LEGACY_HUD=true});
    try {
      await desktop.addInitScript(()=>{window.__BB_LEGACY_HUD=true});
      await desktop.goto(arena);
      await desktop.locator('#bbIronveilStart').click();
      await desktop.waitForFunction(() => eval('S.phase==="player"'));
      assert.equal(await desktop.locator('[data-display-toggle], #bbIronveilFullscreen').count(), 0);
      for (const size of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 1600, height: 300 }]) {
        await verifyFit(desktop, size, { left: 8, right: 8, bottom: 6 });
      }
    } finally {
      await desktop.close();
    }

    // Keep real input and action resolution. Only stage the actors and resources for deterministic edge tests.
    async function prepare(right, jutsu, fighter = 'Sub-Zero') {
      return page.evaluate(({ right, jutsu, fighter }) => {
        eval('invalidateActions()');
        const state = eval('S');
        const pair = state.pairs.find(p => p.units.some(unit => unit.name === fighter));
        pair.active = pair.units.findIndex(unit => unit.name === fighter);
        const unit = pair.units[pair.active];
        const target = state.enemies[0];
        const bounds = eval('BATTLE_BOUNDS');
        const edge = right ? bounds.right : bounds.left;
        const direction = right ? -1 : 1;
        pair.x = edge + direction * 175;
        pair.y = 475;
        target.x = edge + direction * 55;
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
        return { origin: pair.x, edge, outside: edge - direction * 18, targetX: target.x };
      }, { right, jutsu, fighter });
    }

    async function touch(type, x, y) {
      await game.evaluate((canvas, { type, x, y }) => {
        const rect = canvas.getBoundingClientRect();
        const {left, width} = window.BlazingIronveil;
        canvas.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: 43, isPrimary: true, pointerType: 'touch',
          clientX: rect.left + (x - left) * rect.width / width, clientY: rect.top + y * rect.height / 540,
        }));
      }, { type, x, y });
    }

    const left = await prepare(false, false);
    assert.ok(left.targetX < 0, 'left target is outside the original plate');
    await touch('pointerdown', left.origin, 475);
    await touch('pointermove', left.outside, 230);
    assert.equal(await page.evaluate(() => eval('S.ready.ref.y')), 275, 'top edge clamp');
    await touch('pointermove', left.outside, 538);
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [left.edge, 512]);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props[0].opacity < .3);
    assert.ok(await page.evaluate(() => window.BlazingIronveil.snapshot().props[1].opacity > .95));
    await screenshot('left-fade');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.getElementById('game').getBoundingClientRect().width <= 390);
    await touch('pointermove', left.outside + 25, 510);
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [left.edge, 512]);
    await verifyFit(page, viewport, { left: 47, right: 47, bottom: 21 });
    await touch('pointercancel', left.outside, 538);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props.every(prop => prop.opacity > .95));
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [left.origin, 475]);
    await touch('pointerdown', left.origin, 475);
    await touch('pointermove', left.outside, 538);
    await touch('pointerup', left.outside, 538);
    await page.waitForFunction(() => window.__ironveilSmoke.target.hp < 100000);
    await page.waitForFunction(() => window.__ironveilSmoke.unit.chakra > 0 && !eval('S.anim'));

    const right = await prepare(true, true);
    assert.ok(right.targetX > 960, 'right target is outside the original plate');
    await tap('.bb-worn-jutsu');
    await page.waitForFunction(() => eval('S.action') === 'jutsu');
    await touch('pointerdown', right.origin, 475);
    await touch('pointermove', right.outside, 538);
    assert.deepEqual(await page.evaluate(() => eval('[S.ready.ref.x,S.ready.ref.y]')), [right.edge, 512]);
    await page.waitForFunction(() => window.BlazingIronveil.snapshot().props[1].opacity < .3);
    await screenshot('right-jutsu');
    await touch('pointerup', right.outside, 538);
    await page.waitForFunction(() => window.__ironveilSmoke.target.hp < 100000);
    await page.waitForFunction(() => window.__ironveilSmoke.unit.chakra < window.__ironveilSmoke.unit.maxChakra && !eval('S.anim'));

    const fighters = () => page.evaluate(() => eval('S.pairs.map(p=>[p.x,p.y]).concat(S.enemies.map(e=>[e.x,e.y]))'));
    const beforeRotation = await fighters();
    const priorWidth = await page.evaluate(() => window.BlazingIronveil.width);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(prior => {
      const canvas = document.getElementById('game').getBoundingClientRect();
      return canvas.width <= 390 && window.BlazingIronveil.width === prior;
    }, priorWidth);
    assert.deepEqual(await fighters(), beforeRotation);
    await verifyFit(page, viewport, { left: 47, right: 47, bottom: 21 });
    assert.deepEqual(await fighters(), beforeRotation);

    const hp = await page.evaluate(() => {
      const state = eval('S');
      eval('invalidateActions()');
      const pair = state.pairs.find(candidate => candidate.units.some(unit => unit.name === 'Sub-Zero'));
      state.pairs.filter(candidate => candidate !== pair).forEach(candidate => candidate.units.forEach(unit => { unit.hp = 0; }));
      const enemy = state.enemies[0];
      pair.x = eval('BATTLE_BOUNDS.right') - 8;
      pair.y = 420;
      enemy.x = 925;
      enemy.y = 420;
      state.phase = 'cpu';
      state.ready = { kind: 'enemy', ref: enemy };
      const unit = eval('front')(pair);
      window.__ironveilCpu = { enemy, unit };
      eval('cpuTurn()');
      return unit.hp;
    });
    await page.waitForFunction(hp => window.__ironveilCpu.enemy.x > 960 && window.__ironveilCpu.unit.hp < hp, hp);
    await page.waitForFunction(() => !eval('S.anim'));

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
    // Legacy QA URLs canonicalize to a static install target. Simulate an
    // installed relaunch directly from the manifest path, WITHOUT search params.
    await page.goto(arena + '?qa=1', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(/\/ironveil-qa(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    const qaManifest = await (await context.request.get(base + '/ironveil-qa.webmanifest')).json();
    assert.equal(qaManifest.start_url, './ironveil-qa.html');
    assert.equal(qaManifest.id, './ironveil-qa.html');
    const qaArena = new URL(qaManifest.start_url, base + '/').href;
    await page.goto(qaArena, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-bb-immersive'));
    assert.equal(await page.locator('link[rel="manifest"]').getAttribute('href'), 'ironveil-qa.webmanifest');
    assert.equal(await page.evaluate(() => location.search), '');
    assert.equal(await page.evaluate(() => Boolean(window.BLAZING_UNIT_DATA.nio) && window.BlazingPreview.qa), true);
    const card = await page.evaluate(async () => {
      const asset = window.BLAZING_UNIT_DATA.nio.assets.card;
      const image = new Image();
      image.src = 'assets/characters/nio/' + asset;
      await image.decode();
      return [asset, image.naturalWidth, image.naturalHeight];
    });
    assert.deepEqual(card, ['card-art.webp', 1024, 1536]);
    const body = await page.evaluate(() => window.BlazingCombatPresentation.approvedBodyPlacement('Nio', null, {height:100,width:60,y:-88}));
    assert.ok(Math.abs(body.height - 128.8) < .001 && Math.abs(body.width - 77.28) < .001);
    assert.ok(Math.abs(body.y + body.height * 700 / 768 - (-88 + 100 * 700 / 768)) < .001, 'sprite feet pivot is unchanged');
    await page.getByRole('button', { name: 'Edit test team' }).tap();
    await page.waitForFunction(() => Array.from(document.querySelectorAll('#teamScreen img')).some(img =>
      img.getAttribute('src')?.includes('/nio/card-art.webp') && img.complete && img.naturalWidth > 0));
    await tap('[data-team-slot="1"]');
    await tap('[data-team-fighter="Crimson"]');
    await tap('#saveTeamBtn');
    assert.equal(await page.evaluate(() => eval('getActiveTeam()')[1]), 'Crimson');
    await tap('#teamHomeBtn');
    await page.getByRole('checkbox', { name: 'Steam effects' }).uncheck();
    await tap('#bbIronveilStart');
    await page.waitForFunction(() => eval('S.phase==="player"'));
    assert.deepEqual(await page.evaluate(() => eval('S.pairs.map(pair=>front(pair).name)')), ['Nio', 'Itachi', 'Sadao Maou']);
    assert.deepEqual(await page.evaluate(() => eval('unitIdleFrames("Nio").map(frame=>[frame.naturalWidth,frame.naturalHeight])')),
      Array.from({ length: 8 }, () => [512, 768]));
    assert.deepEqual(await page.evaluate(() => eval('[0,249,250,400,550,730,880,1030,1230,1599,1600].map(nioIdleFrameIndex)')),
      [0, 0, 1, 2, 3, 4, 5, 6, 7, 7, 0]);
    assert.equal(await page.evaluate(() => window.BlazingIronveil.snapshot().steamTime), 0);
    await verifyFit(page, viewport, { left: 47, right: 47, bottom: 21 });
    await screenshot('nio-qa-lineup');

    assert.deepEqual(await page.evaluate(() => eval('NIO_RUN_FRAMES.map(f=>[f.naturalWidth,f.naturalHeight])')),
      Array.from({length:8}, () => [512,768]));
    assert.deepEqual(await page.evaluate(() => eval('unitAttackFrames("Nio","basic_attack").map(f=>[f.naturalWidth,f.naturalHeight])')),
      Array.from({length:8}, () => [512,768]));
    assert.equal(await page.evaluate(() => window.BlazingCombatPresentation.isConfiguredMeleeBasic(window.BLAZING_UNIT_DATA.nio,'basic_attack')), true);
    assert.deepEqual(await page.evaluate(() => window.BlazingCombatPresentation.timelineFor(window.BLAZING_UNIT_DATA.nio,8)),
      { frameMs:90, impactMs:360, animationMs:720, recoveryMs:90, totalMs:810 });
    // Instrument the actual gameplay canvas, not just the frame resolver.
    await page.evaluate(() => {
      window.__nioDraw = {run:new Set(), attack:new Set()};
      const original = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function(source,...args) {
        if (this.canvas.id === 'game') {
          const match = /nio\/(run|attack)\/(frame_\d+\.png)/.exec(source?.src || '');
          if (match) window.__nioDraw[match[1]].add(match[2]);
        }
        return original.call(this,source,...args);
      };
    });
    for (const jutsu of [false, true]) {
      const nio = await prepare(false, jutsu, 'Nio');
      if (jutsu) await tap('.bb-worn-jutsu');
      await touch('pointerdown', nio.origin, 475);
      // Nio uses a 43-unit basic circle; the old endpoint was 65 units from the target.
      await touch('pointermove', nio.edge + 88, 500);
      if (!jutsu) {
        await page.waitForFunction(() => window.__nioDraw.run.size >= 3);
        assert.equal(await page.evaluate(() => eval('unitIdleFrames("Nio")===NIO_RUN_FRAMES')), true);
      }
      await touch('pointerup', nio.edge + 88, 500);
      if (!jutsu) await page.waitForFunction(() => window.__nioDraw.attack.has('frame_05.png'));
      await page.waitForFunction(() => window.__ironveilSmoke.target.hp < 100000 && !eval('S.anim'));
    }

    // Both legacy plates retain query-free launch and Nio; Moonveil now uses
    // an authored panoramic master while Ashline retains original flat bounds.
    for (const map of ['moonveil', 'ashline']) {
      await page.goto(qaArena, { waitUntil: 'domcontentloaded' });
      await tap('[data-arena-map="' + map + '"]');
      await page.waitForFunction(id => window.BlazingIronveil?.selectedMap.id === id, map);
      await page.locator('[data-arena-map="' + map + '"][aria-pressed="true"]').waitFor({ state: 'visible' });
      await page.locator('#bbIronveilStart').waitFor({ state: 'visible' });
      await tap('#bbIronveilStart');
      await page.waitForFunction(() => eval('S.phase === "player"') && window.BlazingIronveil.snapshot().loadState === 'flat');
      assert.equal(await page.evaluate(() => location.search), '');
      assert.equal(await page.evaluate(() => Boolean(eval('BATTLE_ROSTER.Nio'))), true);
      assert.equal(await page.evaluate(() => window.BlazingIronveil.snapshot().props.length), 0);
      const mapSnapshot = await page.evaluate(() => ({ ...window.BlazingIronveil.snapshot(), bounds: eval('[BATTLE_BOUNDS.left,BATTLE_BOUNDS.right]') }));
      if (map === 'moonveil') {
        assert.ok(mapSnapshot.flatMaster, 'Moonveil must load its panoramic asset, not the legacy fallback');
        assert.equal(mapSnapshot.flatMaster.width, 2231);
        assert.equal(mapSnapshot.flatMaster.height, 705);
        assert.ok(mapSnapshot.view.width > 960, 'Moonveil must reveal playable wings in landscape');
        assert.deepEqual(mapSnapshot.bounds, [mapSnapshot.view.left + 30, mapSnapshot.view.right - 30]);
        assert.ok(Math.abs(mapSnapshot.flatMaster.worldWidth - 2231 / 705 * 540) < .001);
      } else {
        assert.deepEqual(mapSnapshot.bounds, [30,930]);
        assert.equal(mapSnapshot.view.width, 960);
      }
      assert.equal(await page.locator('#bbBattleField').evaluate(el=>getComputedStyle(el,'::before').display),'none');
      await screenshot(map);
    }
    await page.goto(qaArena, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-arena-map="ashline"][aria-pressed="true"]').waitFor({ state: 'visible' });
    await tap('[data-arena-map="ironveil"]');
    await page.waitForFunction(() => window.BlazingIronveil?.selectedMap.id === 'ironveil');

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
      assert.equal(await page.evaluate(() => Boolean(eval('BATTLE_ROSTER.Nio'))), false);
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
    console.log(`${name} Ironveil layered PASS: ${roster.count} QA unlocks, unlimited pulls, save isolation, pause-only controls, adaptive bounds, wing attacks and enemy movement, rotation, edge pipes, and artwork fallbacks.`);
  } finally {
    await browser.close();
  }
}

