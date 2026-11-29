import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:3000').replace(/\/$/,'');
await fs.mkdir('test-artifacts',{recursive:true});
const results=[];
async function check(engine,type){
 const browser=await type.launch();
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:engine==='webkit'});
  let page=await context.newPage();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/');await page.waitForFunction(()=>!!window.BlazingCollection&&!!window.BlazingProgression);
  const normal=await page.evaluate(()=>{
   const keys=['blazing.collection.v1','blazing.progression.v1','blazing.unitProgression.v1','blazingBattle.activeTeam.v6','blazing.economy.v1','blazingBattle.blazingRoad.run.v1'];
   return {team:eval('getActiveTeam()'),maou:!!window.BLAZING_UNIT_DATA.sadao_maou_mgronald,saves:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))};
  });
  assert.deepEqual(normal.team,['Tyler',null,'Sub-Zero',null,'Senku',null]);assert.equal(normal.maou,false);
  await page.goto(base+'/?bbMaouTest=1');await page.waitForFunction(()=>!!window.BlazingProgression);
  if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
  const fixture=await page.evaluate(()=>({team:eval('getActiveTeam()'),owned:window.BlazingCollection.load().owned,
   data:window.BLAZING_UNIT_DATA.sadao_maou_mgronald,art:window.BlazingProgression.summonArt('Sadao Maou'),
   progression:window.BlazingUnitProgression.unit('Sadao Maou'),fighters:window.BlazingProgression.fighters()}));
  assert.deepEqual(fixture.team,['Sadao Maou',null,'Sub-Zero',null,'Senku',null]);
  assert.deepEqual(fixture.owned.sort(),['sadao_maou_mgronald','senku','subzero','tyler']);
  assert.equal(fixture.data.rarity,'Common');assert.equal(fixture.data.element,'Dark');assert.equal(fixture.data.readiness.visual_contract,false);
  assert.equal(fixture.progression.level,1);assert.ok(fixture.art.endsWith('art/approved_master.png'));assert.ok(fixture.fighters.includes('Sadao Maou'));
  console.log(engine+': account and metadata ready');
  await page.getByRole('button',{name:'Units',exact:true}).click();
  await page.locator('#bbInventory [data-unit-id="sadao_maou_mgronald"]').first().waitFor({state:'visible'});
  await page.screenshot({path:`test-artifacts/maou-${engine}-inventory.png`});
  await page.getByRole('button',{name:'EDIT TEAM',exact:true}).click();
  assert.match(await page.locator('[data-team-slot="0"] .teamSlotName').innerText(),/Sadao Maou/i);
  await page.locator('#saveTeamBtn').click();assert.match(await page.locator('#teamSaved').innerText(),/TEAM SAVED/);
  await page.locator('#teamHomeBtn').click();await page.getByRole('button',{name:'Battle',exact:true}).click();
  await page.getByRole('button',{name:/BLAZING ROAD/}).click();
  await page.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
  assert.equal(await page.evaluate(()=>eval('MAOU_RUNTIME.all().every(i=>i.complete&&i.naturalWidth>0)')),true);
  console.log(engine+': Road entry and all 44 assets ready');
  // Deterministic combat fixture AFTER normal entry/readiness. Uses live renderer,
  // UI gestures, resolvePlayer, and shared action tokens; never writes real saves.
  async function selectMaou(){await page.evaluate(()=>{
   const s=eval('S'),p=s.pairs.find(p=>p.units.some(u=>u.name==='Sadao Maou'));
   // Stop the Road initiative scheduler from replacing this authored scenario's
   // selected actor between browser RPCs. Normal Road entry was checked above.
   s.bbRunMode='maouFixture';
   eval('invalidateActions()');s.anim=null;s.phase='player';s.ready={kind:'pair',ref:p,g:100};s.action='normal';s.drag=false;s.readyStarted=performance.now();
   window.__draws=[];eval('updateUI()');
   if(!window.__maouObserve){window.__maouObserve=true;window.__maouHandErrors=[];const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(image?.src?.includes('/sadao_maou_mgronald/'))window.__draws.push({src:image.src,args});
     if(image?.src?.includes('/sprites/runtime/jutsu/minimum_wage_mayhem/frame_06.png')){
      const data=window.BLAZING_UNIT_DATA.sadao_maou_mgronald,socket=data.abilities.jutsu.presentation.hand_socket,ref=socket.authored_reference_pixel;
      const x=args[0]+ref.x/image.naturalWidth*args[2],y=args[1]+ref.y/image.naturalHeight*args[3],m=this.getTransform(),s=eval('S');
      const p=s.pairs.find(p=>p.units.some(u=>u.name==='Sadao Maou')),dir=Math.cos(window.BlazingAttackPresentation.lockedFacing(s.anim,'Sadao Maou')??0)<0?-1:1;
      window.__maouHandErrors.push(Math.hypot(m.a*x+m.c*y+m.e-(p.x+dir*socket.x),m.b*x+m.d*y+m.f-(p.y+socket.y)));
     }
     return draw.call(this,image,...args);
    };}
  })}
  await selectMaou();
  const point=await page.evaluate(()=>{const p=eval('S.ready.ref'),c=document.getElementById('game'),r=c.getBoundingClientRect();return{x:r.x+p.x*r.width/c.width,y:r.y+p.y*r.height/c.height}});
  await page.mouse.move(point.x,point.y);await page.mouse.down();await page.mouse.move(point.x+28,point.y-15,{steps:10});
  try{await page.waitForFunction(()=>new Set(window.__draws.filter(f=>f.src.includes('/run/')).map(f=>f.src)).size===8)}
  catch(error){console.log(engine+' drag failure',await page.evaluate(()=>({drag:eval('S.drag'),name:eval('S.dragUnitName'),phase:eval('S.phase'),ready:eval('S.ready?.kind'),draws:[...new Set(window.__draws.map(f=>f.src))]})));await page.screenshot({path:`test-artifacts/maou-${engine}-drag-failure.png`});throw error}
  const run=await page.evaluate(()=>({drag:eval('S.drag'),frames:[...new Set(window.__draws.filter(f=>f.src.includes('/run/')).map(f=>f.src))],sizes:[...new Set(window.__draws.filter(f=>f.src.includes('/run/')).map(f=>JSON.stringify(f.args.slice(-4))))]}));
  assert.equal(run.drag,true);assert.equal(run.frames.length,8);assert.equal(run.sizes.length,1,'one fixed draw rectangle for all approved run frames');
  // Ghost and main fighter can draw in the same tick with separate phase offsets;
  // assert the actual resolver order, rather than first-seen draw-call order.
  const order=await page.evaluate(()=>eval('MAOU_RUNTIME.frames("run").map(img=>Number(img.src.match(/frame_(\\d+)/)[1]))'));
  assert.deepEqual(order,[1,2,3,4,5,6,7,8],'delivered playback order, no repeated 4/8 swap');
  console.log(engine+': first drag and eight-frame run ready');
  await page.mouse.move(point.x,point.y,{steps:5});await page.mouse.up();
  await page.waitForFunction(()=>!eval('S.drag'));
  await page.screenshot({path:`test-artifacts/maou-${engine}-battle.png`});
  // Authored one-shot events need deterministic 60Hz sampling. Asset decoding,
  // Road entry and first-drag playback above all ran on the real browser clock.
  const clockStart=new Date('2026-11-29T12:00:00Z');
  await page.clock.install({time:clockStart});await page.clock.pauseAt(new Date(clockStart.getTime()+1000));
  async function advanceScenario(promise,maxMs){
   let settled=false,value,failure;promise.then(result=>{value=result;settled=true},error=>{failure=error;settled=true});
   for(let elapsed=0;elapsed<=maxMs&&!settled;elapsed+=100)await page.clock.runFor(100);
   if(failure)throw failure;
   assert.ok(settled,'Scenario must complete within its authored timeout');return value;
  }
  // Full production action route: frame-4 single punch, then frame-6 projectile.
  for(const kind of ['normal','jutsu']){
   await selectMaou();
   const actionPromise=page.evaluate(async kind=>{
    const s=eval('S'),p=s.ready.ref,u=eval('front(S.ready.ref)'),enemy=s.enemies[0];
    for(const other of s.enemies)other.hp=0;
    Object.assign(enemy,{x:p.x+55,y:p.y,hp:10000,maxHp:10000});u.chakra=8;
    s.action=kind;const before=enemy.hp,started=performance.now(),changes=[],frames=new Set();let last=before;
    eval('resolvePlayer()');
    await new Promise((resolve,reject)=>{function poll(){
     if(enemy.hp!==last){changes.push({ms:performance.now()-started,hp:enemy.hp,fx:s.floaters.find(f=>f.kind==='maouDemonBurst')?.phase});last=enemy.hp}
     const pose=s.anim?.attackPose?.[u.name];if(pose)frames.add(Math.min(8,1+Math.floor((performance.now()-pose.start)/100)));
     if(s.phase!=='resolve'){s.phase='player';s.ready={kind:'pair',ref:p,g:100};return resolve()}if(performance.now()-started>7000)return reject(Error('Action failed to recover'));requestAnimationFrame(poll)
    }requestAnimationFrame(poll)});
    return {kind,damage:before-enemy.hp,expected:kind==='jutsu'?window.BlazingCombatRuntime.mitigatedDamage(u.jutsuDamage,enemy.defense).damage:null,changes,frames:[...frames],remainingFx:s.floaters.filter(f=>f.kind==='maouDemonBurst').length};
   },kind);
   const action=await advanceScenario(actionPromise,7200);
   assert.equal(action.changes.length,1,JSON.stringify(action));assert.ok(action.damage>0);
   if(kind==='jutsu'){assert.equal(action.damage,action.expected);assert.equal(action.changes[0].fx,'impact')}
   assert.ok(action.frames.includes(kind==='jutsu'?6:4)&&action.frames.includes(8),JSON.stringify(action));assert.equal(action.remainingFx,0);results.push({engine,action});console.log(engine+': '+kind+' route PASS');
  }
  // Independent range/facing tests: actual arrival, one projectile, one impact,
  // target death and interruption all use the same runtime function.
  for(const [distance,dir,cancel] of [[70,1,null],[210,-1,null],[340,1,null],[210,1,'dead'],[210,1,'token']]){
   await selectMaou();
   const resultPromise=page.evaluate(async({distance,dir,cancel})=>{
    const s=eval('S'),p=s.ready.ref,u=eval('front(S.ready.ref)'),enemy=s.enemies[0];
    Object.assign(enemy,{x:p.x+distance*dir,y:p.y,hp:10000});s.anim={positions:{}};s.phase='resolve';eval('beginActionToken()');
    let impacts=0,done=0,releasedAt=null,impactAt=null,maxProjectiles=0,releasePose=null,projectileDirection=null;const started=performance.now();
    eval('animateMaouDemonBurst')(u.name,{x:p.x,y:p.y},enemy,()=>{impacts++;impactAt=performance.now()-started},()=>done++);
    await new Promise((resolve,reject)=>{function poll(){const age=performance.now()-started,fx=s.floaters.filter(f=>f.kind==='maouDemonBurst');maxProjectiles=Math.max(maxProjectiles,fx.length);
     if(fx.length&&releasedAt===null){releasedAt=age;projectileDirection=fx[0].dir;const pose=s.anim?.attackPose?.[u.name];releasePose=pose?Math.min(8,Math.floor((performance.now()-pose.start)/100)+1):null;if(cancel==='dead')enemy.hp=0;if(cancel==='token')eval('invalidateActions()')}
     if(done||cancel==='token'&&releasedAt!==null&&age>releasedAt+120){s.phase='player';return resolve()}if(age>5000)return reject(Error('Projectile stalled'));requestAnimationFrame(poll)
    }requestAnimationFrame(poll)});
    return {distance,dir,cancel,impacts,done,releasedAt,impactAt,releasePose,projectileDirection,maxProjectiles,remaining:s.floaters.filter(f=>f.kind==='maouDemonBurst').length,pose:!!s.anim?.attackPose?.[u.name]};
   },{distance,dir,cancel});
   const result=await advanceScenario(resultPromise,5200);
   assert.equal(result.maxProjectiles,1);assert.equal(result.releasePose,6);assert.equal(result.projectileDirection,dir);assert.ok(result.releasedAt>=490);assert.equal(result.remaining,0);assert.equal(result.pose,false);
   assert.equal(result.impacts,cancel?0:1);if(!cancel){assert.equal(result.done,1);assert.ok(result.impactAt>result.releasedAt)}results.push({engine,projectile:result});console.log(engine+': projectile '+distance+'/'+dir+'/'+cancel+' PASS');
  }
  const handErrors=await page.evaluate(()=>window.__maouHandErrors);
  assert.ok(handErrors.length>0);assert.ok(Math.max(...handErrors)<8,'authored release socket must overlap approved palm in both facings: '+Math.max(...handErrors));
  await selectMaou();
  const recoilPromise=page.evaluate(async()=>{
   const s=eval('S');s.phase='resolve';eval('beginActionToken()');eval('startHitReaction("Sadao Maou",1,false)');window.__draws=[];
   eval('finishAction()');
   await new Promise(resolve=>setTimeout(resolve,740));
   return {frames:[...new Set(window.__draws.filter(f=>f.src.includes('/recoil/')).map(f=>f.src))],last:window.__draws.at(-1)?.src,pending:!!s.anim?.unitFX?.['Sadao Maou']};
  });
  const recoil=await advanceScenario(recoilPromise,900);
  assert.equal(recoil.frames.length,6);assert.match(recoil.last,/\/idle\//);assert.equal(recoil.pending,false);
  console.log(engine+': six-frame recoil and idle recovery PASS');
  // Clock instrumentation persists across navigation. Reopen the SAME saved
  // accounts in a fresh real-clock context for CSS/cinematic and save checks.
  const stored=await context.storageState();await context.close();
  const realContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:engine==='webkit',storageState:stored});
  page=await realContext.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/?bbMaouTest=1');await page.waitForFunction(()=>!!window.BlazingProgression&&!!window.BlazingEconomy);
  const beforePull=await page.evaluate(()=>({embers:window.BlazingEconomy.emberBalance(),copies:window.BlazingUnitProgression.unit('Sadao Maou').copies}));
  await page.locator('#bbHomeApproved [data-nav="summon"]').click();await page.locator('#summonScreen.active #singleSummonBtn').waitFor({state:'visible'});
  // Deterministically select the real pool's last entry; restore randomness as
  // soon as the real paid-pull handler has selected the fighter.
  await page.evaluate(()=>{window.__maouOriginalRandom=Math.random;Math.random=()=>.999999});
  await page.locator('#singleSummonBtn').click();await page.evaluate(()=>{Math.random=window.__maouOriginalRandom});
  await page.waitForFunction(()=>document.getElementById('pullScene')?.dataset.bbRevealStage==='done');
  assert.match(await page.locator('#pullName').innerText(),/Sadao Maou/i);assert.equal(await page.locator('#pullRarity').innerText(),'COMMON');
  assert.ok((await page.locator('#pullCardImage').getAttribute('src')).endsWith('art/approved_master.png'));
  const faces=await page.evaluate(()=>({front:getComputedStyle(document.querySelector('#pullCardWrap .bb-card-front')).transform,
   back:getComputedStyle(document.querySelector('#pullCardWrap .bb-card-back')).display,
   flip:getComputedStyle(document.querySelector('#pullCardWrap .bb-card-flipper')).transform}));
  assert.deepEqual(faces,{front:'none',back:'none',flip:'none'},'settled Maou art must face the player in WebKit too');
  const afterPull=await page.evaluate(()=>({embers:window.BlazingEconomy.emberBalance(),copies:window.BlazingUnitProgression.unit('Sadao Maou').copies}));
  assert.equal(afterPull.embers,beforePull.embers-1);assert.equal(afterPull.copies,beforePull.copies+1);
  await page.screenshot({path:`test-artifacts/maou-${engine}-summon.png`});
  assert.deepEqual(errors,[]);
  await page.goto(base+'/');await page.waitForFunction(()=>!!window.BlazingCollection&&!!window.BlazingProgression);
  const after=await page.evaluate(keys=>({team:eval('getActiveTeam()'),saves:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),owns:window.BlazingCollection.owns('Sadao Maou')}),Object.keys(normal.saves));
  assert.deepEqual(after.team,normal.team);assert.deepEqual(after.saves,normal.saves);assert.equal(after.owns,false);
  console.log(`Maou browser PASS (${engine}/390x844): normal saves, ownership/card/progression, readiness, first drag/all 8 run frames, fixed canvas, basic/jutsu gameplay routes, both facings/three ranges, arrival damage, dead target/interruption cleanup, recoil/idle recovery.`);
 }finally{await browser.close()}
}
const checks=await Promise.allSettled(Object.entries({chromium,webkit}).filter(([name])=>!process.env.BB_SMOKE_BROWSER||process.env.BB_SMOKE_BROWSER===name).map(([name,type])=>check(name,type)));
await fs.writeFile('test-artifacts/maou-browser-results.json',JSON.stringify(results,null,2)+'\n');
for(const result of checks)if(result.status==='rejected')throw result.reason;
