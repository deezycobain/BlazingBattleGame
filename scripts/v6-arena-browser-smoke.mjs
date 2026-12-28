import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4174/').replace(/\/$/,'');
await fs.mkdir('test-artifacts',{recursive:true});
const pacing=page=>page.evaluate(async()=>{
  const times=await new Promise(resolve=>{const a=[];function frame(t){a.push(t);if(t-a[0]<1800)requestAnimationFrame(frame);else resolve(a)}requestAnimationFrame(frame)});
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  return {fps:+((times.length-1)*1000/(times.at(-1)-times[0])).toFixed(1),p95:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1)};
});
for(const [name,engine] of Object.entries({chromium,webkit})){
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=v6-lighting',{waitUntil:'domcontentloaded'});
    await page.locator('[data-arena-map="astral-sanctuary"]').tap({timeout:45000});
    await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='astral-sanctuary'&&window.BlazingIronveil?.snapshot().loadState==='flat'&&window.BlazingArenaLighting?.snapshot().ready,null,{timeout:45000});
    await page.locator('#bbArenaLightToggle').check();
    await page.locator('#bbIronveilStart').tap({timeout:45000});
    await page.waitForFunction(()=>eval('S.phase==="player"&&S.bbArenaEncounter?.plan.waves.length===3'),null,{timeout:60000});
    const state=await page.evaluate(()=>{
      const s=eval('S'),b=eval('BATTLE_BOUNDS'),light=window.BlazingArenaLighting;
      const actors=[...s.pairs,...s.enemies].map(a=>({x:a.x,y:a.y}));
      let cold=null,warm=null;
      for(let y=b.top+32;y<=b.bottom-32;y+=12)for(let x=b.left+70;x<=b.right-70;x+=12){
        const v=light.sunlightAt(x,y+12);
        if(v<.08&&!cold)cold={x,y};
        if(v>.9&&!warm)warm={x,y};
      }
      if(!cold||!warm)throw Error('No representative Astral floor samples');
      s.pairs[0].x=cold.x;s.pairs[0].y=cold.y;
      s.pairs[1].x=warm.x;s.pairs[1].y=warm.y;
      return {bounds:{...b},encounterBounds:window.BlazingIronveil.encounterBounds,actors,cold,warm};
    });
    assert.deepEqual(state.bounds,state.encounterBounds);
    assert.ok(state.bounds.bottom-state.bounds.top>=150&&state.bounds.left<30&&state.bounds.right>930);
    assert.ok(state.actors.every(a=>a.x>=state.bounds.left&&a.x<=state.bounds.right&&a.y>=state.bounds.top&&a.y<=state.bounds.bottom));
    await page.waitForFunction(()=>window.BlazingArenaLighting.snapshot().hits>0&&window.BlazingArenaLighting.snapshot().misses>0,null,{timeout:15000});
    await page.screenshot({path:'test-artifacts/astral-v6-'+name+'-lighting-on.png'});
    const on=await pacing(page);
    const cache=await page.evaluate(()=>window.BlazingArenaLighting.snapshot());
    assert.ok(cache.pixels<=3000000);
    await page.evaluate(()=>window.BlazingArenaLighting.setEnabled(false));
    await page.screenshot({path:'test-artifacts/astral-v6-'+name+'-lighting-off.png'});
    const off=await pacing(page);
    await page.evaluate(()=>window.BlazingArenaLighting.setEnabled(true));
    console.log(name+' actual Astral V6 frame pacing: '+JSON.stringify({on,off,cache}));
    if(!(on.fps>=28&&on.p95<=65&&on.fps>=off.fps*.8))console.warn('QA performance warning: V6 color grading missed the arena pacing budget');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
