import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
import {assertCombatDepth} from './combat-depth-browser-contract.mjs';

const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:4174/';
const baseline=process.env.BB_PRECISION_BASELINE==='1';
const artifacts=process.env.BB_PRECISION_ARTIFACTS||'test-artifacts';
const maps=(process.env.BB_PRECISION_MAPS||'crimson-eclipse,void-citadel,ashline,absolute-zero,astral-sanctuary').split(',');
await fs.mkdir(artifacts,{recursive:true});

for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  await page.addInitScript(()=>{
   const map=new URLSearchParams(location.search).get('precisionMap');
   if(map)localStorage.setItem('bbArenaMap',map);
  });
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const map of maps){
   const url=new URL(base);
   url.searchParams.set('waves','2');
   url.searchParams.set('encounterSeed','combat-precision-v22');
   url.searchParams.set('precisionMap',map);
   await page.goto(url.href,{waitUntil:'domcontentloaded'});
   await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
   const profile=page.locator('#bbHomeProfileGate input');
   if(await profile.isVisible()){
    await profile.fill('Combat Preview');
    await page.locator('#bbHomeProfileGate button').tap();
   }
   await page.waitForFunction(()=>window.BlazingArenaLauncher);
   await page.evaluate(()=>window.BlazingArenaLauncher.open());
   await page.waitForFunction(id=>window.BlazingIronveil?.selectedMap.id===id&&window.BlazingArenaLighting.snapshot().ready,map,{timeout:60000});
   await page.getByRole('button',{name:'Start battle',exact:true}).tap();
   await page.waitForFunction(()=>eval('S.phase==="player"'),null,{timeout:60000});
   await page.waitForFunction(()=>document.querySelectorAll('.bb-dock-unit.active').length===1);
   if(!baseline){
    assert.equal(await page.evaluate(()=>window.BlazingPreview.qa),true);
    assert.ok(await page.locator('.bb-turn-chip.enemy .bb-turn-face :is(img,image)').count());
   }
   await page.screenshot({path:`${artifacts}/${baseline?'before':'after'}-${name}-${map}.png`});
   if(map==='astral-sanctuary'){
    const stats=await page.evaluate(async()=>{
     const windows=[];
     for(let pass=0;pass<3;pass++){
      const stamps=await new Promise(resolve=>{
       const times=[];
       function frame(time){
        times.push(time);
        if(time-times[0]>=2000)resolve(times);
        else requestAnimationFrame(frame);
       }
       requestAnimationFrame(frame);
      });
      const gaps=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
      windows.push([.5,.95].map(p=>+gaps[Math.ceil(gaps.length*p)-1].toFixed(1)));
     }
     return {windows,lighting:window.BlazingArenaLighting.snapshot(),shadows:window.BlazingArenaShadows.snapshot()};
    });
    console.log(name+' '+(baseline?'base':'updated')+' sunset FPS gaps '+JSON.stringify(stats));
   }
   if(baseline)continue;

   if(map==='astral-sanctuary'||map==='crimson-eclipse'){
    const samples=await page.evaluate(id=>{
     const runtime=window.BlazingArenaLighting;
     const zone=runtime.mapProfile({},id).zones[0];
     const {worldWidth,worldHeight,worldLeft}=runtime.snapshot();
     const [a,b]=zone.points;
     const x=worldLeft+(a[0]+b[0])/2*worldWidth,y=(a[1]+b[1])/2*worldHeight;
     return [runtime.zoneWeight(zone,x,y),runtime.zoneWeight(zone,x-6,y),runtime.zoneWeight(zone,worldLeft+worldWidth*.95,worldHeight*.42)];
    },map);
    assert.ok(samples[0]>0&&Math.abs(samples[0]-samples[1])<.2);
    assert.equal(samples[2],0);
   }

   if(map==='absolute-zero'){
    const result=await page.evaluate(()=>{
     const s=eval('S'),pair=s.pairs.find(p=>eval('front')(p).name==='Itachi'),unit=eval('front')(pair);
     const candidate=s.enemies.find(e=>e.hp>0);
     const make=(x,y)=>({...candidate,x,y,r:5,hp:999,maxHp:999,gauge:-9999});
     const p={x:350,y:365};
     const inRange=make(395,365),overlap=make(395,365),atEdge=make(455,365),outside=make(455.5,365);
     const saved=s.enemies;
     s.enemies=[inRange,overlap,atEdge,outside];
     const resolve=eval('resolvePlayerTargets');
     const area=resolve(p,unit,{shape:{type:'circle',r:100}},false,null,false);
     const beam=resolve(p,{name:'Nio'},{shape:{type:'rect',w:100,h:30,offset_x:50},nioBeamTarget:overlap},true,null,false);
     const cancelled=resolve(p,unit,{shape:{type:'circle',r:100}},true,null,true);
     s.enemies=saved;
     const a=window.BlazingArenaAnchors;
     const small=a.body(p,{sizeScale:.75}),large=a.body(p,{sizeScale:1.7});
     return {area:area.map(e=>[inRange,overlap,atEdge,outside].indexOf(e)),
      beam:beam[0]===overlap&&beam.length===1,cancelled:cancelled.length,
      ground:small.ground.y===large.ground.y&&small.ground.x===p.x,chest:large.chest.y<small.chest.y};
    });
    assert.deepEqual(result,{area:[0,1,2],beam:true,cancelled:0,ground:true,chest:true});
    if(await page.evaluate(()=>window.BB_BUILD_META?.version==='v0.11.23')){
     const depth=await assertCombatDepth(page);
     console.log(name+' shadow, ghost and overlapping body order '+JSON.stringify(depth));
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log(name+' combat precision map, targeting, grounding and QA checks passed');
 }finally{await browser.close()}
}
