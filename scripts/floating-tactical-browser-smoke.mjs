import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
await fs.mkdir('test-artifacts',{recursive:true});
for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=floating-v107',{waitUntil:'domcontentloaded'});
  await page.locator('#bbArenaSelect [data-arena-map]').first().waitFor();
  assert.equal(await page.locator('html[data-bb-floating-tactical]').count(),1);
  const launcherRect=await page.locator('#bbIronveilLauncher').evaluate(el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height,innerWidth,innerHeight]});
  assert.ok(Math.abs(launcherRect[0])<1&&Math.abs(launcherRect[1])<1&&launcherRect[2]>=launcherRect[4]-1&&launcherRect[3]>=launcherRect[5]-1,'launcher fills viewport');
  const picker=page.locator('#bbArenaSelect');
  await page.waitForFunction(()=>document.querySelector('#bbArenaSelect [data-wheel-centered]'));
  const wheel=await picker.evaluate(el=>({snap:getComputedStyle(el).scrollSnapType,mask:getComputedStyle(el).maskImage||getComputedStyle(el).webkitMaskImage,center:el.querySelector('[data-wheel-centered]')?.dataset.arenaMap,rows:[...el.children].map(b=>({x:b.offsetLeft,w:b.offsetWidth,y:b.offsetTop,opacity:Number(getComputedStyle(b).opacity)})),height:el.clientHeight,scroll:el.scrollHeight}));
  assert.equal(wheel.rows.length,16);assert.ok(wheel.snap.includes('mandatory')&&wheel.scroll>wheel.height&&wheel.mask.includes('linear-gradient'));
  assert.ok(wheel.rows.some(r=>r.opacity<.7)&&wheel.rows.some(r=>r.opacity===1),'centered selection with faded peripheral rows');
  assert.ok(wheel.rows.every((r,i)=>r.x===wheel.rows[0].x&&r.w===wheel.rows[0].w&&(!i||r.y>wheel.rows[i-1].y)));
  const initial=await page.evaluate(()=>({id:window.BlazingIronveil.selectedMap.id,nav:performance.timeOrigin}));
  await picker.evaluate(el=>{const b=el.querySelector('[data-arena-map="tokyo-beyond"]');el.scrollTop=b.offsetTop+b.offsetHeight/2-el.clientHeight/2;});
  await page.waitForFunction(()=>document.getElementById('bbIronveilTitle').textContent==='Tokyo Beyond');
  assert.deepEqual(await page.evaluate(()=>({id:window.BlazingIronveil.selectedMap.id,nav:performance.timeOrigin})),initial,'scroll preview never reloads or commits a map');
  assert.equal(await page.locator('#bbArenaSelect [data-wheel-centered]').getAttribute('data-arena-map'),'tokyo-beyond');
  await page.screenshot({path:'test-artifacts/ironveil-wheel-'+name+'.png'});
  await page.locator('[data-arena-map="tokyo-beyond"]').tap();
  await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='tokyo-beyond'&&window.BlazingArenaLighting?.snapshot().ready);
  await page.locator('#bbIronveilStart').tap({timeout:45000});
  await page.waitForFunction(()=>eval('S.phase==="player"')&&document.querySelectorAll('.bb-dock-unit.active').length===1,null,{timeout:60000});
  const inspect=()=>page.evaluate(()=>{
    const r=id=>document.querySelector(id).getBoundingClientRect(),field=r('#bbBattleField'),canvas=r('#game'),dock=r('#bbBattleDock'),team=r('.bb-dock-team'),turn=r('.bb-dock-turns'),pause=r('#bbBattlePauseButton');
    const fieldEl=document.getElementById('bbBattleField'),style=getComputedStyle(fieldEl),api=window.BlazingIronveil;
    const point=api.inputPoint(document.getElementById('game'),{clientX:canvas.left+canvas.width*.5,clientY:canvas.top+canvas.height*420/540},eval('S'));
    const ring=document.querySelector('.bb-dock-unit.active .bb-chakra-ring'),card=r('.bb-dock-unit.active'),chip=document.querySelector('.bb-turn-chip');
    return {full:Math.abs(field.height-innerHeight)<2,ratio:canvas.width/canvas.height,width:canvas.width,fieldWidth:field.width,fieldHeight:field.height,viewportWidth:innerWidth,
      canvasBottom:canvas.bottom,fieldBottom:field.bottom,canvasTop:canvas.top,fieldTop:field.top,
      teamWidth:team.width,cardWidth:card.width,cardHeight:card.height,ringVisible:getComputedStyle(ring).display!=='none',ringSegments:ring.querySelectorAll('circle').length,
      queueTop:turn.top-field.top,queueHeight:turn.height,chipWidth:chip.getBoundingClientRect().width,chipRadius:getComputedStyle(chip).borderRadius,chipTransform:getComputedStyle(chip).transform,sealClip:getComputedStyle(document.querySelector('.bb-dock-unit.active'),'::before').clipPath,
      pause:{w:pause.width,h:pause.height,right:dock.right-pause.right,top:pause.top-dock.top},art:style.backgroundImage,position:style.backgroundPosition,framing:api.snapshot().framing,view:api.snapshot().view,point,
      waveWidth:r('#bbArenaWave').width,hidden:getComputedStyle(document.querySelector('.bb-worn-jutsu')).display,
      portraits:document.querySelectorAll('.bb-turn-chip .bb-turn-face').length,
      passthrough:document.elementFromPoint(canvas.left+canvas.width*.70,canvas.top+canvas.height*.68)?.id};
  });
  await page.waitForFunction(()=>window.BlazingIronveil.snapshot().flatMaster?.worldWidth===1440);
  const layout=await inspect();
  assert.ok(layout.full&&Math.abs(layout.width-layout.fieldWidth)<2&&Math.abs(layout.fieldWidth-layout.viewportWidth)<1,'true full-width battle art and field');
  assert.ok(Math.abs(layout.ratio-layout.view.width/540)<.01&&layout.framing.visibleTop<2&&Math.abs((layout.canvasBottom+layout.canvasTop)-(layout.fieldBottom+layout.fieldTop))<2,'full-bleed panoramic plate, no significant vertical clipping');
  assert.ok(!layout.art.includes('linear-gradient')&&layout.art.includes('tokyo-beyond-panorama.webp'),'no fabricated surround, aligned original map');
  assert.ok(Math.abs(layout.point.x-480)<.01&&Math.abs(layout.point.y-420)<.01,'input and lighting preserve original world coordinates');
  assert.ok(layout.teamWidth<layout.fieldWidth*.22&&layout.cardWidth>=44&&layout.cardHeight>=44&&layout.ringVisible&&layout.ringSegments>0,'small seals, real chakra and full touch targets');
  assert.ok(layout.queueTop>=0&&layout.queueTop<12&&layout.queueHeight<36&&layout.chipWidth<=24&&layout.chipRadius==='2px'&&layout.chipTransform!=='none'&&layout.sealClip.startsWith('polygon')&&layout.portraits>0);
  assert.ok(layout.canvasTop>=layout.fieldTop-2&&layout.canvasBottom>=layout.fieldBottom-2,'full app viewport has no black horizontal bars');
  assert.ok(layout.waveWidth<85&&layout.pause.w>=44&&layout.pause.h>=44&&Math.abs(layout.pause.right)<2&&Math.abs(layout.pause.top)<2&&layout.hidden==='none');
  assert.ok(Math.abs(layout.framing.fighterScale-1)<.001&&layout.framing.depthScale[0]<.86&&layout.framing.depthScale[1]>1.14,'Tokyo native framing strengthens depth without changing combat');
  assert.equal(layout.passthrough,'game','empty overlay areas pass touch to the actual arena');
  await page.setViewportSize({width:932,height:330});
  await page.waitForFunction(()=>{const c=document.getElementById('game').getBoundingClientRect(),f=document.getElementById('bbBattleField').getBoundingClientRect();return Math.abs(c.width-932)<1&&Math.abs(c.bottom-f.bottom)<1&&window.BlazingIronveil.snapshot().framing.visibleTop<40});
  const wide=await inspect();assert.ok(Math.abs(wide.ratio-1440/540)<.01&&Math.abs(wide.point.y-420)<.01,'wider frame stays registered');
  await page.screenshot({path:'test-artifacts/ironveil-wide-cover-'+name+'.png'});
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>Math.abs(document.getElementById('game').getBoundingClientRect().width-844)<1);
  // Drive real selection state, not a mock. Select a jutsu-ready team pair,
  // tap its portrait twice and verify the canonical action toggles without spending.
  const before=await page.evaluate(()=>{
   eval('invalidateActions()');const s=eval('S');s.phase='player';s.anim=null;s.action='normal';
   const pair=s.pairs.find(p=>{s.ready={kind:'pair',ref:p};const u=eval('front')(p);if(!u)return false;u.chakra=u.maxChakra;return window.BlazingBattleDock.roadJutsuEligibility(s,p).enabled;});
   if(!pair)throw Error('No eligible test pair');s.ready={kind:'pair',ref:pair};window.BlazingBattleDock.sync();return eval('front')(pair).chakra;
  });
  await page.locator('.bb-dock-unit.active .bb-dock-portrait').tap();
  await page.waitForFunction(()=>eval('S.action==="jutsu"')&&document.querySelector('.bb-dock-unit.active.armed'));
  await page.locator('.bb-dock-unit.active .bb-dock-portrait').tap();
  await page.waitForFunction(()=>eval('S.action==="normal"')&&!document.querySelector('.bb-dock-unit.active.armed'));
  assert.equal(await page.evaluate(()=>eval('front(S.ready.ref).chakra')),before);
  const reserve=page.locator('.bb-dock-unit.active[data-bb-can-swap] > .bb-reserve-portrait');
  if(await reserve.count()){
   const old=await page.evaluate(()=>eval('front(S.ready.ref).name'));
   await reserve.tap();
   await page.waitForFunction(old=>eval('front(S.ready.ref).name')!==old,old);
  }
  await page.locator('#bbBattlePauseButton').tap();
  await page.waitForFunction(()=>window.BlazingBattlePause.isPaused());
  await page.locator('[data-pause-action="resume"]').tap();
  await page.waitForFunction(()=>!window.BlazingBattlePause.isPaused());
  assert.equal(await page.evaluate(()=>window.BlazingArenaLighting.snapshot().enabled),true);
  await page.screenshot({path:'test-artifacts/ironveil-floating-'+name+'.png'});
  // Legacy bookmarks must no longer letterbox Ashline's narrow original art.
  await page.goto(base+'/ironveil-qa.html?fit=contain',{waitUntil:'domcontentloaded'});
  await page.locator('[data-arena-map="ashline"]').tap({timeout:45000});
  await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='ashline');
  await page.locator('#bbIronveilStart').tap({timeout:45000});
  await page.waitForFunction(()=>eval('S.phase==="player"')&&window.BlazingIronveil?.snapshot().framing.mode==='width-cover',null,{timeout:60000});
  for(const size of [{width:844,height:390},{width:932,height:330}]){
   await page.setViewportSize(size);
   await page.waitForFunction(({width,height})=>{
    const e=document.getElementById('bbBattleField'),r=e.getBoundingClientRect(),c=document.getElementById('game').getBoundingClientRect();
    const [aw,ah]=getComputedStyle(e).backgroundSize.split(' ').map(parseFloat);
    return Math.abs(r.width-width)<2&&Math.abs(r.height-height)<2&&aw>=width-1&&ah>=height-1&&Math.abs(aw/ah-16/9)<.01&&c.left<=r.left+1&&c.right>=r.right-1&&c.top<=r.top+1&&c.bottom>=r.bottom-1;
   },size);
  }
  await page.screenshot({path:'test-artifacts/ironveil-ashline-full-bleed-'+name+'.png'});
  assert.deepEqual(errors,[]);
  console.log(name+' floating tactical PASS: '+JSON.stringify(layout));
 }finally{await browser.close()}
}
