import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const url = process.env.BB_WIDESCREEN_URL || 'http://127.0.0.1:4173/legacy-widescreen.html';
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
    const tapPause = async () => {
      const button=page.locator('#bbBattlePauseButton');
      await button.waitFor({state:'visible'});
      const hit=await button.evaluate(el=>{
        const r=el.getBoundingClientRect();
        const x=r.left+r.width/2,y=r.top+r.height/2;
        const target=document.elementFromPoint(x,y);
        return {x,y,enabled:!el.disabled,inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight,
          hittable:!!target&&el.contains(target),target:target?.id||target?.className,rect:r.toJSON()};
      });
      assert.ok(hit.enabled&&hit.inside&&hit.hittable,JSON.stringify(hit));
      await page.touchscreen.tap(hit.x,hit.y);
      await page.waitForFunction(()=>window.BlazingBattlePause?.isPaused()===true);
      await page.locator('#bbBattlePause.active').waitFor({state:'visible'});
    };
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
    const scene = page.locator('#menuScreen > .bb-ember-scene');
    assert.equal(await scene.count(),1);
    assert.equal(await scene.locator('.bb-ember-leaf').count(),6);
    assert.equal(await scene.locator('.bb-ember-branch').count(),2);
    assert.equal(await scene.getAttribute('aria-hidden'),'true');
    assert.equal(await scene.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    assert.match(await home.locator('.bb-cinematic-wordmark').getAttribute('src'), /obsidian-ember/);
    assert.equal(await page.evaluate(()=>window.BB_BUILD_META.version),'v0.10.3');
    assert.equal(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches),true);
    assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),10,'mobile cinematic animation budget');
    assert.equal(await scene.evaluate(el=>getComputedStyle(el).backgroundImage),'none','no duplicate full-screen background');
    assert.ok(await scene.evaluate(el=>[...el.children].every(node=>getComputedStyle(node).mixBlendMode==='normal')),'no blend surfaces');
    assert.ok(await scene.locator('.bb-ember-mist-a').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('radial-gradient')),'cheap mist layer is actually applied');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),0);
    assert.equal(await scene.locator('.bb-ember-leaf').first().isVisible(),false);
    await capture('reduced-motion');
    await page.emulateMedia({reducedMotion:'no-preference'});
    // Normal campaign menus must not expose the QA-only map selector.
    assert.equal(await page.locator('[data-qa-arena]').count(), 0);
    assert.equal(await page.locator('#bbHomeDisplay').count(),0);
    assert.equal(await page.locator('[data-mode=road],[data-mode=castle]').count(),0);
    // V0.9: the Home layout is native landscape, with the same route buttons.
    assert.equal(await page.locator('html[data-bb-v09-shell]').count(), 1);
    for (const size of [{width:667,height:320},{width:844,height:390},{width:932,height:430}]) {
      await page.setViewportSize(size);
      await page.waitForFunction(({width,height}) =>
        parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-width')) === width &&
        parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height')) === height, size);
      await page.evaluate(() => {
        for(const [edge,n] of [['left',47],['right',47],['bottom',21]]) document.documentElement.style.setProperty('--wide-safe-'+edge,n+'px');
      });
      await page.waitForFunction(()=>{const img=document.querySelector('.bb-cinematic-wordmark');return img?.complete&&img.naturalWidth>0});
      const hub = await home.evaluate(root => {
        const menu = root.querySelector('.bb-home-v4-dock');
        const buttons = [...menu.querySelectorAll('[data-nav]')];
        const rect = el => el.getBoundingClientRect().toJSON();
        return {viewport:[innerWidth,innerHeight], deck:rect(menu), logo:rect(root.querySelector('.bb-main-logo-slot')), hud:rect(root.querySelector('.bb-home-v5-hud')),
          bg:getComputedStyle(document.getElementById('menuScreen'),'::before').backgroundImage,wordmark:root.querySelector('.bb-cinematic-wordmark')?.getAttribute('alt'),
          controls:buttons.map(el=>({id:el.dataset.nav, label:el.querySelector('.bb-home-v4-sr')?.textContent,
            labelWidth:el.querySelector('.bb-home-v4-sr')?.getBoundingClientRect().width, labelRect:rect(el.querySelector('.bb-home-v4-sr')), art:getComputedStyle(el).backgroundImage, rect:rect(el)}))};
      });
      assert.ok(hub.logo.top>=hub.hud.bottom-1 && hub.logo.bottom<=hub.deck.top-3,JSON.stringify({size,hub}));
      assert.match(hub.bg, /obsidian-ember-sanctuary\.webp/);
      assert.equal(hub.wordmark,'Blazing Battle');
      assert.ok(hub.logo.width<=hub.viewport[0]*.58,'cinematic logo leaves side breathing room');
      assert.deepEqual(hub.controls.map(c=>c.id), ['battle','summon','units','forge']);
      assert.equal(new Set(hub.controls.map(c=>Math.round(c.rect.top))).size,1,'single horizontal destination deck');
      assert.equal(new Set(hub.controls.map(c=>c.art)).size,4,'distinct destination art');
      assert.ok(hub.controls.every(c=>c.art.includes('url(')),'all destinations use existing artwork');
      for(const c of hub.controls) {
        assert.ok(c.rect.width>=44&&c.rect.height>=44&&c.labelWidth>20&&c.label, JSON.stringify({size,c}));
        assert.ok(c.labelRect.right<=c.rect.right-19,JSON.stringify({size,c}));
        assert.ok(c.rect.left>=47&&c.rect.right<=hub.viewport[0]-47+1&&c.rect.bottom<=hub.viewport[1]-21+1, JSON.stringify({size,c}));
      }
      for(const [i,a] of hub.controls.entries()) for(const b of hub.controls.slice(i+1)) {
        assert.ok(a.rect.right<=b.rect.left+1||b.rect.right<=a.rect.left+1||a.rect.bottom<=b.rect.top+1||b.rect.bottom<=a.rect.top+1, JSON.stringify({size,a,b}));
      }
      await capture('v09-home-'+size.width+'x'+size.height);
    }
    await page.evaluate(()=>['left','right','bottom'].forEach(edge=>document.documentElement.style.removeProperty('--wide-safe-'+edge)));
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height'))===390);
    await tap('#bbHomeApproved [data-util="settings"]');
    assert.equal(await scene.locator('.bb-ember-branch').first().evaluate(el=>getComputedStyle(el).animationPlayState),'paused','pause atmosphere under settings modal');
    const fullscreen = await page.evaluate(() => document.fullscreenEnabled === true && !!document.documentElement.requestFullscreen);
    const displayToggle=page.locator('#bbWidescreenSettings [data-display-toggle]');
    if(fullscreen){
      await displayToggle.tap();
      await page.waitForFunction(()=>document.fullscreenElement || document.querySelector('#bbDisplayStatus').textContent.includes('unavailable'));
      if(await page.evaluate(()=>Boolean(document.fullscreenElement)))await displayToggle.tap();
    }else{
      assert.equal(await displayToggle.isVisible(),false);
      assert.match(await page.locator('#bbDisplayStatus').innerText(),/unavailable/);
    }
    await tap('#bbWidescreenSettings .collectionBack');
    for (const supported of [false, true]) {
      await page.evaluate(supported => {
        Object.defineProperty(document, 'fullscreenEnabled', {configurable: true, value: supported});
        document.documentElement.requestFullscreen = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'));
      }, supported);
      await tap('#bbHomeApproved [data-util="settings"]');
      if(supported){
        await displayToggle.tap();
        await page.waitForFunction(()=>document.querySelector('#bbDisplayStatus').textContent.includes('Your display has not changed'));
      }else assert.equal(await displayToggle.isVisible(),false);
      assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false);
      assert.equal(await page.locator('html[data-bb-immersive]').count(),0);
      await tap('#bbWidescreenSettings .collectionBack');
    }
    await page.evaluate(() => {
      delete document.fullscreenEnabled;
      delete document.documentElement.requestFullscreen;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => matchMedia('(orientation: portrait)').matches);
    await page.locator('#bbLandscapeRotate').waitFor({state:'visible'});
    await page.setViewportSize({ width: 667, height: 375 });
    await page.locator('#bbLandscapeRotate').waitFor({state:'hidden'});
    await page.waitForFunction(() => parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height')) === 375);

    await tap('#bbHomeApproved [data-nav="summon"]').catch(async error => {
      console.error(await home.evaluate(el => ({width: innerWidth, height: innerHeight, vv: [visualViewport.width, visualViewport.height, visualViewport.scale, visualViewport.offsetLeft, visualViewport.offsetTop], home: el.getBoundingClientRect().toJSON(), button: el.querySelector('[data-nav="summon"]').getBoundingClientRect().toJSON(), dock: el.querySelector('.bb-home-v4-dock').getBoundingClientRect().toJSON()})));
      await capture('rotation-failure');
      throw error;
    });
    await page.locator('#summonScreen.active #singleSummonBtn').waitFor({ state: 'visible' });
    for(const size of [{width:667,height:320},{width:844,height:390},{width:932,height:430}]){
      await page.setViewportSize(size);
      await page.waitForFunction(({width,height})=>parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-width'))===width && parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height'))===height,size);
      const geometry=await page.locator('#summonScreen .summonShopShell').evaluate(el=>{
        const rect=s=>el.querySelector(s).getBoundingClientRect().toJSON();
        return {shell:el.getBoundingClientRect().toJSON(),tabs:rect('.bb-banner-switcher'),art:rect('.bb-legacy-banner'),controls:rect('.bb-wide-summon-controls'),single:rect('#singleSummonBtn'),ten:rect('#multiSummonBtn'),scroll:[el.scrollHeight,el.clientHeight]};
      });
      assert.ok(geometry.shell.height<=size.height+1 && geometry.scroll[0]<=geometry.scroll[1]+1, JSON.stringify({size,geometry}));
      assert.ok(geometry.tabs.bottom<=geometry.art.top+1 && geometry.art.right<=geometry.controls.left+1 && geometry.art.height>100,JSON.stringify({size,geometry}));
      for(const button of [geometry.single,geometry.ten])assert.ok(button.height>=44 && button.bottom<=geometry.controls.bottom+1 && button.right<=geometry.controls.right+1,JSON.stringify({size,geometry}));
      await capture('summon-'+size.width+'x'+size.height);
    }
    await tap('.bb-banner-tab[data-banner="treasury"]');
    await page.locator('#treasurySummonOne').waitFor({state:'visible'});
    await page.locator('#singleSummonBtn').waitFor({state:'hidden'});
    const treasuryLayout=await page.locator('.bb-wide-summon-controls').evaluate(el=>({pane:el.getBoundingClientRect().toJSON(),buttons:[...el.querySelectorAll('.bb-treasury-actions button')].map(b=>b.getBoundingClientRect().toJSON()),roster:el.querySelector('.bb-treasury-roster').getBoundingClientRect().toJSON()}));
    for(const b of treasuryLayout.buttons) assert.ok(b.left>=treasuryLayout.pane.left-1 && b.right<=treasuryLayout.pane.right+1 && b.bottom<=treasuryLayout.roster.top+1 && b.height>=44, JSON.stringify(treasuryLayout));
    await capture('treasury');
    await tap('.bb-banner-tab[data-banner="itachi"]');
    await page.locator('.bb-itachi-dev-summon').waitFor({state:'visible'});
    await page.locator('#treasurySummonOne').waitFor({state:'hidden'});
    await capture('summon-itachi');
    await tap('.bb-banner-tab[data-banner="legacy"]');
    await page.locator('#singleSummonBtn').waitFor({state:'visible'});
    await page.setViewportSize({width:667,height:375});
    await page.waitForFunction(()=>parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height'))===375);
    const secondary=await page.locator('.bb-summon-secondary').evaluate(el=>({forge:el.querySelector('#summonForgeBtn').getBoundingClientRect().toJSON(),details:el.querySelector('.bb-banner-details').getBoundingClientRect().toJSON()}));
    assert.ok(Math.abs(secondary.forge.top-secondary.details.top)<=1 && secondary.details.right<=secondary.forge.left+1,JSON.stringify(secondary));
    assert.equal(await page.locator('#multiSummonBtn em').isVisible(),false,'legacy pull ribbon must not cover the secondary actions');
    await capture('summon');
    const embers = await page.evaluate(() => window.BlazingEconomy.emberBalance());
    await tap('#singleSummonBtn');
    await page.locator('#summonPullScreen.active #bbSkipReveal').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#pullScene .summonShopHeader').evaluate(el=>getComputedStyle(el).backgroundImage),'none','no full-width reveal header shade');

    await page.waitForFunction(()=>document.querySelector('#pullScene[data-bb-reveal-stage="circle-slow"],#pullScene[data-bb-special-reveal="itachi"]'),null,{timeout:15000});
    const centers=await page.locator('#pullScene').evaluate(scene=>{
      const center=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
      return ['.bb-portal-stage-vfx','.bb-portal-charge-vfx','.bb-card-stage-vfx'].map(s=>center(scene.querySelector(s)));
    });
    for(const point of centers)assert.ok(Math.hypot(point[0]-centers[0][0],point[1]-centers[0][1])<=2,JSON.stringify(centers));
    await page.waitForFunction(() => document.querySelector('#pullScene.phase-reveal, #pullScene[data-bb-reveal-stage="done"]'), null, {timeout:15000});
    await page.locator('#pullScene[data-bb-reveal-stage="done"]').waitFor({state:'visible',timeout:20000});
    await page.locator('#pullCardWrap').evaluate(el=>Promise.all(el.getAnimations().filter(a=>a.transitionProperty==='translate').map(a=>a.finished)));
    for(const size of [{width:667,height:320},{width:844,height:390},{width:932,height:430},{width:667,height:375}]){
      await page.setViewportSize(size);
      await page.waitForFunction(h=>parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height'))===h,size.height);
      const reveal=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON();
        return {card:rect('#pullCardWrap'),actions:rect('#bbRevealActions'),skip:rect('#bbSkipReveal'),scene:rect('#pullScene')};
      });
      const {card,actions,skip,scene}=reveal;
      assert.ok(card.height>100 && card.top>=skip.bottom-1 && card.right<actions.left && actions.height>=44 && actions.right<=size.width+1 && Math.max(card.bottom,actions.bottom,scene.bottom)<=size.height+1,JSON.stringify({size,reveal}));
      await capture('reveal-'+size.width+'x'+size.height);
    }
    await capture('reveal');
    await tap('#bbSkipReveal');
    await page.locator('#pullResultsPanel.active .pullCard').waitFor({ state: 'visible' });
    const checkResultFooters = async () => {
      const bounds = await page.locator('#pullResultsGrid .pullCard').evaluateAll(cards=>cards.map(card=>{
        const names = ['.rarity','.charName','.bb-pull-progress'];
        return {card:card.getBoundingClientRect().toJSON(),parts:names.map(name=>{
          const el=card.querySelector(name);
          return {name,rect:el.getBoundingClientRect().toJSON(),scroll:el.scrollHeight,client:el.clientHeight};
        })};
      }));
      for(const {card,parts} of bounds) for(const [i,part] of parts.entries()){
        assert.ok(part.rect.height>0 && part.scroll<=part.client+1 && part.rect.bottom<=card.bottom+1,JSON.stringify({card,parts}));
        if(i)assert.ok(parts[i-1].rect.bottom<=part.rect.top+1,JSON.stringify({card,parts}));
      }
    };
    await checkResultFooters();
    const singleResult=await page.locator('#pullResultsGrid').evaluate(grid=>{const card=grid.querySelector('.pullCard').getBoundingClientRect(),r=grid.getBoundingClientRect();return {cardCenter:(card.left+card.right)/2,gridCenter:(r.left+r.right)/2}});
    assert.ok(Math.abs(singleResult.cardCenter-singleResult.gridCenter)<=2,JSON.stringify(singleResult));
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
    await checkResultFooters();
    const resultBounds=await page.locator('#pullScene').evaluate(el=>({scene:el.getBoundingClientRect().toJSON(),back:el.querySelector('#returnToSummonsBtn').getBoundingClientRect().toJSON(),viewport:innerHeight}));
    assert.ok(resultBounds.scene.height<=resultBounds.viewport+1 && resultBounds.back.bottom<=resultBounds.viewport+1 && resultBounds.back.height>=44,JSON.stringify(resultBounds));
    await capture('ten-pull');
    const owned = await page.evaluate(() => window.BlazingCollection.load().owned);
    assert.ok(owned.length > 3);
    await tap('#returnToSummonsBtn');
    assert.equal(await scene.isVisible(),false,'atmospheric scene hidden outside Home');
    await tap('#summonBackBtn');
    await waitHome();

    await tap('#bbHomeApproved [data-nav="units"]');
    await page.locator('#bbInventory .bb-inventory-grid').waitFor({state:'visible'});
    await capture('collection');
    assert.equal(await page.locator('#bbInventory .bb-inventory-actions button').first().evaluate(el=>el.getBoundingClientRect().height >= 44), true, 'inventory action is touch-sized');
    await page.locator('#bbInventory .bb-fighter-item').first().tap();
    await page.locator('#bbUnitDetails .bbud-shell').waitFor({state:'visible'});
    await capture('details');
    const detail = await page.locator('#bbUnitDetails .bbud-shell').evaluate(el=>({art:el.querySelector('.bbud-hero').getBoundingClientRect().toJSON(),panel:el.querySelector('.bbud-panels').getBoundingClientRect().toJSON()}));
    assert.ok(detail.art.right<=detail.panel.left+1 && detail.panel.height>80, JSON.stringify(detail));
    await tap('#bbUnitDetails [data-action="back"]');
    await page.getByRole('button', { name: 'EDIT TEAM', exact: true }).tap();
    await page.locator('#teamScreen .teamBody').waitFor({ state: 'visible' });
    await page.locator('#bbNavTransition.is-running').waitFor({state:'hidden'});
    const formation = await page.locator('#teamSlots').evaluate(el=>[...el.querySelectorAll('.bb-team-pair')].map(pair=>[...pair.querySelectorAll('.teamSlot')].map(slot=>slot.getBoundingClientRect().toJSON())));
    assert.equal(formation.length,3);
    for(const [front,partner] of formation) assert.ok(front.right<=partner.left+1 && front.height>=44 && partner.height>=44,JSON.stringify({front,partner}));
    const candidateRects = await page.locator('#teamCandidates .teamCandidate').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
    for(let i=0;i<candidateRects.length;i++) for(let j=i+1;j<candidateRects.length;j++){
      const a=candidateRects[i],b=candidateRects[j];
      assert.ok(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1,'roster cards must not overlap');
    }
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
    // Exercise all six portrait slots after verifying the original save round-trips.
    await page.evaluate(() => {
      const pairedTeam = ['Sub-Zero', 'Itachi', 'Lebee', 'Senku', 'Tyler', 'Crimson'];
      pairedTeam.forEach(unit => window.BlazingCollection.unlock(unit));
      localStorage.setItem(eval('TEAM_STORAGE_KEY'), JSON.stringify(pairedTeam));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitHome();
    await page.setViewportSize({ width: 932, height: 430 });

    await tap('#bbHomeApproved [data-nav="battle"]');
    await capture('battle-select');
    assert.equal(await page.locator('[data-mode=road],[data-mode=castle]').count(),0);
    assert.ok(await page.locator('[data-landscape-arena]').isVisible());
    await tap('#bbHomeApproved [data-close-battle]');
    // Retained engine tests are internal only; the landscape Battle menu now
    // routes exclusively to the native map catalog.
    await page.evaluate(()=>window.BlazingBattleEntry.startRoad());
    await page.waitForFunction(() => eval('S.bbRunMode==="road"') && !window.BlazingRoadCamera?.isCombatLocked?.() && eval('S.phase==="player"'), null, {timeout: 45000}).catch(async error => {
      console.error(await page.evaluate(() => ({mode: eval('S.bbRunMode'), phase: eval('S.phase'), camera: window.BlazingRoadCamera?.snapshot?.(), view: document.querySelector('#battleScreen')?.className, rect: document.querySelector('#game')?.getBoundingClientRect().toJSON(), height: document.documentElement.style.getPropertyValue('--bb-wide-height')})));
      throw error;
    });
    assert.equal(await scene.isVisible(),false,'Home atmosphere is hidden during combat');
    assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),0,'Home animation must not run during battle');
    const dock = page.locator('#bbBattleDock');
    const jutsu = dock.getByRole('button', { name: 'Jutsu', exact: true });
    await dock.locator('.bb-dock-unit.active').waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const reserveArt = document.querySelectorAll('.bb-reserve-portrait:not([hidden]) img');
      return reserveArt.length === 3 && [...reserveArt].every(img => img.complete && img.naturalWidth);
    });
    for (const viewport of [{ width: 667, height: 320 }, { width: 844, height: 390 }, { width: 932, height: 430 }]) {
      await page.setViewportSize(viewport);
      // Emulated mobile viewports have no hardware notch. Exercise the safe-area layout with insets.
      await page.evaluate(() => {
        for (const [edge, value] of [['left', '47px'], ['right', '47px'], ['bottom', '21px']]) {
          document.documentElement.style.setProperty('--wide-safe-' + edge, value);
        }
      });
      await page.waitForFunction(height => parseFloat(document.documentElement.style.getPropertyValue('--bb-wide-height')) === height, viewport.height);
      const layout = await dock.evaluate(el => {
        const rect = node => node.getBoundingClientRect().toJSON();
        return {
          viewport: [innerWidth, visualViewport.height],
          scroll: [document.scrollingElement.scrollWidth, document.scrollingElement.scrollHeight],
          hp: rect(el.querySelector('.bb-team-health')),
          dock: rect(el), field: rect(document.querySelector('#bbBattleField')),
          arena: rect(document.querySelector('#game')),
          pairs: [...el.querySelectorAll('.bb-dock-unit')].map(rect),
          reserves: [...el.querySelectorAll('.bb-reserve-portrait:not([hidden]) img')].filter(img => img.complete && img.naturalWidth).length,
          jutsu: rect(el.querySelector('.bb-worn-jutsu')),
          pause: rect(el.querySelector('#bbBattlePauseButton')),
        };
      });
      assert.equal(layout.pairs.length, 3);
      assert.equal(layout.reserves, 3, 'each team pair displays its reserve portrait');
      assert.ok(layout.pairs.every((pair, i) => pair.height >= 44 && pair.y === layout.pairs[0].y
        && pair.bottom <= layout.dock.bottom && pair.x >= (layout.pairs[i - 1]?.right ?? 0)));
      assert.ok(layout.jutsu.x >= layout.pairs[2].right && layout.jutsu.width >= 44 && layout.jutsu.height >= 44);
      assert.ok(layout.jutsu.right <= layout.viewport[0] && layout.jutsu.bottom <= layout.viewport[1]);
      assert.ok(layout.pause.y >= 0 && layout.pause.bottom <= layout.dock.y);
      assert.ok(layout.dock.left >= 47 && layout.dock.right <= layout.viewport[0] - 47);
      assert.ok(layout.dock.bottom <= layout.viewport[1] - 21);
      assert.ok(layout.field.bottom <= layout.dock.top + 1 && layout.dock.bottom <= layout.viewport[1]);
      const v2Height = Math.max(76, Math.min(142, (viewport.height - 6 - 21) / 5));
      const v2Gutter = Math.max(15, Math.min(35, viewport.width * .03));
      const v2Jutsu = Math.max(48, Math.min(91, v2Height - 14));
      const v2Hp = (layout.dock.width - 2 * v2Gutter - 14 - v2Jutsu) / 4;
      assert.ok(layout.dock.height / v2Height >= .85 && layout.dock.height / v2Height <= .90);
      assert.ok(layout.hp.width / v2Hp >= 1.20 && layout.hp.width / v2Hp <= 1.26);
      assert.ok(Math.abs(layout.arena.width / layout.arena.height - 2 / 3) < .01);
      assert.ok(layout.scroll[0] <= layout.viewport[0] && layout.scroll[1] <= layout.viewport[1]);
    }
    await page.evaluate(() => {
      for (const edge of ['left', 'right', 'bottom']) document.documentElement.style.removeProperty('--wide-safe-' + edge);
    });
    const live = await dock.evaluate(el => {
      const s = eval('S');
      const counts = s.pairs.map(pair => pair.units.find(unit => unit !== eval('front')(pair)));
      const snapshot = window.BlazingRoadTurns.snapshot({ limit: 5 });
      const queue = [...el.querySelectorAll('.bb-turn-chip')];
      return {
        fronts: [...el.querySelectorAll('.bb-chakra-count')].map(node => node.textContent),
        liveFronts: s.pairs.map(pair => { const unit = eval('front')(pair); return unit.chakra + '/' + unit.maxChakra; }),
        reserves: [...el.querySelectorAll('.bb-reserve-chakra')].map(node => node.textContent),
        liveReserves: counts.map(unit => unit.chakra + '/' + unit.maxChakra),
        phase: el.querySelector('.bb-turn-label').textContent, livePhase: snapshot.phase.label,
        order: queue.map(node => node.dataset.bbTurnId), liveOrder: snapshot.queue.map(item => String(item.id)),
        enemyMarkers: queue.map(node => getComputedStyle(node, '::before').content !== 'none'),
        enemyStates: snapshot.queue.map(item => item.kind === 'enemy'),
        friendlySubZero: [...el.querySelectorAll('.bb-turn-chip.pair em')].some(node => node.textContent === 'Sub-Zero'),
      };
    });
    assert.deepEqual(live.fronts, live.liveFronts);
    assert.deepEqual(live.reserves, live.liveReserves);
    assert.deepEqual(live.order, live.liveOrder);
    assert.equal(live.phase, live.livePhase);
    assert.ok(live.friendlySubZero);
    assert.ok(live.enemyStates.includes(true));
    assert.deepEqual(live.enemyMarkers, live.enemyStates);
    const health = await page.evaluate(() => {
      const unit = eval('front(S.ready.ref)');
      const before = window.BlazingRoadSharedHp.snapshot();
      window.BlazingCombatRuntime.applyDamage(unit, 60);
      const after = window.BlazingRoadSharedHp.snapshot();
      window.BlazingBattleDock.sync();
      return {
        before: before.hp, after: after.hp, max: after.maxHp,
        width: document.querySelector('#bbTeamHealthFill').getBoundingClientRect().width,
      };
    });
    assert.ok(health.after < health.before, 'shared road HP dropped');
    const hpFill = dock.locator('#bbTeamHealthFill');
    await hpFill.evaluate(fill => Promise.all(fill.getAnimations().map(animation => animation.finished)));
    assert.equal(await hpFill.evaluate(fill => fill.getBoundingClientRect().width), health.width);
    assert.ok(await hpFill.evaluate((fill, expected) => {
      const inset = parseFloat(getComputedStyle(fill).clipPath.match(/[\d.]+%/)?.[0]);
      return Math.abs(inset - expected) < .01;
    }, 100 * (1 - health.after / health.max)));
    assert.equal(Number(await dock.getByRole('progressbar', { name: 'Team health' }).getAttribute('aria-valuenow')), health.after);
    const active = dock.locator('.bb-dock-unit.active');
    const startingChakra = await page.evaluate(() => {
      const unit = eval('front(S.ready.ref)');
      const starting = unit.chakra;
      unit.chakra = 0;
      return starting;
    });
    await page.waitForFunction(() => document.querySelector('.bb-worn-jutsu').disabled && document.querySelector('.bb-dock-unit.active .bb-chakra-count').textContent.startsWith('0/'));
    await page.evaluate(() => { const unit = eval('front(S.ready.ref)'); unit.chakra = unit.maxChakra; });
    await page.waitForFunction(() => !document.querySelector('.bb-worn-jutsu').disabled && document.querySelector('.bb-dock-unit.active').dataset.chakraChange === 'gain');
    await jutsu.tap();
    await page.waitForFunction(() => eval('S.action') === 'jutsu' && document.querySelector('.bb-worn-jutsu').getAttribute('aria-pressed') === 'true');
    await capture('road-jutsu');
    await jutsu.tap();
    await page.waitForFunction(() => eval('S.action') === 'normal');
    await page.evaluate(value => { eval('front(S.ready.ref)').chakra = value; }, startingChakra);
    const reserveName = await page.evaluate(() => {
      const pair = eval('S.ready.ref');
      return pair.units.find(unit => unit !== eval('front')(pair)).name;
    });
    assert.equal(await active.getAttribute('data-bb-can-swap'),'');
    await active.locator('.bb-reserve-portrait img').tap();
    assert.equal(await active.getAttribute('data-bb-swap-confirmed'),'true');
    await page.waitForFunction(name => eval('front(S.ready.ref).name') === name && document.querySelector('.bb-dock-unit.active small').textContent === name, reserveName);
    const swapped = await dock.evaluate(el => {
      const snapshot = window.BlazingRoadTurns.snapshot({ limit: 5 });
      return {
        order: snapshot.queue.map(item => String(item.id)),
        queueName: snapshot.current.name,
        chipName: el.querySelector('.bb-turn-chip.current em').textContent,
      };
    });
    assert.deepEqual(swapped.order, live.order);
    assert.equal(swapped.queueName, reserveName);
    assert.equal(swapped.chipName, reserveName);
    await capture('road');
    await tapPause();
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
    // Advance the live Road order past any remaining player turns to exercise a hostile turn.
    await page.evaluate(() => {
      const state = eval('S');
      for (let i = 0; i < state.pairs.length; i++) {
        const actor = window.BlazingRoadTurns.sync();
        if (actor?.kind !== 'pair') break;
        state.ready = { kind: 'pair', ref: actor.ref, g: 100 };
        state.phase = 'player';
        window.BlazingRoadTurns.sync();
        state.ready = null;
        state.phase = 'charge';
        window.BlazingRoadTurns.sync();
      }
      window.BlazingBattleDock.sync();
    });
    const hostile = dock.locator('.bb-turn-chip.enemy.current');
    await hostile.waitFor({ state: 'visible' });
    assert.equal(await dock.locator('.bb-turn-label').innerText(), 'ENEMY TURN');
    assert.match(await hostile.getAttribute('aria-label'), /^Current turn: Enemy,/);
    assert.ok(await hostile.evaluate(node => getComputedStyle(node).backgroundImage.includes('turn_chip_enemy.png')));
    assert.equal(await hostile.evaluate(node => getComputedStyle(node).outlineStyle), 'solid');
    assert.equal(await jutsu.isDisabled(), true);
    await capture('road-enemy');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await hpFill.evaluate(fill => getComputedStyle(fill).transitionDuration), '0s');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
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
    assert.equal(await scene.evaluate(el=>el.getAnimations({subtree:true}).length),10,'menu atmosphere resumes after combat');
    await tap('#bbHomeApproved [data-nav="forge"]');
    await page.locator('#resonanceScreen.active .forgeBody').waitFor({state:'visible'});
    await capture('forge');
    await tap('#forgeBack');
    await waitHome();
    await tap('#bbHomeApproved [data-nav="battle"]');
    await tap('#bbHomeApproved [data-close-battle]');
    await page.evaluate(()=>window.BlazingBattleEntry.startCastle());
    await page.waitForFunction(() => eval('S.bbRunMode==="castle"') && document.querySelector('#battleScreen.visible'));
    await capture('castle');
    await tapPause();
    await tap('[data-pause-action="exit"]');
    await waitHome();
    assert.deepEqual(errors, []);
    // The normal landscape Battle menu also opens the native map catalog.
    await tap('#bbHomeApproved [data-nav="battle"]');
    await tap('[data-landscape-arena]');
    await page.waitForURL(/\/ironveil-layered(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await page.locator('#bbArenaSelect [data-arena-map="moonveil"]').waitFor({state:'visible'});
    assert.equal(await page.locator('#bbArenaSelect [data-arena-map]').count(),16);
    await page.locator('.bb-arena-menu').tap();
    await page.waitForURL(/\/widescreen(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await waitHome();
    // Dedicated QA route opens the existing arena selector, not campaign mode.
    const qaPage = await context.newPage();
    await qaPage.goto(new URL('widescreen-qa.html', url).href, {waitUntil:'domcontentloaded'});
    await qaPage.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:45000});
    await qaPage.locator('#bbHomeProfileGate input').fill('Map QA');
    await qaPage.locator('#bbHomeProfileGate button').tap();
    await qaPage.locator('#bbHomeApproved [data-nav="summon"]').tap();
    await qaPage.locator('.bb-banner-tab[data-banner="treasury"]').tap();
    await qaPage.locator('#treasurySummonOne').tap();
    // Sample the transient flip in the same animation frame as its geometry.
    // Waiting for a stage then making a separate browser roundtrip can observe
    // the later resolve stage, where the flip and seal are intentionally hidden.
    const treasuryStage=await (await qaPage.waitForFunction(()=>{
      const scene=document.querySelector('#pullScene[data-bb-special-reveal="treasury"][data-bb-reveal-stage="flip"]');
      if(!scene)return null;
      const rect=s=>scene.querySelector(s)?.getBoundingClientRect().toJSON();
      const result={stage:rect('#pullTapArea'),flip:rect('.bb-treasury-flip'),seal:rect('.bb-treasury-seal')};
      return result.flip?.height>0&&result.seal?.height>0?result:null;
    },null,{timeout:15000})).jsonValue();
    for(const effect of [treasuryStage.flip,treasuryStage.seal])assert.ok(effect.height>0 && effect.top>=treasuryStage.stage.top-1 && effect.bottom<=treasuryStage.stage.bottom+1,JSON.stringify(treasuryStage));
    await qaPage.screenshot({path:'test-artifacts/widescreen-'+name+'-treasury-flip.png'});
    await qaPage.locator('#pullScene[data-bb-reveal-stage="resolve"]').waitFor({state:'visible'});
    assert.equal(await qaPage.locator('.bb-treasury-stage-vfx').isVisible(),false,'no blank-card atlas may overlap the actual front');
    assert.equal(await qaPage.locator('#pullCardWrap .bb-card-back').isVisible(),false,'standard card back must not appear at Treasury handoff');
    await qaPage.locator('#pullScene[data-bb-reveal-stage="done"]').waitFor({state:'visible'});
    await qaPage.locator('#nextPullBtn').tap();
    await qaPage.locator('#pullResultsPanel.active .pullCard').waitFor({state:'visible'});
    const treasuryResult=await qaPage.locator('#pullResultsGrid .pullCard.bb-treasury-card').evaluate(card=>{
      const image=card.querySelector('.resultTradingCard').getBoundingClientRect();
      return {ratio:image.width/image.height,card:card.getBoundingClientRect().toJSON(),name:card.querySelector('.charName').getBoundingClientRect().toJSON()};
    });
    assert.ok(Math.abs(treasuryResult.ratio-1.5)<.05 && treasuryResult.name.bottom<=treasuryResult.card.bottom+1,JSON.stringify(treasuryResult));
    await qaPage.locator('#returnToSummonsBtn').tap();
    await qaPage.locator('#summonBackBtn').tap();
    await qaPage.locator('#bbHomeApproved [data-nav="battle"]').tap();
    const mapEntry = qaPage.locator('[data-qa-arena]');
    await mapEntry.waitFor({state:'visible'});
    assert.ok(await mapEntry.evaluate(el => el.getBoundingClientRect().height>=44));
    await mapEntry.tap();
    await qaPage.waitForURL(/\/ironveil-qa(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await qaPage.locator('#bbArenaSelect [data-arena-map="moonveil"]').waitFor({state:'visible'});
    assert.deepEqual(await qaPage.locator('#bbArenaSelect [data-arena-map]').evaluateAll(els => els.map(el=>el.dataset.arenaMap)), [
      'ironveil','moonveil','ashline','crimson-beast-domain','valley-of-the-titans','devastation','iron-court','eclipse-of-the-dunes'
    ]);
    await qaPage.locator('#bbArenaSelect [data-arena-map="moonveil"]').tap();
    await qaPage.locator('[data-arena-map="moonveil"][aria-pressed="true"]').waitFor({state:'visible'});
    assert.equal(await qaPage.evaluate(()=>window.BlazingIronveil.selectedMap.id), 'moonveil');
    // The arena team editor uses the same landscape formation and roster
    // geometry as the full game, with the additional QA fighters.
    await qaPage.getByRole('button', {name:'Edit test team'}).tap();
    await qaPage.locator('#teamScreen .teamBody').waitFor({state:'visible'});
    await qaPage.locator('#bbNavTransition.is-running').waitFor({state:'hidden'});
    const qaFormation=await qaPage.locator('#teamSlots').evaluate(el=>[...el.querySelectorAll('.bb-team-pair')].map(pair=>[...pair.querySelectorAll('.teamSlot')].map(slot=>slot.getBoundingClientRect().toJSON())));
    assert.equal(qaFormation.length,3);
    for(const [front,partner] of qaFormation) assert.ok(front.right<=partner.left+1&&front.height>=44&&partner.height>=44,JSON.stringify({front,partner}));
    const qaCandidates=await qaPage.locator('#teamCandidates .teamCandidate').evaluateAll(els=>els.map(e=>({name:e.dataset.teamFighter,rect:e.getBoundingClientRect().toJSON()})));
    for(const name of ['Nio','Johnny Fore','Sadao Maou']) assert.ok(qaCandidates.some(unit=>unit.name===name),name+' must be available in arena QA');
    for(let i=0;i<qaCandidates.length;i++) for(let j=i+1;j<qaCandidates.length;j++){
      const a=qaCandidates[i].rect,b=qaCandidates[j].rect;
      assert.ok(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1,'arena roster cards must not overlap');
    }
    await qaPage.screenshot({path:'test-artifacts/widescreen-'+name+'-arena-team.png'});
    await qaPage.locator('#teamHomeBtn').tap();
    // The exact return route must preserve both the full-game QA account
    // and the arena's independently saved map across navigation.
    const qaReturn = qaPage.locator('.bb-arena-qa-menu');
    assert.ok(await qaReturn.isVisible());
    assert.equal(await qaReturn.getAttribute('href'), 'widescreen-qa.html');
    await qaReturn.tap();
    await qaPage.waitForURL(/\/widescreen-qa(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await qaPage.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:45000});
    await qaPage.locator('#bbHomeApproved .bb-home-v5-profile[aria-label="Player profile Map QA"]').waitFor({state:'visible'});
    await qaPage.locator('#bbHomeApproved [data-nav="battle"]').tap();
    await qaPage.locator('[data-qa-arena]').tap();
    await qaPage.waitForURL(/\/ironveil-qa(?:\.html)?$/,{waitUntil:'domcontentloaded'});
    await qaPage.locator('[data-arena-map="moonveil"][aria-pressed="true"]').waitFor({state:'visible'});
    assert.equal(await qaPage.evaluate(()=>window.BlazingIronveil.selectedMap.id), 'moonveil');
    await qaPage.close();
    console.log(`${name} widescreen journey PASS, fullscreen support=${fullscreen}`);
  } finally {
    await browser.close();
  }
}

