import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.BB_LANDSCAPE_URL||'http://127.0.0.1:4173/landscape.html';
// Input checks use live turns. Combat edge cases explicitly use deterministic fixtures.
await Promise.all(Object.entries({chromium,webkit}).map(async([name,engine])=>{
 const browser=await engine.launch();
 try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'?bbAnimationTest=1');
 await page.locator('#bbLandscapeStart').click();
 await page.waitForFunction(()=>eval('S.phase==="player"')&&window.BB_LANDSCAPE_TEST.snapshot().mapReady);
 if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
 // Pause freezes live gauges, resume restores play.
 await page.locator('#bbBattlePauseButton').tap();
 assert.equal(await page.evaluate(()=>window.BlazingBattlePause.isPaused()),true);
 const gauges=await page.evaluate(()=>eval('S.pairs.map(p=>p.gauge)'));
 await page.waitForTimeout(250);
 assert.deepEqual(await page.evaluate(()=>eval('S.pairs.map(p=>p.gauge)')),gauges);
 await page.locator('[data-pause-action="resume"]').tap();
 assert.equal(await page.evaluate(()=>window.BlazingBattlePause.isPaused()),false);
 await page.setViewportSize({width:667,height:375});
 await page.addStyleTag({content:'html[data-bb-landscape]{--bb-safe-left:47px;--bb-safe-right:47px;--bb-safe-bottom:21px}'});
 const controls=await page.evaluate(()=>{
  const dock=document.querySelector('#bbBattleDock'), bounds=dock.getBoundingClientRect();
  const buttons=[...dock.querySelectorAll('#bbBattlePauseButton, .bb-hud-slot.active button:not([hidden])')];
  return {
   targets:buttons.map(button=>{
    const rect=button.getBoundingClientRect();
    return rect.width>=44&&rect.height>=44&&rect.left>=bounds.left&&rect.right<=bounds.right&&rect.top>=bounds.top&&rect.bottom<=bounds.bottom;
   }),
   queue:[...dock.querySelectorAll('.bb-turn-chip b')].filter(tag=>tag.getBoundingClientRect().width>0).length,
   scrolls:dock.scrollHeight>dock.clientHeight
  };
 });
 assert.deepEqual(controls,{targets:[true,true,true],queue:3,scrolls:false});
 await page.screenshot({path:'test-artifacts/landscape-hud-'+name+'.png'});
 const before=await page.evaluate(()=>eval('front(S.ready.ref).name'));
 await page.locator('.bb-hud-slot.active .bb-reserve-portrait').tap();
 assert.notEqual(await page.evaluate(()=>eval('front(S.ready.ref).name')),before);
 // Touch pointer path uses the same browser events as the game's touch-first input.
 const moved=await page.evaluate(()=>{
  const s=eval('S'),p=s.ready.ref,c=document.getElementById('game'),r=c.getBoundingClientRect(),start={x:p.x,y:p.y};
  const send=(type,x,y)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:r.x+x*r.width/960,clientY:r.y+y*r.height/540}));
  send('pointerdown',p.x,p.y);send('pointermove',p.x+65,p.y-20);
  const out={drag:s.drag,delta:Math.hypot(p.x-start.x,p.y-start.y)};
  send('pointercancel',p.x,p.y);out.cancelled=!s.drag&&p.x===start.x&&p.y===start.y;return out;
 });assert.ok(moved.drag&&moved.delta>20&&moved.cancelled,JSON.stringify(moved));
 // Fixture places an enemy in range; real drag/release executes the retained attack.
 async function prepare(action){return page.evaluate(action=>{
  eval('invalidateActions()');const s=eval('S'),p=s.pairs.find(p=>p.units.some(u=>u.name==='Sub-Zero')),e=s.enemies[0];p.active=p.units.findIndex(u=>u.name==='Sub-Zero');const u=eval('front')(p);
  s.phase='player';s.anim=null;s.ready={kind:'pair',ref:p};s.action='normal';s.victoryFX=null;
  p.x=350;p.y=370;u.chakra=action==='jutsu'?u.maxChakra:0;
  e.x=445;e.y=370;e.hp=e.maxHp=100000;e.gauge=0;
  s.enemies.slice(1).forEach((v,i)=>{v.x=800;v.y=300+i*60;v.hp=100000});
  eval('updateUI()');window.BlazingBattleDock.sync();
  window.__qaUnit=u;window.__qaEnemy=e;
  return {hp:e.hp,chakra:u.chakra,cost:window.BlazingChakra.cost(u),name:u.name};
 },action)}
 async function drag(){const r=await page.locator('#game').boundingBox();await page.mouse.move(r.x+350*r.width/960,r.y+370*r.height/540);await page.mouse.down();await page.mouse.move(r.x+400*r.width/960,r.y+370*r.height/540,{steps:8});await page.mouse.up()}
 const basic=await prepare('normal');await drag();
 await page.waitForFunction(()=>window.__qaEnemy.hp<100000,null,{timeout:20000});
 await page.waitForFunction(()=>window.__qaUnit.chakra>0,null,{timeout:20000});
 assert.ok(await page.evaluate(()=>window.__qaUnit.chakra>0),'completed attack earns chakra');
 const jutsu=await prepare('jutsu');
 await page.locator('.bb-dock-unit.active').tap();
 await page.locator('.bb-dock-unit.active .bb-hud-action').filter({hasText:'Jutsu armed'}).waitFor();
 assert.equal(await page.evaluate(()=>eval('S.action')),'jutsu');
 await drag();await page.waitForFunction(()=>window.__qaUnit.chakra<window.__qaUnit.maxChakra,null,{timeout:20000});
 await page.waitForFunction(()=>window.__qaEnemy.hp<100000,null,{timeout:20000});
 console.log(name+' attacks/chakra: '+JSON.stringify({basic,jutsu}));
 // CPU fixture observes movement/damage through the actual AI action.
 await page.waitForFunction(()=>!eval('S.anim'),null,{timeout:20000});
 const ai=await page.evaluate(()=>{eval('invalidateActions()');const s=eval('S'),e=s.enemies[0];e.x=650;e.y=370;s.anim=null;s.phase='cpu';s.ready={kind:'enemy',ref:e};window.__qaHp=s.pairs.reduce((n,p)=>n+p.units.reduce((n,u)=>n+u.hp,0),0);eval('cpuTurn()');return {x:e.x,y:e.y}});
 await page.waitForFunction(()=>{const s=eval('S');return s.enemies[0].x!==650||s.pairs.reduce((n,p)=>n+p.units.reduce((n,u)=>n+u.hp,0),0)<window.__qaHp},null,{timeout:20000});
 await page.waitForFunction(()=>eval('S.phase')!=='cpu',null,{timeout:20000});
 // End-state fixtures verify the results/replay UI, without claiming full-match play.
 for(const result of ['victory','defeat']){
  await page.evaluate(result=>{eval('invalidateActions()');const s=eval('S');s.anim=null;s.ready=null;if(result==='victory'){s.enemies.forEach(e=>e.hp=0);eval('checkVictoryKillshot()')}else{s.pairs.forEach(p=>p.units.forEach(u=>u.hp=0));s.phase='resolve'}},result);
  await page.waitForFunction(result=>document.querySelector('#bbMatchResults.active')?.dataset.result===result,result);
  await page.getByRole('button',{name:'REPLAY',exact:true}).tap();
  await page.waitForFunction(()=>eval('S.bbRunMode==="landscape"')&&!document.querySelector('#bbMatchResults.active')&&eval('S.enemies.some(e=>e.hp>0)&&S.pairs.some(p=>p.units.some(u=>u.hp>0))'));
 }
 for(const viewport of [{width:667,height:375},{width:932,height:430}]){
  await page.setViewportSize(viewport);
  await page.waitForFunction(()=>{
   const r=document.querySelector('#game').getBoundingClientRect();
   return Math.abs(r.width/r.height-16/9)<.02;
  });
  await page.locator('#bbBattlePauseButton').waitFor({state:'visible'});
 }
 assert.deepEqual(errors,[]);
 console.log(name+' landscape combat PASS: live pause/swap, touch drag/cancel; fixture basic/jutsu/chakra/AI/results/replay; mobile viewport sweep.');
 }finally{await browser.close()}
}));
