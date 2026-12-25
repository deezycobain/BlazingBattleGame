import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/ironveil-qa.html?waves=3&encounterSeed=wave-regression',{waitUntil:'domcontentloaded'});
  await page.locator('[data-arena-map="crimson-beast-domain"]').tap({timeout:45000});
  await page.locator('#bbIronveilStart').tap({timeout:45000});
  await page.waitForFunction(()=>eval('S.phase==="player"&&S.bbArenaEncounter?.plan.waves.length===3'),{},{timeout:60000});
  assert.equal(await page.locator('#bbArenaWave').textContent(),'WAVE 1 / 3');
  const snapshot=()=>page.evaluate(()=>{const s=eval('S');return {index:s.bbArenaEncounter.index,plan:s.bbArenaEncounter.plan,team:s.pairs.map(p=>({x:p.x,y:p.y,active:p.active,units:p.units.map(u=>({name:u.name,hp:u.hp,chakra:u.chakra}))})),enemies:s.enemies.map(e=>({id:e.bbBasicEnemyId,name:e.name,x:e.x,y:e.y,hp:e.hp})),victory:!!s.victoryFX}});
  // Drive one real CPU turn from the opposite edge. It must move only its
  // allowance and cannot use the old out-of-range damage fallback.
  const movement=await page.evaluate(()=>{
   eval('invalidateActions()');
   const s=eval('S'),e=s.enemies[0];
   s.pairs.forEach((p,i)=>{p.x=120+i*35;p.y=310+i*80;p.gauge=0});
   s.enemies.forEach((a,i)=>{a.x=875-i*75;a.y=300+i*65;a.gauge=0});
   s.phase='cpu';s.ready={kind:'enemy',ref:e};s.anim=null;
   const before={x:e.x,y:e.y,hp:s.pairs.map(p=>p.units.map(u=>u.hp))};
   eval('cpuTurn()');return before;
  });
  await page.waitForFunction(()=>eval('S.phase==="charge"&&S.anim===null'),{},{timeout:10000});
  const afterMove=await snapshot();
  assert.ok(afterMove.enemies[0].x<movement.x);
  assert.ok(Math.hypot(afterMove.enemies[0].x-movement.x,afterMove.enemies[0].y-movement.y)<=250,'bounded enemy movement');
  assert.deepEqual(afterMove.team.map(p=>p.units.map(u=>u.hp)),movement.hp,'no remote damage on approach-only turn');
  const first=await snapshot();
  assert.ok(first.enemies.length>=2&&first.enemies.length<=4);
  assert.ok(first.enemies.every(e=>e.id));
  // Use the same killshot and action completion path used by actual attacks,
  // without spending minutes playing each wave in browser CI.
  for(let wave=1;wave<=3;wave++){
   const result=await page.evaluate(()=>{
    const s=eval('S');eval('invalidateActions()');s.anim=null;s.ready=null;s.phase='resolve';
    s.enemies.forEach(e=>e.hp=0);const result=eval('checkVictoryKillshot()');
    if(!result){eval('beginActionToken()');eval('finishAction()')}
    return {result,victory:!!s.victoryFX};
   });
   if(wave<3){
    assert.equal(result.result,false);assert.equal(result.victory,false);
    await page.waitForFunction(i=>eval('S.bbArenaEncounter.index')===i,wave);
    const next=await snapshot();assert.deepEqual(next.team,first.team);
    assert.ok(next.enemies.every(e=>e.hp>0));assert.notEqual(next.enemies.length,(wave===1?first.plan.waves[0]:first.plan.waves[1]).ids.length);
    assert.equal(await page.locator('#bbArenaWave').textContent(),'WAVE '+(wave+1)+' / 3');
    assert.equal(await page.locator('#bbMatchResults.active').count(),0);
   }else{
    assert.equal(result.result,true);
    await page.locator('#bbMatchResults.active[data-result="victory"]').waitFor({state:'visible',timeout:15000});
   }
  }
  assert.deepEqual(errors,[]);console.log(name+' arena encounters browser PASS: live sprites/preload, 3 waves, no early victory, team carryover, final result');
 }finally{await browser.close()}
}
