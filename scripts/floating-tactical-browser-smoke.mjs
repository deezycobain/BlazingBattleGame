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
  await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=floating-v105',{waitUntil:'domcontentloaded'});
  await page.locator('#bbArenaSelect [data-arena-map]').first().waitFor();
  assert.equal(await page.locator('html[data-bb-floating-tactical]').count(),1);
  const picker=page.locator('#bbArenaSelect');
  const wheel=await picker.evaluate(el=>({snap:getComputedStyle(el).scrollSnapType,rows:[...el.children].map(b=>({x:b.offsetLeft,w:b.offsetWidth,y:b.offsetTop})),height:el.clientHeight,scroll:el.scrollHeight}));
  assert.equal(wheel.rows.length,16);assert.ok(wheel.snap.includes('mandatory')&&wheel.scroll>wheel.height);
  assert.ok(wheel.rows.every((r,i)=>r.x===wheel.rows[0].x&&r.w===wheel.rows[0].w&&(!i||r.y>wheel.rows[i-1].y)));
  const initial=await page.evaluate(()=>({id:window.BlazingIronveil.selectedMap.id,nav:performance.timeOrigin}));
  await picker.evaluate(el=>{const b=el.querySelector('[data-arena-map="tokyo-beyond"]'),r=b.getBoundingClientRect(),p=el.getBoundingClientRect();el.scrollTop+=(r.top+r.bottom-p.top-p.bottom)/2;});
  await page.waitForFunction(()=>document.getElementById('bbIronveilTitle').textContent==='Tokyo Beyond');
  assert.deepEqual(await page.evaluate(()=>({id:window.BlazingIronveil.selectedMap.id,nav:performance.timeOrigin})),initial,'scroll preview never reloads or commits a map');
  await page.locator('[data-arena-map="tokyo-beyond"]').tap();
  await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='tokyo-beyond'&&window.BlazingArenaLighting?.snapshot().ready);
  await page.locator('#bbIronveilStart').tap({timeout:45000});
  await page.waitForFunction(()=>eval('S.phase==="player"')&&document.querySelectorAll('.bb-dock-unit.active').length===1,null,{timeout:60000});
  const layout=await page.evaluate(()=>{
    const r=id=>document.querySelector(id).getBoundingClientRect(),field=r('#bbBattleField'),canvas=r('#game'),dock=r('#bbBattleDock'),team=r('.bb-dock-team'),turn=r('.bb-dock-turns'),pause=r('#bbBattlePauseButton');
    const art=getComputedStyle(document.getElementById('bbBattleField')).backgroundImage;
    return {full:Math.abs(field.height-dock.height)<2,ratio:canvas.width/canvas.height,canvasHeight:canvas.height,fieldHeight:field.height,teamWidth:team.width,fieldWidth:field.width,
     queueTop:turn.top-field.top,queueHeight:turn.height,pause:{w:pause.width,h:pause.height},surround:art.includes('linear-gradient'),hidden:getComputedStyle(document.querySelector('.bb-worn-jutsu')).display,
     portraits:document.querySelectorAll('.bb-turn-chip .bb-turn-face').length,passthrough:document.elementFromPoint(canvas.left+canvas.width*.70,canvas.top+canvas.height*.68)?.id};
  });
  assert.ok(layout.full&&layout.canvasHeight>=layout.fieldHeight-2,'full-height battlefield');
  assert.ok(Math.abs(layout.ratio-16/9)<.01,'exact 16:9 map pixels');
  assert.ok(layout.surround&&layout.teamWidth<layout.fieldWidth*.55,'surround without full-width dock');
  assert.ok(layout.queueTop>=0&&layout.queueTop<12&&layout.queueHeight<45&&layout.portraits>0);
  assert.ok(layout.pause.w>=44&&layout.pause.h>=44&&layout.hidden==='none');
  assert.equal(layout.passthrough,'game','empty overlay areas pass touch to the actual arena');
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
  assert.deepEqual(errors,[]);
  console.log(name+' floating tactical PASS: '+JSON.stringify(layout));
 }finally{await browser.close()}
}
