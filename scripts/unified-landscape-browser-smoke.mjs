import {assertItachiUltimate} from './itachi-ultimate-browser-contract.mjs';
import {assertPausedJutsu} from './jutsu-pause-browser-contract.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readChakraRings, assertChakraRings } from './chakra-ring-browser-contract.mjs';

const version = `v${JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8')).version}`;
const base = process.env.BB_SMOKE_URL || 'http://127.0.0.1:4173/';
const engines = { chromium, webkit };
const nativeMaps=JSON.parse(await fs.readFile(new URL('../assets/maps/experiments/cinematic-v6-preview/manifest.json',import.meta.url),'utf8')).maps;
const browserNames = process.env.BB_SMOKE_BROWSER ? [process.env.BB_SMOKE_BROWSER] : Object.keys(engines);
for (const name of browserNames) {
  const executablePath = name === 'chromium' ? process.env.BB_CHROMIUM_PATH : undefined;
  const browser = await engines[name].launch({ executablePath });
  try {
    const viewport = { width: 844, height: 390 };
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      const wallet = 'blazing.economy.v1';
      if (!localStorage.getItem(wallet)) {
        localStorage.setItem('blazing.collection.v1', JSON.stringify({ version: 1, owned: ['crimson', 'subzero', 'lebee'] }));
        localStorage.setItem(wallet, JSON.stringify({ battleMarks: 730, embers: 0, wins: { road: 2 } }));
        localStorage.setItem('blazingBattle.activeTeam.v6', JSON.stringify(['Crimson', null, 'Sub-Zero', null, 'Itachi', null]));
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

    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await waitHome();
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
    for (const unit of ['Nio', 'Johnny Fore', 'Itachi']) {
      assert.equal(await page.locator(`[data-team-fighter="${unit}"]`).count(), 1);
      assert.equal(await page.evaluate(unit => window.BlazingCollection.owns(unit), unit), true);
    }
    const previous = await page.evaluate(() => getActiveTeam());
    assert.deepEqual(previous, ['Nio', null, 'Johnny Fore', null, 'Itachi', null]);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('blazingBattle.activeTeam.v6'))),
      ['Crimson', null, 'Sub-Zero', null, 'Itachi', null]);
    for (const unit of ['Crimson', 'Sub-Zero', 'Sadao Maou', 'Labee', 'Ashbound Foot Soldier', 'Cinder Brute']) {
      assert.equal(await page.locator(`[data-team-fighter="${unit}"]`).count(), 0);
    }
    const roster = await page.evaluate(() => ({
      ids: Object.keys(window.BlazingRosterEligibility.retained),
      pulls: Object.fromEntries(Array.from({length: 100}, () => summonOne()).map(pull => [pull.name, window.BlazingRosterEligibility.status(pull.name)])),
      owned: window.BlazingCollection.owns('Labee') && window.BlazingCollection.owns('Lebee'),
      crimson: window.BLAZING_UNIT_DATA.crimson,
      retired: [window.BlazingCollection.owns('Crimson'), window.BlazingCollection.unlock('crimson')],
      legacyOwned: JSON.parse(localStorage.getItem('blazing.collection.v1')).owned,
      labee: window.BLAZING_UNIT_DATA.lebee.display_name
    }));
    assert.equal(roster.ids.length, 11);
    assert.deepEqual(Object.keys(roster.pulls).sort(), ['Itachi', 'Johnny Fore', 'Nio']);
    assert.ok(Object.values(roster.pulls).every(status => status === 'combat-ready'));
    assert.equal(roster.owned, true);
    assert.equal(roster.crimson, undefined);
    assert.deepEqual(roster.retired, [false, false]);
    assert.ok(roster.legacyOwned.includes('crimson') && roster.legacyOwned.includes('subzero'));
    assert.equal(roster.labee, 'Labee');
    const next = 'Johnny Fore';
    await tap('[data-team-slot="0"]');
    await tap(`[data-team-fighter="${next}"]`);
    await tap('[data-team-slot="2"]');
    await tap('[data-team-fighter="Nio"]');
    await tap('#saveTeamBtn');
    const team = await page.evaluate(() => getActiveTeam());
    assert.equal(team[0], next);
    await tap('#teamHomeBtn');
    await waitHome();

    await tap('#bbHomeApproved [data-nav="battle"]');
    await tap('[data-landscape-arena]');
    const mapButtons = page.locator('#bbArenaSelect [data-arena-map]');
    await mapButtons.first().waitFor();
    assert.equal(await mapButtons.count(), 21);
    // Preview plates must decode at native dimensions and retain their authored floor.
    for (const map of nativeMaps) {
      const id=map.id;
      await tap('[data-arena-map="'+id+'"]');
      await page.waitForFunction(id=>window.BlazingIronveil?.selectedMap.id===id&&window.BlazingIronveil.snapshot().loadState==='flat',id,{timeout:45000});
      const art=await page.evaluate(()=>window.BlazingIronveil.snapshot());
      assert.equal(art.framing.source.width,map.width);
      assert.equal(art.framing.source.height,map.height);
      assert.equal(art.flatMaster?.worldWidth,map.width/map.height*540);
      assert.equal(art.framing.artHorizontalScale,1);
      assert.ok(art.lighting.ready,id+' lighting mask');
      assert.ok(art.walkBounds.bottom-art.walkBounds.top>=150,id+' expanded floor');
      assert.equal(art.walkBounds.top,map.walkBounds.top);
      assert.ok(Math.abs(art.framing.depthScale[0]-.79)<.001&&Math.abs(art.framing.depthScale[1]-1.21)<.001,id+' stronger perspective without changing combat scale at midpoint');
      {
        const grade=await page.evaluate(async()=>{
          const light=window.BlazingArenaLighting, state=window.BlazingIronveil.snapshot(), b=state.walkBounds;
          if(!light.snapshot().ready)throw Error('Map lighting mask unavailable');
          let cold={x:b.left,y:b.top},warm={x:b.left,y:b.top},min=1,max=0;
          for(let y=b.top;y<=b.bottom-12;y+=6)for(let x=b.left;x<=b.right;x+=8){
            const v=light.sunlightAt(x,y+12);
            if(v<min){min=v;cold={x,y}}
            if(v>max){max=v;warm={x,y}}
          }
          const source=document.createElement('canvas');source.width=source.height=3;
          const sc=source.getContext('2d');sc.fillStyle='rgb(180,140,100)';sc.fillRect(0,0,3,3);
          const img=new Image();img.src=source.toDataURL();await img.decode();
          const out=document.createElement('canvas');out.width=out.height=3;const ctx=out.getContext('2d');
          const read=actor=>{ctx.clearRect(0,0,3,3);light.draw(ctx,actor,img,0,0,3,3);return Array.from(ctx.getImageData(1,1,1,1).data)};
          return {min,max,cold:read(cold),warm:read(warm)};
        });
        assert.ok(grade.max>.65,id+' '+JSON.stringify(grade));
        assert.ok(grade.min<.15,id+' '+JSON.stringify(grade));
        assert.ok(grade.cold[0]<grade.warm[0],id+' '+JSON.stringify(grade));
        if(id==='astral-sanctuary')assert.ok(grade.cold[2]>grade.warm[2],JSON.stringify(grade));
        if(id==='void-citadel')assert.ok(grade.cold[2]<grade.warm[2],JSON.stringify(grade));
        assert.equal(grade.cold[3],255);assert.equal(grade.warm[3],255);
      }
    }
    await page.waitForFunction(() => document.querySelector('#bbArenaSelect [data-wheel-centered]'));
    await tap('[data-arena-map="ashline"]');
    await page.waitForFunction(() => window.BlazingIronveil?.selectedMap.id === 'ashline', null, { timeout: 45000 });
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

    await page.waitForFunction(() => eval(`[NIO_RUN_FRAMES, JOHN_ART.run, ITACHI_RUN_FRAMES,
      ...['Nio', 'Johnny Fore', 'Itachi'].flatMap(name =>
        [unitIdleFrames(name), unitAttackFrames(name, 'basic_attack'), unitAttackFrames(name, 'jutsu')])]
      .every(frames => frames.length > 1 && frames.every(frame => frame.complete && frame.naturalWidth > 0))`));
    const enemyIds = await page.evaluate(() => [...new Set(Array.from({ length: 30 }, (_, seed) =>
      window.BlazingArenaEncounters.generate({ seed, mapId: 'ashline' }).waves.flatMap(wave => wave.ids)).flat())]);
    assert.ok(enemyIds.includes('ashbound') && enemyIds.includes('cinder_brute') && enemyIds.length > 2);

    async function exitBattle() {
      await tap('#bbBattlePauseButton');
      await page.locator('#bbBattlePause.active').waitFor();
      assert.equal(await page.locator('[data-pause-action="reset"]').isVisible(), true);
      await tap('[data-pause-action="exit"]');
      await waitHome();
    }
    await page.waitForFunction(()=>eval('S').phase==='player');
    assertChakraRings(await page.evaluate(readChakraRings,true),name+' arena orbs');
    const orbVisual=await page.evaluate(()=>{
      const rings=[...document.querySelectorAll('.bb-dock-unit .bb-chakra-ring')];
      const lit=rings.flatMap(r=>[...r.querySelectorAll('.bb-chakra-art-slot[data-tier="blue"],.bb-chakra-art-slot[data-tier="crimson"]')]);
      return rings.length>0&&rings.every(r=>r.dataset.style==='orbs'&&r.querySelectorAll('.bb-chakra-art-slot').length===4&&[...r.querySelectorAll('.bb-chakra-art-socket')].every(c=>c.getAttribute('href')?.includes('chakra-bubbles-v1/')))&&
        lit.length>0&&lit.every(c=>getComputedStyle(c.querySelector('.bb-chakra-live-atlas')).animationName==='bbChakraLiveFrames'&&c.querySelector('.bb-chakra-live-atlas').getAttribute('href')?.includes('_live_24f_128_sheet.webp')&&!c.querySelector('.bb-chakra-art-glow'))&&[...document.querySelectorAll('.bb-dock-unit')].every(c=>getComputedStyle(c,'::before').content==='none')&&
        [...document.querySelectorAll('.bb-chakra-count')].every(c=>getComputedStyle(c).display==='none');
    });
    assert.equal(orbVisual,true,'Visible official chakra art, not bars');
    // Inspect live CSS timelines and wrapped layout, not merely keyframe names.
    const chakraMotion=await page.evaluate(async()=>{
      const root=document.querySelector('.bb-dock-unit.active')||document.querySelector('.bb-dock-unit');
      const portrait=root.querySelector('.bb-dock-portrait').getBoundingClientRect();
      const slot=root.querySelector('.bb-chakra-art-slot[data-tier="blue"],.bb-chakra-art-slot[data-tier="crimson"]');
      if(!slot)return {missing:true};
      const atlas=slot.querySelector('.bb-chakra-live-atlas');
      const first=getComputedStyle(atlas).transform;
      const rects=[...root.querySelectorAll('.bb-chakra-art-socket')].map(socket=>socket.getBoundingClientRect());
      const mid=portrait.top+portrait.height/2;
      const wrapped=rects.every(r=>r.top+r.height/2>=mid&&r.bottom<=innerHeight&&r.left>=0)&&
        rects[0].top+rects[0].height/2<mid+portrait.height*.36&&rects[1].top+rects[1].height/2>=portrait.bottom-2;
      const motion=slot.querySelector('.bb-chakra-live-motion'),firstPulse=getComputedStyle(motion).transform;
      const durations=[...root.querySelectorAll('.bb-chakra-live-atlas[data-visible]')].map(a=>getComputedStyle(a).animationDuration);
      await new Promise(resolve=>setTimeout(resolve,350));
      return {wrapped,advances:first!==getComputedStyle(atlas).transform,pulses:firstPulse!==getComputedStyle(motion).transform,independent:new Set(durations).size===durations.length};
    });
    assert.deepEqual(chakraMotion,{wrapped:true,advances:true,pulses:true,independent:true},'wrapped independently animated chakra energy');
    const decoded=await page.evaluate(async()=>{
      const art=Object.values(window.BB_CHAKRA_ART);
      return Promise.all(art.map(async path=>{const im=new Image();im.src=path;await im.decode();return [im.naturalWidth,im.naturalHeight]}));
    });
    assert.deepEqual(decoded,[[256,256],[256,256],[256,256],[256,256],[768,512],[768,512],[512, 226]],'all official layers and live atlases decode');
    for(const actor of ['Johnny Fore','Nio'])await assertPausedJutsu(page,actor);
    await assertPausedJutsu(page,'Itachi',{viaPortrait:true,charge:4});
    await assertPausedJutsu(page,'Itachi',{viaPortrait:true,charge:8});
    await assertItachiUltimate(page);
    const walletBefore=await page.evaluate(()=>window.BlazingEconomy.load());
    await tap('#bbBattlePauseButton');
    await tap('[data-pause-action="map"]');
    await page.locator('#bbIronveilLauncher').waitFor({timeout:45000});
    assert.equal(new URL(page.url()).hash,'#battlefields');
    await tap('[data-arena-map="astral-sanctuary"]');
    await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='astral-sanctuary'&&window.BlazingIronveil.snapshot().loadState==='flat',null,{timeout:45000});
    await page.getByRole('button',{name:'Start battle',exact:true}).tap({timeout:45000});
    await battle.waitFor({timeout:45000});
    assert.deepEqual(await page.evaluate(()=>[eval('S').bbRunMode,window.BlazingIronveil.selectedMap.id,getActiveTeam(),window.BlazingEconomy.load()]),['landscape','astral-sanctuary',team,walletBefore]);
    await exitBattle();

    await page.evaluate(() => {
      const fighters = [
        { name: 'Itachi', hp: 35, maxHp: 78, chakra: 3, maxChakra: 8 },
        { name: 'Crimson', hp: 60, maxHp: 72 },
        { name: 'Sub-Zero', hp: 40, maxHp: 78 }
      ];
      window.BlazingRoadRun.saveRun(window.BlazingRoadRun.createRun(fighters, { stage: 2, runId: 'old-roster-run' }));
    });
    for (const mode of ['road', 'castle']) {
      await tap('#bbHomeApproved [data-nav="battle"]');
      await tap(`[data-mode="${mode}"]`);
      await battle.waitFor({ timeout: 45000 });
      await page.waitForFunction(mode => {
        const state = eval('S');
        return state.bbRunMode === mode && (state.phase === 'player' || state.phase === 'cpu');
      }, mode);
      assert.equal(await page.evaluate(() => eval('S.pairs[0].units[0].name')), next);
      if (mode === 'road') {
        const run = await page.evaluate(() => window.BlazingRoadRun.loadRun());
        assert.equal(run.run_id, 'old-roster-run');
        assert.equal(run.stage, 2);
        assert.deepEqual(run.fighters.map(fighter => fighter.unit_id).sort(), ['itachi', 'johnny-fore', 'nio']);
        assert.equal(run.fighters.find(fighter => fighter.unit_id === 'itachi').hp, 35);
      }
      await tap('#bbBattlePauseButton');
      await page.locator('#bbBattlePause.active').waitFor();
      assert.equal(await page.locator('[data-pause-action="map"]').isVisible(),false,mode+' must not switch maps');
      await tap('[data-pause-action="resume"]');
      await exitBattle();
    }

    // Exercise the approved launcher sizing branch for a Home Screen install.
    await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitHome();
    assert.deepEqual(await page.evaluate(() => getActiveTeam()), team);
    assert.equal(await page.locator('html[data-bb-immersive]').count(), 1);
    assert.deepEqual(errors, []);
    console.log(`${name}: ${version} Home, summons, collection, saved team, 21 maps, arena, Road, Castle, pause, viewport and install entry passed`);
  } finally {
    await browser.close();
  }
}


