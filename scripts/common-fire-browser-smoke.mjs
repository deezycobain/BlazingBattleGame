import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
await fs.mkdir('test-artifacts',{recursive:true});
import { chromium, webkit } from 'playwright';

const version = `v${JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8')).version}`;
const base = process.env.BB_SMOKE_URL || 'http://127.0.0.1:4173/';
const qaUrl = new URL(base);
qaUrl.searchParams.set('bbAnimationTest', '1');
const engines = { chromium, webkit };
const browserNames = process.env.BB_SMOKE_BROWSER ? [process.env.BB_SMOKE_BROWSER] : Object.keys(engines);
for (const name of browserNames) {
  const executablePath = name === 'chromium' ? process.env.BB_CHROMIUM_PATH : undefined;
  const browser = await engines[name].launch({ executablePath });
  try {
    const viewport = { width: 844, height: 390 };
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      localStorage.setItem('blazing.qa.v1:bb_player_profile_v1', JSON.stringify({username:'Common Fire QA'}));
      const wallet = 'blazing.qa.v1:blazing.economy.v1';
      if (!localStorage.getItem(wallet)) {
        localStorage.setItem(wallet, JSON.stringify({ battleMarks: 730, embers: 0, wins: { road: 2 } }));
        localStorage.setItem('blazingBattle.animationTestTeam.v1', JSON.stringify(['Tyler', null, 'Sub-Zero', null, 'Senku', null]));
      }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const home = page.locator('#bbHomeApproved');
    const tap = selector => page.locator(selector).tap();
    async function waitHome() {
      await home.locator('[data-nav="battle"]').waitFor();
      await page.locator('#bb-loading-screen').waitFor({ state: 'hidden', timeout: 45000 });
      await page.locator('#bbNavTransition.is-running').waitFor({ state: 'hidden' });
    }

    async function leaveAutomaticQaEditor() {
      await page.locator('#bb-loading-screen').waitFor({ state: 'hidden', timeout: 45000 });
      await page.locator('#teamScreen .teamBody').waitFor({ timeout: 45000 });
      await tap('#teamHomeBtn');
      await waitHome();
    }
    await page.goto(qaUrl.href, { waitUntil: 'domcontentloaded' });
    await leaveAutomaticQaEditor();
    const gate = page.locator('#bbHomeProfileGate input');
    if (await gate.isVisible()) {
      await gate.fill('Unified QA');
      await tap('#bbHomeProfileGate button');
    }
    assert.match(await home.locator('.bb-cinematic-wordmark').getAttribute('src'), /obsidian-ember/);
    assert.equal(await page.evaluate(() => window.BB_BUILD_META.version), version);
    if (process.env.BB_EXPECT_COMMIT) {
      assert.equal(await page.evaluate(() => window.BB_BUILD_META.commit), process.env.BB_EXPECT_COMMIT);
    }
    const manifestURL = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await context.request.get(new URL(manifestURL, base).href)).json();
    assert.deepEqual([manifest.start_url, manifest.display, manifest.orientation], ['/', 'standalone', 'landscape']);
    assert.deepEqual(await page.evaluate(() => {
      const wallet = window.BlazingEconomy.load();
      return [window.BlazingPreview.qa, wallet.embers, wallet.battleMarks, wallet.wins.road];
    }), [true, 0, 730, 2]);

    await tap('#bbHomeApproved [data-nav="summon"]');
    for (const [selector, count] of [['#singleSummonBtn', 1], ['#multiSummonBtn', 10]]) {
      await tap(selector);
      await tap('#bbSkipReveal');
      await page.waitForFunction(n => document.querySelectorAll('#pullResultsPanel.active .pullCard').length === n, count);
      await tap('#returnToSummonsBtn');
    }
    assert.equal(await page.evaluate(() => window.BlazingEconomy.emberBalance()), 0);
    await tap('#summonBackBtn');
    await waitHome();

    await tap('#bbHomeApproved [data-nav="units"]');
    await page.locator('#bbInventory .bb-inventory-grid').waitFor();
    await page.locator('#bbInventory .bb-fighter-item').first().tap();
    await page.locator('#bbUnitDetails .bbud-shell').waitFor();
    await tap('#bbUnitDetails [data-action="back"]');
    await page.getByRole('button', { name: 'EDIT TEAM', exact: true }).tap();
    await page.locator('#teamScreen .teamBody').waitFor();
    for (const unit of ['Nio', 'Johnny Fore', 'Sadao Maou']) {
      assert.equal(await page.locator(`[data-team-fighter="${unit}"]`).count(), 1);
      assert.equal(await page.evaluate(unit => window.BlazingCollection.owns(unit), unit), true);
    }
    const previous = await page.evaluate(() => getActiveTeam());
    assert.deepEqual(previous, ['Tyler', null, 'Sub-Zero', null, 'Senku', null]);
    const next = 'Ashbound Foot Soldier';
    const names=['Ashbound Foot Soldier','Cinder Brute'];
    for(const unit of names){
      assert.equal(await page.locator(`[data-team-fighter="${unit}"]`).count(),1);
      assert.equal(await page.evaluate(unit=>window.BlazingCollection.owns(unit),unit),true);
    }
    assert.deepEqual(await page.evaluate(()=>['ashbound','cinder_brute'].map(id=>[window.BLAZING_UNIT_DATA[id].rarity,window.BLAZING_UNIT_DATA[id].element])),[['Common','Fire'],['Common','Fire']]);
    const pulls=await page.evaluate(()=>Array.from({length:400},()=>summonOne()));
    for(const unit of names)assert.ok(pulls.some(p=>p.name===unit&&p.rarity==='common'));
    await tap('[data-team-slot="0"]');
    await tap(`[data-team-fighter="${next}"]`);
    await tap('[data-team-slot="2"]');
    await tap('[data-team-fighter="Cinder Brute"]');
    await tap('#saveTeamBtn');
    const team = await page.evaluate(() => getActiveTeam());
    assert.equal(team[0], next);assert.equal(team[2],'Cinder Brute');
    await tap('#teamHomeBtn');
    await waitHome();

    await tap('#bbHomeApproved [data-nav="battle"]');
    await tap('[data-landscape-arena]');
    const mapButtons = page.locator('#bbArenaSelect [data-arena-map]');
    await mapButtons.first().waitFor();
    assert.equal(await mapButtons.count(), 21);
    const mapIds=await mapButtons.evaluateAll(buttons=>buttons.map(b=>b.dataset.arenaMap));
    assert.equal(new Set(mapIds).size,21);
    for(const id of ['void-citadel','crimson-eclipse','imperial-district','astral-sanctuary','jade-sanctuary'])
      assert.ok(mapIds.includes(id),'Missing preview battlefield: '+id);
    await page.waitForFunction(() => document.querySelector('#bbArenaSelect [data-wheel-centered]'));
    await tap('[data-arena-map="ashline"]');
    await page.waitForFunction(() => window.BlazingIronveil?.selectedMap.id === 'ashline', null, { timeout: 45000 });
    await page.waitForFunction(() => location.hash === '#battlefields' &&
      document.getElementById('bbIronveilLauncher')?.hidden === false &&
      document.getElementById('teamScreen')?.style.display !== 'block');
    await page.getByRole('button', { name: 'Start battle', exact: true }).tap({ timeout: 45000 });
    const battle = page.locator('#battleScreen.active.visible');
    await battle.waitFor({ timeout: 45000 });
    await page.waitForFunction(() => window.BlazingIronveil?.snapshot().framing.mode === 'width-cover');
    assert.deepEqual(await page.evaluate(() => {
      const state = eval('S');
      const field = document.getElementById('bbBattleField').getBoundingClientRect();
      const canvas = document.getElementById('game').getBoundingClientRect();
      return [state.bbRunMode, state.pairs[0].units[0].name, !!state.bbArenaEncounter,
        document.documentElement.hasAttribute('data-bb-floating-tactical'),
        Math.abs(field.width - innerWidth) < 2 && Math.abs(field.height - innerHeight) < 2 &&
          canvas.width >= field.width - 1 && canvas.height >= field.height - 1];
    }), ['landscape', next, true, true, true]);

    await page.evaluate(async()=>{
     const sprites=window.BlazingBasicEnemySprites;
     await sprites.prepareMany(['ashbound','cinder_brute']);
     for(const id of ['ashbound','cinder_brute'])for(const action of ['idle','run','attack','recoil']){
      if(!sprites.fixedFrames(id,action).every(img=>img.complete&&img.naturalWidth===512&&img.naturalHeight===512))throw Error('Bad frame '+id+' '+action);
     }
    });
    assert.equal(await page.evaluate(()=>eval('S.pairs[1].units[0].name')),'Cinder Brute');
    await page.screenshot({path:'test-artifacts/common-fire-'+name+'.png'});
    // Real game pointer handlers, same geometry for Common Fire and an existing
    // fighter. Stage a ready turn without depending on random turn order.
    // Long drags must travel past BOTH old caps (300/165 world units).
    async function verifyFullFloor() {
      const samples=await page.evaluate(()=>{
        const canvas=document.getElementById('game'),rect=canvas.getBoundingClientRect();
        const s=eval('S'),input=eval('inputPoint'),clamp=eval('clampToBattlefield'),desired=eval('arenaDragDesired');
        const names=['Ashbound Foot Soldier','Cinder Brute','Senku'];
        const results=[];
        for(const type of ['touch','mouse'])for(const reverse of [false,true])for(const fighter of names){
          eval('invalidateActions()');
          const pair=s.pairs.find(p=>p.units.some(u=>u.name===fighter));
          pair.active=pair.units.findIndex(u=>u.name===fighter);
          const unit=pair.units[pair.active],before=unit.chakra;
          const a={clientX:rect.left+rect.width*(reverse?.90:.10),clientY:rect.top+rect.height*.73};
          const b={clientX:rect.left+rect.width*(reverse?.10:.90),clientY:rect.top+rect.height*.78};
          const start=input(a),end=input(b);
          const origin=clamp(start);
          Object.assign(pair,origin);
          s.phase='player';s.ready={kind:'pair',ref:pair};s.action='normal';s.anim=null;
          const grab={x:origin.x-start.x,y:origin.y-start.y};
          const expected=clamp(desired(end,grab,origin,type==='touch'));
          const fire=(event,point)=>canvas.dispatchEvent(new PointerEvent(event,{...point,bubbles:true,cancelable:true,pointerId:71,pointerType:type,isPrimary:true,button:0,buttons:1}));
          fire('pointerdown',a);
          if(!s.drag)throw Error(fighter+' did not begin drag');
          fire('pointermove',b);
          const actual={x:pair.x,y:pair.y};
          const distance=Math.hypot(actual.x-origin.x,actual.y-origin.y);
          fire('pointermove',a);
          const snapped=s.bbArenaMagnet?.engaged&&Math.hypot(pair.x-origin.x,pair.y-origin.y)<.01;
          fire('pointercancel',a);
          results.push({fighter,type,reverse,expected,actual,distance,snapped,restored:!s.drag&&Math.hypot(pair.x-origin.x,pair.y-origin.y)<.01&&s.ready.ref===pair&&unit.chakra===before});
        }
        return results;
      });
      for(const row of samples){
        assert.ok(row.distance>300,JSON.stringify(row));
        assert.ok(Math.hypot(row.actual.x-row.expected.x,row.actual.y-row.expected.y)<1,JSON.stringify(row));
        assert.ok(row.snapped&&row.restored,JSON.stringify(row));
      }
      for(const type of ['touch','mouse'])for(const reverse of [false,true]){
        const group=samples.filter(r=>r.type===type&&r.reverse===reverse);
        assert.equal(group.length,3);
        for(const row of group)assert.ok(Math.hypot(row.actual.x-group[2].actual.x,row.actual.y-group[2].actual.y)<1,JSON.stringify(group));
      }
      console.log(name+': '+samples.length+' full-floor drags passed, both directions and pointer types, same bounds as Senku; magnetic cancel and chakra preserved');
    }
    await verifyFullFloor();

    async function exitBattle() {
      await tap('#bbBattlePauseButton');
      await page.locator('#bbBattlePause.active').waitFor();
      assert.equal(await page.locator('[data-pause-action="reset"]').isVisible(), true);
      await tap('[data-pause-action="exit"]');
      await waitHome();
    }
    await exitBattle();

    for (const mode of ['road', 'castle']) {
      await tap('#bbHomeApproved [data-nav="battle"]');
      await tap(`[data-mode="${mode}"]`);
      await battle.waitFor({ timeout: 45000 });
      await page.waitForFunction(mode => {
        const state = eval('S');
        return state.bbRunMode === mode && (state.phase === 'player' || state.phase === 'cpu');
      }, mode);
      assert.equal(await page.evaluate(() => eval('S.pairs[0].units[0].name')), next);
      await exitBattle();
    }

    // Re-enter the same QA account as a Home Screen install while optional media is pending.
    const mediaPath = '/__qa_reload_probe__.png';
    let releaseMedia;
    const mediaPending = new Promise(resolve => { releaseMedia = resolve; });
    await page.route(`**${mediaPath}`, async route => {
      await mediaPending;
      await route.fulfill({ status: 204 });
    });
    await page.addInitScript(path => {
      Object.defineProperty(navigator, 'standalone', { value: true });
      document.addEventListener('DOMContentLoaded', () => {
        const image = new Image();
        image.hidden = true;
        image.src = path;
        document.body.append(image);
      }, { once: true });
    }, mediaPath);
    try {
      await page.evaluate(url => history.replaceState(history.state, '', url), qaUrl.href);
      const requested = page.waitForRequest(`**${mediaPath}`);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await requested;
      await leaveAutomaticQaEditor();
      assert.equal(await page.evaluate(() => document.readyState), 'interactive');
    } finally {
      releaseMedia();
    }
    assert.deepEqual(await page.evaluate(() => getActiveTeam()), team);
    assert.equal(await page.locator('html[data-bb-immersive]').count(), 1);
    assert.deepEqual(errors, []);
    console.log(`${name}: ${version} Home, summons, collection, saved team, 21 maps, arena, Road, Castle, pause, viewport and install entry passed`);
  } finally {
    await browser.close();
  }
}

