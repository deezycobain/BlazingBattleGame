import {chromium,webkit} from 'playwright';import assert from 'node:assert/strict';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
for(const [engine,type] of Object.entries({chromium,webkit})){
 const b=await type.launch();try{
 const page=await b.newPage({viewport:{width:390,height:844},hasTouch:true});page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/');await page.waitForFunction(()=>!!window.BlazingEncounterDirector);
 const seeds=await page.evaluate(()=>{const C=window.BlazingRoadContent,D=window.BlazingEncounterDirector,opts=window.BLAZING_ENCOUNTER_CONFIG.road.defaults,seeds={};for(let i=0;Object.keys(seeds).length<3&&i<1000;i++){const runId='weighted-fixture-'+i;const e=D.generate({...opts,seed:runId+':1',stage:1,map:C.mapForStage(1)});seeds[e.composition]??=runId}return seeds});assert.deepEqual(Object.keys(seeds).sort(),['boss','mixed','regular']);
 for(const [composition,runId] of Object.entries(seeds)){
  // Only the attempt seed/fighter save is a fixture. Do not inject enemies or composition.
  await page.evaluate(runId=>{const R=window.BlazingRoadRun,units=eval('buildPlayerPairs(575)').flatMap(p=>p.units).filter(u=>u.name!=='—');R.saveRun(R.createRun(units,{runId}))},runId);
  await page.getByRole('button',{name:'Battle',exact:true}).tap();await page.getByRole('button',{name:/BLAZING ROAD/}).tap();await page.waitForFunction(expected=>eval('S.bbRoadRun?.run_id')===expected&&eval('!!S.bbRoadContent?.encounter'),runId);
  await page.waitForFunction(boss=>document.getElementById('bossHpHud').classList.contains('active')===boss,composition!=='regular');
  const actual=await page.evaluate(()=>{const s=eval('S'),C=window.BlazingRoadContent;return{config:s.bbRoadContent.encounter,bosses:s.enemies.filter(e=>e.boss).length,regular:s.enemies.filter(e=>!e.boss).length,valid:s.enemies.every(e=>C.isWalkablePoint(s.bbRoadContent.map,e,{padding:28})),stats:s.enemies.map(e=>({hp:e.maxHp,attack:e.attack})),mode:s.bbRunMode}});
  assert.equal(actual.mode,'road');assert.equal(actual.config.composition,composition);assert.equal(actual.bosses,composition==='regular'?0:1);assert.ok(actual.valid);assert.ok(actual.regular===(composition==='boss'?0:actual.config.enemies.filter(e=>!e.boss).length));assert.ok(actual.stats.every(s=>s.hp<=100&&s.attack<=18));
  await page.locator('#bbBattlePauseButton').tap();await page.locator('[data-pause-action="exit"]').tap();await page.getByRole('button',{name:'Battle',exact:true}).waitFor({state:'visible'});
  console.log('Weighted normal gameplay PASS ('+engine+'): '+composition+' seeded attempt, saved '+actual.config.enemies.length+' terrain-safe enemies.');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
}
