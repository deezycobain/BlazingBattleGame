import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const report=[];
const failures=[];
const viewport={width:844,height:390};
await fs.mkdir('test-artifacts',{recursive:true});

// RAF pacing is a repeatable CI signal, not GPU display FPS or a physical
// iPhone thermal/latency benchmark. Compare against the same page with its
// decoration paused, and never let a poor baseline silently pass the gate.
async function sample(page){
  return page.evaluate(async ()=>{
    await new Promise(resolve=>setTimeout(resolve,600));
    const stamps=await new Promise(resolve=>{
      const times=[];
      function tick(t){
        times.push(t);
        if(t-times[0]<2500)requestAnimationFrame(tick);
        else resolve(times);
      }
      requestAnimationFrame(tick);
    });
    const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
    return {fps:+((stamps.length-1)*1000/(stamps.at(-1)-stamps[0])).toFixed(1),
      p95ms:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1),
      maxGapMs:+gaps.at(-1).toFixed(1),frames:gaps.length,
      over50ms:gaps.filter(gap=>gap>50).length};
  });
}

for(const [name,engine] of Object.entries({chromium,webkit})){
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport,isMobile:true,hasTouch:true});
    // Match the real first-login route. The legacy profile runtime auto-creates
    // Player when navigator.webdriver is true, which hides the input.
    await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/widescreen.html',{waitUntil:'domcontentloaded'});
    await page.locator('#bbHomeProfileGate input').fill('Performance QA');
    await page.locator('#bbHomeProfileGate button').tap();
    await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:45000});
    await page.locator('#bbNavTransition.is-running').waitFor({state:'hidden'});
    await page.waitForFunction(()=>{
      const image=document.querySelector('.bb-cinematic-wordmark');
      return image?.complete&&image.naturalWidth&&document.querySelector('.bb-ember-scene')?.getAnimations({subtree:true}).length===10;
    });
    // Decode the actual wallpaper ahead of the sampling window.
    await page.evaluate(async ()=>{
      const image=new Image();
      image.src='assets/ui/home/backgrounds/obsidian-ember-sanctuary.webp';
      await image.decode();
      await document.fonts.ready;
    });
    const menu=await sample(page);
    await page.evaluate(()=>document.documentElement.setAttribute('data-bb-menu-paused',''));
    await page.waitForFunction(()=>document.querySelector('.bb-ember-left').getAnimations().every(a=>a.playState==='paused'));
    const pausedMenu=await sample(page);
    await page.evaluate(()=>document.documentElement.removeAttribute('data-bb-menu-paused'));
    const resumedMenu=await sample(page);
    const activeMenuFps=(menu.fps+resumedMenu.fps)/2;

    // Actual native arena, current encounter director, not the old Road
    // test fixture. The sampled turn has live sprite/HUD/atmosphere rendering.
    await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=wave-regression',{waitUntil:'domcontentloaded'});
    await page.locator('[data-arena-map="crimson-beast-domain"]').tap({timeout:45000});
    await page.locator('#bbIronveilStart').tap({timeout:45000});
    await page.waitForFunction(()=>eval('S.phase==="player"&&S.bbArenaEncounter?.plan.waves.length===3'),null,{timeout:60000});
    await page.waitForFunction(()=>document.querySelectorAll('#bbBattleDock .bb-dock-unit.active').length===1);
    const arena=await sample(page);
    assert.equal(await page.locator('.bb-ember-scene').count(),0,'no cinematic Home layers in the arena');
    assert.deepEqual(errors,[]);
    const result={browser:name,viewport,menu,pausedMenu,resumedMenu,arena,activeMenuFps:+activeMenuFps.toFixed(1)};
    report.push(result);
    console.log('Landscape frame pacing: '+JSON.stringify(result));
    // ~30fps-class minimum (allow timing jitter), 60fps target. A 20% penalty
    // against the same-page paused baseline is also a regression signal.
    if(pausedMenu.fps<28)failures.push(name+': headless paused baseline below 28 FPS; device/runner investigation required');
    if(activeMenuFps<28||activeMenuFps<pausedMenu.fps*.8||Math.max(menu.p95ms,resumedMenu.p95ms)>65)
      failures.push(name+': cinematic menu missed pacing budget');
    if(arena.fps<28||arena.p95ms>65)failures.push(name+': live arena missed pacing budget');

    // Reproduce a transient sprite fetch failure in a fresh browser context.
    // Do not allow a failed readiness gate to strand the user on a black screen.
    const recovery=await browser.newPage({viewport,isMobile:true,hasTouch:true});
    await recovery.route('**/assets/characters/nio/idle/frame_01.png',route=>route.abort());
    await recovery.goto(base+'/ironveil-qa.html',{waitUntil:'domcontentloaded'});
    await recovery.locator('#bbIronveilStart').tap({timeout:45000});
    await recovery.locator('#bbIronveilStatus').filter({hasText:'Required battle art failed to load'}).waitFor({state:'visible',timeout:60000});
    assert.equal(await recovery.locator('#battleScreen.active').count(),0);
    assert.equal(await recovery.locator('#bbIronveilStart').textContent(),'Reload to retry');
    await recovery.unroute('**/assets/characters/nio/idle/frame_01.png');
    await Promise.all([recovery.waitForEvent('framenavigated', {predicate:frame=>frame===recovery.mainFrame()}),recovery.locator('#bbIronveilStart').tap()]);
    await recovery.locator('#bbIronveilStart').tap({timeout:45000});
    await recovery.waitForFunction(()=>eval('S.phase==="player"')&&document.querySelector('#battleScreen.visible'),null,{timeout:60000});
    console.log(name+' arena sprite failure recovery PASS: returned to launcher, reload, active player turn');
    await recovery.close();
  }catch(error){
    failures.push(name+': '+error.stack);
    console.error(name+' performance smoke failed',error);
  }finally{await browser.close();}
}
await fs.writeFile('test-artifacts/landscape-frame-pacing.json',JSON.stringify({report,failures},null,2));
assert.deepEqual(failures,[],'Landscape performance gate (headless RAF; real-device review still required)');
