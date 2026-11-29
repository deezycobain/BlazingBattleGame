import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
for(const [name,type] of Object.entries({chromium,webkit}).filter(([name])=>!process.env.BB_SMOKE_BROWSER||name===process.env.BB_SMOKE_BROWSER)){
 const b=await type.launch();try{
 const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:name==='webkit'});page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/');await page.waitForFunction(()=>!!window.BlazingCollection);const realBefore=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('blazing.qa.v1:')&&!k.includes('animationTestTeam'))));
 await page.goto(base+'/?bbAnimationTest=1');await page.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');
 await page.locator('#teamHomeBtn').tap();
 const enter=async()=>{await page.getByRole('button',{name:'Battle',exact:true}).tap();await page.getByRole('button',{name:/BLAZING ROAD/}).tap();await page.waitForFunction(()=>eval('S.bbRunMode==="road"&&!!S.bbRoadContent?.encounter'),null,{timeout:12000}).catch(async e=>{console.log(await page.evaluate(()=>({mode:eval('S.bbRunMode'),cfg:eval('S.bbRoadContent'),run:eval('S.bbRoadRun'),director:typeof window.BlazingEncounterDirector,fn:window.BlazingRoadContent.stageConfig.toString()})));throw e});};
 await enter();
 const snapshot=()=>page.evaluate(()=>{const s=eval('S'),c=window.BlazingRoadContent;return {config:s.bbRoadContent.encounter,run:s.bbRoadRun.run_id,enemies:s.enemies.map(e=>({id:e.bbBasicEnemyId,x:e.x,y:e.y})),walkable:s.enemies.every(e=>c.isWalkablePoint(s.bbRoadContent.map,e,{padding:18})),hp:s.bbRoadRun.fighters.map(f=>f.hp),chakra:s.bbRoadRun.fighters.map(f=>f.chakra)}});
 const initial=await snapshot();assert.ok(initial.walkable);const bosses=initial.config.enemies.filter(e=>e.boss).length,regular=initial.config.enemies.length-bosses;assert.ok(bosses<=1&&(regular===0?bosses===1:regular>=2&&regular<=6));
 await page.reload();await page.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');await page.locator('#teamHomeBtn').tap();await enter();const reloaded=await snapshot();assert.deepEqual(reloaded,initial);
 // Exercise a real battle to its outcome. All game mutations come from pointer input.
 await page.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 let actions=0,outcome='';const deadline=Date.now()+180000;
 while(Date.now()<deadline){
  const state=await page.evaluate(()=>{const s=eval('S'),c=document.getElementById('game'),r=c.getBoundingClientRect();const ready=s.phase==='player'&&s.ready?.kind==='pair'&&!s.anim?.settle;const e=s.enemies.find(e=>e.hp>0);const p=s.ready?.ref;const convert=v=>({x:r.x+v.x*r.width/c.width,y:r.y+v.y*r.height/c.height});return{phase:s.phase,ready:!!ready,enemies:s.enemies.filter(e=>e.hp>0).length,pairs:s.pairs.filter(p=>p.units.some(u=>u.hp>0)).length,from:ready?convert(p):null,to:e?convert(e):null,text:document.body.innerText.slice(-800)}});
  if(!state.enemies||!state.pairs){outcome=!state.enemies?'victory':'defeat';break}
  if(state.ready&&state.to){await page.mouse.move(state.from.x,state.from.y);await page.mouse.down();await page.mouse.move(state.to.x,state.to.y,{steps:8});await page.mouse.up();actions++}
  await page.waitForTimeout(300);
 }
 assert.ok(outcome,'No outcome after '+actions+' pointer attacks');assert.ok(actions>0);assert.deepEqual(errors,[]);
 const realAfter=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('blazing.qa.v1:')&&!k.includes('animationTestTeam'))));assert.deepEqual(realAfter,realBefore,'QA battle changed real account saves');
 console.log('Encounter browser PASS ('+name+'): saved config survives refresh exactly, terrain-valid random composition, '+outcome+' after '+actions+' pointer attacks.');
 }finally{await b.close()}
}
