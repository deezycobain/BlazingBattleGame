import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
await fs.mkdir('test-artifacts',{recursive:true});
for(const [engine,type] of Object.entries({chromium,webkit})){
 const browser=await type.launch();
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:engine==='webkit'}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000);
 await page.goto(base);await page.waitForFunction(()=>!!window.BlazingChakra&&!!window.BlazingCollection);
 await page.evaluate(()=>{
  const team=['Sub-Zero','Tyler','Senku',null,'Itachi',null];team.filter(Boolean).forEach(name=>window.BlazingCollection.unlock(name));eval('setActiveTeam')(team);
  window.BlazingChakra.configure({units:{subzero:[{effect:'starting_chakra',amount:1,label:'QA starting bonus'}]},synergies:[{id:'qa-pair',name:'QA pair',unit_ids:['subzero','tyler'],effects:[{effect:'starting_chakra',amount:1}]}]});
 });
 await page.getByRole('button',{name:'Units',exact:true}).tap();await page.getByRole('button',{name:'EDIT TEAM',exact:true}).tap();
 assert.match(await page.locator('#bbTeamPerks').innerText(),/QA starting bonus.*QA pair/);
 await page.locator('#teamHomeBtn').tap();await page.getByRole('button',{name:'Battle',exact:true}).tap();await page.getByRole('button',{name:/BLAZING ROAD/}).tap();
 await page.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 const initial=await page.evaluate(()=>{const p=eval('S.pairs[0]');return p.units.map(u=>({name:u.name,chakra:u.chakra,max:u.maxChakra}))});
 const baseStart=await page.evaluate(()=>window.BLAZING_UNIT_DATA.subzero.combat.chakra_start);assert.equal(initial[0].chakra,Math.min(initial[0].max,baseStart+2));
 // Select an authored stable scenario after testing normal Road entry. All actions
 // below use the production pointer handlers, portrait taps, and animation loop.
 async function select(index=0){await page.evaluate(index=>{const s=eval('S');s.bbRunMode='chakraFixture';for(const p of s.pairs){p.gauge=0;for(const u of p.units)u.speed=0}for(const e of s.enemies){e.gauge=0;e.speed=0}eval('invalidateActions()');s.anim=null;s.phase='player';s.ready={kind:'pair',ref:s.pairs[index],g:100};s.action='normal';s.drag=false;s.readyStarted=performance.now();eval('updateUI()')},index);await page.waitForTimeout(150)}
 await select();
 await page.locator('.bb-dock-unit.active .bb-reserve-portrait').tap();assert.equal(await page.evaluate(()=>eval('front(S.pairs[0]).name')),'Tyler');
 assert.deepEqual(await page.evaluate(()=>eval('S.pairs[0].units.map(u=>u.chakra)')),initial.map(u=>u.chakra));
 await page.locator('.bb-dock-unit.active .bb-reserve-portrait').tap();
 async function gesture(){const p=await page.evaluate(()=>{const p=eval('S.ready.ref'),c=document.getElementById('game'),r=c.getBoundingClientRect();return{x:r.x+p.x*r.width/c.width,y:r.y+p.y*r.height/c.height}});await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x,p.y-65,{steps:12});await page.mouse.up();await page.waitForFunction(()=>eval('S.phase!=="player"')).catch(async e=>{console.log(await page.evaluate(()=>({phase:eval('S.phase'),anim:eval('S.anim'),log:eval('S.log'),errors:window.__errors})));throw e});await page.waitForFunction(()=>eval('!S.anim&&S.phase==="charge"'),null,{timeout:30000})}
 // Missed normal turns must still accumulate exactly once.
 const cancelPoint=await page.evaluate(()=>{const p=eval('S.ready.ref'),c=document.getElementById('game'),r=c.getBoundingClientRect();return{x:r.x+p.x*r.width/c.width,y:r.y+p.y*r.height/c.height}});
 const beforeCancel=await page.evaluate(()=>eval('front(S.ready.ref).chakra'));
 await page.mouse.move(cancelPoint.x,cancelPoint.y);await page.mouse.down();await page.mouse.move(cancelPoint.x+8,cancelPoint.y,{steps:3});await page.mouse.up();await page.waitForTimeout(350);
 assert.equal(await page.evaluate(()=>eval('front(S.ready.ref).chakra')),beforeCancel,'Canceled preview earns no chakra');
 await page.evaluate(()=>{eval('S').enemies.forEach(e=>{e.x=420;e.y=180;e.hp=999});eval('S.pairs[0].units[0]').chakra=1});
 await gesture();assert.deepEqual(await page.evaluate(()=>eval('S.pairs[0].units.map(u=>u.chakra)')),[2,initial[1].chakra]);
 await select();await page.waitForTimeout(150);assert.equal(await page.locator('.bb-dock-unit.active .bb-chakra-count').innerText(),'2/8');assert.equal(await page.locator('.bb-dock-unit.active .bb-chakra-ring .filled').count(),2);
 // Touch portrait toggles are blocked below cost and enabled at cost.
 await page.locator('.bb-dock-unit.active').tap();assert.equal(await page.evaluate(()=>eval('S.action')),'normal');
 await page.evaluate(()=>{eval('front(S.ready.ref)').chakra=4;eval('updateUI()')});await page.waitForTimeout(180);
 await page.locator('.bb-dock-unit.active').tap();assert.equal(await page.evaluate(()=>eval('S.action')),'jutsu');
 await page.evaluate(()=>{eval('S').bbRunMode='chakraFixture'});await gesture();
 assert.equal(await page.evaluate(()=>eval('S.pairs[0].units[0].chakra')),1,'committed miss spends 4 once, completed personal turn adds 1');
 // Save the live fighter balances and passive ledger, advance, restore and reload.
 await page.evaluate(()=>{const s=eval('S');s.bbRunMode='road';s.bbPaused=true});await page.waitForTimeout(100);
 const carried=await page.evaluate(()=>{const s=eval('S');s.bbRunMode='road';window.BlazingChakra.checkpoint(s);s.bbRoadRun=window.BlazingRoadRun.advanceStage(s.bbRoadRun);window.BlazingRoadRun.saveRun(s.bbRoadRun);return s.bbRoadRun.fighters.map(f=>f.chakra)});
 await page.screenshot({path:`test-artifacts/chakra-${engine}.png`});
 await page.reload();await page.waitForFunction(()=>!!window.BlazingChakra);await page.getByRole('button',{name:'Battle',exact:true}).tap();await page.getByRole('button',{name:/BLAZING ROAD/}).tap();
 await page.waitForFunction(()=>eval('S.bbRoadStage===2')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 assert.deepEqual(await page.evaluate(()=>eval('roadBattleFighters(S).map(f=>f.chakra)')),carried);
 assert.equal(await page.evaluate(()=>eval('S.pairs[0].units[0].bbChakra.initialized')),true);
 assert.deepEqual(errors,[]);console.log(engine+': Chakra V2 mobile pointer/touch, starting perk + synergy, independent swaps, turn gain, ring, Jutsu miss spend, refresh and Road stage carry PASS');
 }finally{await browser.close()}
}
