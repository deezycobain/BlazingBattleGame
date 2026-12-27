import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const {maps}=JSON.parse(await fs.readFile('assets/maps/experiments/cinematic-v5/manifest.json','utf8'));
await fs.mkdir('test-artifacts',{recursive:true});
const sample=page=>page.evaluate(async()=>{
  await new Promise(resolve=>setTimeout(resolve,500));
  const times=await new Promise(resolve=>{const a=[];function frame(t){a.push(t);if(t-a[0]<2000)requestAnimationFrame(frame);else resolve(a)}requestAnimationFrame(frame)});
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  return {fps:+((times.length-1)*1000/(times.at(-1)-times[0])).toFixed(1),p95:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1)};
});
for(const [name,engine] of Object.entries({chromium,webkit})){
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=v5-lighting',{waitUntil:'domcontentloaded'});
    for(const map of maps){
      await page.locator('[data-arena-map="'+map.id+'"]').tap({timeout:45000});
      await page.waitForFunction(id=>window.BlazingIronveil?.selectedMap.id===id&&window.BlazingIronveil?.snapshot().loadState==='flat'&&window.BlazingArenaLighting?.snapshot().ready,map.id,{timeout:45000});
      await page.waitForFunction(()=>document.querySelectorAll('#bbArenaSelect [data-arena-map]').length===16);
      assert.equal(await page.locator('#bbArenaSelect [data-arena-map]').count(),16);
      assert.deepEqual(await page.evaluate(()=>window.BlazingIronveil.walkBounds),map.walkBounds);
      assert.equal(await page.locator('#bbArenaLightToggle').isVisible(),true);
      const scene=await page.evaluate(()=>window.BlazingIronveil.snapshot());
      if(map.wide){const span=map.wide.width/map.wide.height*540;assert.equal(scene.flatMaster?.worldWidth,span);assert.equal(scene.lighting.worldLeft,(960-span)/2);assert.equal(scene.flatMaster.file,map.wide.file);}
      else assert.equal(scene.flatMaster,null);
    }
    // Tokyo's large shadow crosses the actual playable surface.
    await page.locator('[data-arena-map="tokyo-beyond"]').tap({timeout:45000});
    await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='tokyo-beyond'&&window.BlazingArenaLighting?.snapshot().ready);
    await page.locator('#bbArenaLightToggle').waitFor({state:'visible'});
    await page.locator('#bbArenaLightToggle').uncheck();
    assert.equal(await page.evaluate(()=>window.BlazingArenaLighting.snapshot().enabled),false);
    await page.locator('#bbArenaLightToggle').check();
    await page.locator('#bbIronveilStart').tap({timeout:45000});
    await page.waitForFunction(()=>eval('S.phase==="player"&&S.bbArenaEncounter?.plan.waves.length===3'),null,{timeout:60000});
    const state=await page.evaluate(()=>{
      const s=eval('S'),b=eval('BATTLE_BOUNDS');return {bounds:{...b},encounterBounds:window.BlazingIronveil.encounterBounds,actors:[...s.pairs,...s.enemies].map(a=>({x:a.x,y:a.y})),lit:window.BlazingArenaLighting.shadeAt(480,352),shadow:window.BlazingArenaLighting.shadeAt(770,432)};
    });
    assert.deepEqual(state.bounds,state.encounterBounds);
    assert.ok(state.bounds.left<30&&state.bounds.right>930,'Tokyo usable sides are wider than original floor');
    assert.ok(state.actors.every(a=>a.x>=state.bounds.left&&a.x<=state.bounds.right&&a.y>=state.bounds.top&&a.y<=state.bounds.bottom));
    assert.ok(state.lit<.2&&state.shadow>.8);
    // Move real pair roots for a deterministic visual cross-shadow comparison;
    // use the actual game sprites, renderer, projected shadows and HUD.
    await page.evaluate(()=>{const s=eval('S');s.pairs[0].x=480;s.pairs[0].y=340;s.pairs[1].x=770;s.pairs[1].y=420;});
    await page.waitForTimeout(700);
    await page.screenshot({path:'test-artifacts/ironveil-v5-tokyo-'+name+'-lighting-on.png'});
    const on=await sample(page);
    await page.evaluate(()=>window.BlazingArenaLighting.setEnabled(false));
    await page.screenshot({path:'test-artifacts/ironveil-v5-tokyo-'+name+'-lighting-off.png'});
    const off=await sample(page);
    await page.evaluate(()=>window.BlazingArenaLighting.setEnabled(true));
    console.log(name+' actual V5 arena frame pacing: '+JSON.stringify({on,off,cache:await page.evaluate(()=>window.BlazingArenaLighting.snapshot())}));
    if(!(on.fps>=28&&on.p95<=65&&on.fps>=off.fps*.8)) console.warn('QA performance warning: adaptive lighting missed the native arena pacing budget');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
