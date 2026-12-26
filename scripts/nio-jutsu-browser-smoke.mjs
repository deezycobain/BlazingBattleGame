import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
await fs.mkdir('test-artifacts',{recursive:true});
for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 try{
  const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
  await context.addInitScript(()=>{window.__BB_ARENA_CLASSIC_FIXTURE=true});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/ironveil-qa.html',{waitUntil:'domcontentloaded'});
  await page.locator('[data-arena-map="ashline"]').tap({timeout:15000});
  await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='ashline');
  await page.locator('#bbIronveilStart').tap({timeout:15000});
  await page.waitForFunction(()=>eval('S.phase==="player"')&&window.BlazingIronveil.snapshot().loadState==='flat');
  await page.waitForFunction(()=>eval('NIO_CAST_FRAMES.length===6&&NIO_CAST_FRAMES.every(f=>f.complete&&f.naturalWidth===512&&f.naturalHeight===768)'));
  const config=await page.evaluate(()=>{
   eval('invalidateActions()');
   const s=eval('S'),pair=s.pairs.find(p=>p.units.some(u=>u.name==='Nio'));
   pair.active=pair.units.findIndex(u=>u.name==='Nio');
   const unit=pair.units[pair.active],def=eval('canonicalUnit("Nio")');
   const [near,other]=s.enemies,home={x:420,y:420};
   Object.assign(pair,home);
   for(const ally of s.pairs.filter(p=>p!==pair)){ally.x=80;ally.y=285}
   Object.assign(near,{x:570,y:400,hp:100000,maxHp:100000,defense:37});
   Object.assign(other,{x:610,y:398,hp:100000,maxHp:100000});
   for(const enemy of s.enemies.slice(2))Object.assign(enemy,{x:880,y:300,hp:100000,maxHp:100000});
   s.ready={kind:'pair',ref:pair};s.phase='player';s.action='jutsu';s.anim=null;
   unit.chakra=8;unit.rotation=0;window.BlazingBattleDock.sync();
   const isHit=eval('hits'),preview=eval('previewHits');
   s.action='normal';
   const basic=eval('attackProxy')(unit);
   const closeA={x:pair.x+30,y:pair.y,r:19},closeB={x:pair.x-30,y:pair.y,r:19},far={x:pair.x+100,y:pair.y,r:19};
   const basicGeometry=basic.shape.type==='circle'&&isHit(pair,basic,closeA)&&isHit(pair,basic,closeB)&&!isHit(pair,basic,far);
   s.action='jutsu';
   const proxy=eval('attackProxy')(unit);
   const autoAim=proxy.rotation===0;
   const lateralMiss=!isHit(pair,proxy,{x:pair.x+120,y:pair.y+95,r:19});
   const oldX=near.x,oldY=near.y;near.x=pair.x-130;near.y=pair.y-20;
   const leftProxy=eval('attackProxy')(unit);
   const mirrors=leftProxy.rotation===Math.PI&&preview(pair,leftProxy,near);
   near.x=oldX;near.y=oldY;
   const canvas=document.getElementById('game'),dock=document.getElementById('bbBattleDock');
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
   window.__nioJutsu={pair,unit,near,other,home,samples:[],frameDraws:new Set(),damageFloats:new Set(),
    expectedDamage:window.BlazingCombatRuntime.mitigatedDamage(unit.jutsuDamage,near.defense).damage,
    baseScale:canvas.getContext('2d').getTransform().a,canvasRect:rect(canvas),dockRect:rect(dock),
    bounds:{...eval('BATTLE_BOUNDS')}};
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(this.canvas.id==='game'&&image?.src?.includes('/nio/jutsu/frame_'))window.__nioJutsu.frameDraws.add(image.src.match(/frame_\d+\.png/)[0]);
    return draw.call(this,image,...args);
   };
   return {name:def.abilities.jutsu.name,cost:def.abilities.jutsu.cost,shape:def.combat.jutsu_shape,
    basicGeometry,autoAim,lateralMiss,mirrors,bothInRange:isHit(pair,proxy,near)&&isHit(pair,proxy,other),nearMarked:preview(pair,proxy,near),otherMarked:preview(pair,proxy,other)};
  });
  assert.deepEqual(config,{name:'Kamehameha',cost:4,shape:{type:'rect',w:220,h:64,offset_x:110},basicGeometry:true,autoAim:true,lateralMiss:true,mirrors:true,bothInRange:true,nearMarked:true,otherMarked:false},'horizontal rectangular preview singles out only the nearest legal target');
  const committed=await page.evaluate(()=>{
   eval('resolvePlayer()');
   const s=eval('S'),audit=window.__nioJutsu;
   function sample(){
    const fx=s.floaters.find(f=>f.kind==='nioEnergyBeam');
    if(!fx)return;
    const pos=s.anim?.positions?.Nio||audit.pair;
    const visual=window.BlazingNioBeam.sample(performance.now()-fx.start);
    const camera=window.BlazingIronveil.snapshot().camera;
    const scale=document.getElementById('game').getContext('2d').getTransform().a/audit.baseScale;
    const elapsed=performance.now()-fx.start,targetPose=s.anim?.positions?.[audit.near.name];
    for(const f of s.floaters)if(f.color==='#57e7ff'&&/^-[0-9]+$/.test(f.text||''))audit.damageFloats.add(f);
    audit.samples.push({elapsed,phase:visual.phase,pulse:visual.pulse,hitCount:fx.hitCount,hitTime:fx.lastImpactAt==null?null:fx.lastImpactAt-fx.start,
     horizontal:fx.from.y===fx.to.y&&fx.thrust.y===fx.from.y,zoom:camera?.zoom||1,scale,near:audit.near.hp,other:audit.other.hp,x:pos.x,y:pos.y,recoil:targetPose?Math.abs(targetPose.x-audit.near.x):0});
    requestAnimationFrame(sample);
   }
   // Driver can start on the next queued callback; wait for its descriptor below.
   function wait(){if(s.floaters.some(f=>f.kind==='nioEnergyBeam'))sample();else if(s.phase==='resolve')requestAnimationFrame(wait)}
   wait();
   return audit.unit.chakra;
  });
  assert.equal(committed,4,'Jutsu costs exactly four chakra at commit');
  await page.waitForFunction(()=>eval('S.floaters.some(f=>f.kind==="nioEnergyBeam"&&performance.now()-f.start>1020&&performance.now()-f.start<1500)'),undefined,{timeout:10000});
  await page.waitForFunction(()=>window.BlazingIronveil.snapshot().camera?.zoom>1.75);
  const during=await page.evaluate(()=>{
   const a=window.__nioJutsu,canvas=document.getElementById('game'),dock=document.getElementById('bbBattleDock');
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
   return {camera:window.BlazingIronveil.snapshot().camera,canvas:rect(canvas),dock:rect(dock),baseCanvas:a.canvasRect,baseDock:a.dockRect,scale:canvas.getContext('2d').getTransform().a/a.baseScale,bounds:eval('BATTLE_BOUNDS'),baseBounds:a.bounds};
  });
  assert.ok(during.camera.zoom>1.75,'close-up is substantial');
  assert.ok(Math.abs(during.scale-during.camera.zoom)<.04,'real canvas transform follows camera');
  assert.deepEqual(during.canvas,during.baseCanvas,'camera does not resize the gameplay surface');
  assert.deepEqual(during.dock,during.baseDock,'HUD does not zoom or move');
  assert.deepEqual(during.bounds,during.baseBounds,'playable world bounds unchanged');
  await page.screenshot({path:'test-artifacts/ironveil-nio-kamehameha-'+name+'.png'});
  await page.waitForFunction(()=>{const a=window.__nioJutsu;return a.near.hp<100000&&!eval('S.floaters.some(f=>f.kind==="nioEnergyBeam")')},undefined,{timeout:10000});
  await page.waitForFunction(()=>window.BlazingIronveil.snapshot().camera===null);
  const result=await page.evaluate(()=>{
   const a=window.__nioJutsu,s=eval('S');
   return {hits:a.near.hp,expectedDamage:a.expectedDamage,damageFloats:[...a.damageFloats].map(f=>Number(f.text.slice(1))),other:a.other.hp,far:s.enemies.slice(2).map(e=>e.hp),samples:a.samples,frames:[...a.frameDraws],scale:document.getElementById('game').getContext('2d').getTransform().a/a.baseScale,home:a.home,final:{x:a.pair.x,y:a.pair.y}};
  });
  assert.ok(result.hits<100000);
  assert.equal(result.other,100000,'second enemy within range must not be damaged');
  assert.ok(result.far.every(hp=>hp===100000),'neither can out-of-range enemies');
  const pulse=result.samples.filter(s=>s.phase==='hold').map(s=>s.pulse);
  assert.ok(pulse.length>5&&Math.max(...pulse)-Math.min(...pulse)>.35,'beam visibly pulses while held');
  assert.ok(result.samples.some(s=>s.phase==='charge'&&s.near===100000),'charge precedes damage');
  const damageSteps=[...new Set(result.samples.map(s=>s.near).filter(hp=>hp<100000))];
  assert.equal(damageSteps.length,4,'four independent HP reductions');
  assert.equal(100000-result.hits,result.expectedDamage,'four pulses preserve the original mitigated total');
  assert.equal(result.damageFloats.length,4,'four distinct floating damage labels');
  assert.equal(result.damageFloats.reduce((a,b)=>a+b,0),result.expectedDamage,'damage labels match actual HP loss');
  assert.ok(Math.max(...result.damageFloats)-Math.min(...result.damageFloats)<=1,'equal rounded quarters');
  for(let i=1;i<=4;i++){
   const beat=result.samples.filter(s=>s.hitCount===i);
   assert.ok(beat.length>0,'each pulse is sampled');
   assert.ok(beat.some(s=>Math.abs(s.hitTime-(900+(i-1)*205))<100),'impact aligns with visual beat');
   assert.ok(beat.some(s=>s.recoil>1),'target reacts to every pulse: '+JSON.stringify({browser:name,beat:i,samples:beat.map(s=>({elapsed:Math.round(s.elapsed),hitTime:Math.round(s.hitTime),recoil:s.recoil}))}));
  }
  assert.ok(result.samples.every(p=>p.horizontal),'beam axis remains horizontal during thrust and release');
  assert.ok(result.samples.every(p=>Math.abs(p.x-result.home.x)<2&&Math.abs(p.y-result.home.y)<2),'caster remains planted');
  assert.deepEqual(result.final,result.home);
  assert.ok(Math.abs(result.scale-1)<.001,'camera returns precisely to original scale');
  assert.ok(result.samples.some(s=>s.zoom<1.35)&&result.samples.some(s=>s.zoom>1.75),'camera visibly pushes in');
  assert.ok(result.samples.filter(s=>s.phase==='hold').some(s=>s.scale>1.75),'canvas actually zooms during hold');
  assert.ok(result.frames.includes('frame_05.png')&&result.frames.length>=3,'dedicated casting frames drew on real canvas');
  assert.deepEqual(errors,[]);
  console.log(name+' Nio Kamehameha single-target circle, one chakra cost, planted body animation, four HP ticks, four damage labels and recoils, exact original damage, camera and fixed HUD PASS');
 }finally{await browser.close()}
}

