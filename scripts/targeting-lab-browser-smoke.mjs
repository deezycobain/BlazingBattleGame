import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';

const url=process.env.BB_SMOKE_URL||'http://127.0.0.1:4174/';
const artifacts=process.env.BB_PRECISION_ARTIFACTS||'test-artifacts';
await fs.mkdir(artifacts,{recursive:true});
for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&name!==process.env.BB_SMOKE_BROWSER)continue;
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
  const profile=page.locator('#bbHomeProfileGate input');
  if(await profile.isVisible()){
   await profile.fill('Targeting Lab');
   await page.locator('#bbHomeProfileGate button').tap();
  }
  await page.waitForFunction(()=>window.BlazingArenaLauncher);
  await page.evaluate(()=>window.BlazingArenaLauncher.open());
  await page.getByRole('button',{name:'Start battle',exact:true}).tap();
  await page.waitForFunction(()=>eval('S.phase==="player"'),null,{timeout:60000});
  await page.locator('#bbBattlePauseButton').tap();
  const lab=page.locator('[data-bb-design-lab]');
  assert.equal(await lab.evaluate(el=>el.open),false);
  await lab.locator(':scope > summary').tap();
  const toggle=lab.getByLabel('Apply experimental settings');
  const preset=lab.getByLabel('Experimental preset');
  const scope=lab.getByLabel('Override scope');
  const json=lab.getByLabel('Configuration JSON');
  const read=()=>page.evaluate(()=>BlazingDesignLab.get('geometry','nio','basic').range);
  assert.equal(await toggle.isChecked(),false);
  for(const percent of [125,140,150]){
   await preset.selectOption('Reach +'+(percent-100)+'%');
   assert.equal(await read(),percent);
   const boundaries=await page.evaluate(()=>{
    const origin={x:0,y:0},isHit=eval('hits');
    return [43,60].map(r=>{
     const shape=BlazingAttackGeometryLab.geometry({type:'circle',r},BlazingDesignLab.get('geometry','nio','basic'));
     return [+shape.r.toFixed(2),isHit(origin,{shape},{x:shape.r,y:0,r:48}),isHit(origin,{shape},{x:shape.r+.1,y:0,r:48})];
    });
   });
   assert.deepEqual(boundaries,[[63*percent/100,true,false],[80*percent/100,true,false]]);
  }
  await lab.getByLabel('Preset name').fill('Reach experiment');
  await lab.getByRole('button',{name:'Save preset',exact:true}).tap();
  await lab.getByRole('button',{name:'Restore approved baseline'}).tap();
  assert.equal(await read(),100);
  await preset.selectOption('Reach experiment');
  assert.equal(await read(),150);
  await scope.selectOption('nio/basic');
  const geometry=lab.locator('details').filter({hasText:'Attack geometry'});
  await geometry.locator('summary').tap();
  const range=geometry.getByLabel('Range', {exact:true});
  await range.fill('165');
  assert.equal(await read(),165);
  await range.locator('xpath=../..').getByRole('button',{name:'Reset'}).tap();
  assert.equal(await read(),150);
  await lab.getByRole('button',{name:'Export JSON'}).tap();
  assert.equal(JSON.parse(await json.inputValue()).version,2);
  await json.fill('{"version":3,"overrides":{}}');
  await lab.getByRole('button',{name:'Import JSON'}).tap();
  assert.match(await lab.locator('output').textContent(),/version 1 or 2/);
  assert.equal(await read(),150);
  await json.fill(JSON.stringify({version:1,overrides:{global:{'confirmation.style':'Hybrid'},'itachi/ultimate':{'amaterasu.width':340,'amaterasu.depth':440}}}));
  await lab.getByRole('button',{name:'Import JSON'}).tap();
  await lab.getByRole('button',{name:'Save settings'}).tap();
  const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('bb.design-lab.v1')));
  assert.equal(persisted.config.overrides.global['confirmation.style'],'Hybrid');
  assert.ok(persisted.presets['Reach experiment']);
  assert.deepEqual(persisted.config.overrides['itachi/ultimate'],{'amaterasu.depth':340,'amaterasu.width':440});
  await lab.getByRole('button',{name:'Restore approved baseline'}).scrollIntoViewIfNeeded();
  await page.screenshot({path:artifacts+'/targeting-lab-'+name+'.png'});
  await page.getByRole('button',{name:'RESUME',exact:true}).tap();

  const checks=await page.evaluate(()=>{
   const geom=BlazingAttackGeometryLab,base=BlazingDesignLab.get('geometry','itachi','ultimate');
   const hit=eval('hits'),origin={x:300,y:300};
   const cases=[
    ['Circle',0,[[50,0,true],[51,0,false]]],
    ['Circle',18,[[66,0,true],[-33,0,false]]],
    ['Ellipse',0,[[50,0,true],[0,31,false]]],
    ['Rectangle',0,[[45,27,true],[50,30,false],[0,31,false]]],
    ['Cone',0,[[100,0,true],[101,0,false],[50,22,false]]],
   ];
   const geometry=cases.map(([shape,offset,points])=>{
    const proxy={shape:geom.geometry({type:'circle',r:43},{...base,shape,offset,depth:100,width:60,corner:10}),rotation:Math.PI/2};
    return points.every(([x,y,expected])=>hit(origin,proxy,{x:origin.x-y,y:origin.y+x,r:50})===expected);
   });
   const centered={shape:geom.geometry({type:'circle',r:43},{...base,shape:'Circle'}),aimCenter:{x:500,y:300}};
   geometry.push(hit(origin,centered,{x:549,y:300,r:50})&&!hit(origin,centered,{x:551,y:300,r:50}));
   const s=eval('S'),pair=s.pairs.find(p=>p.units.some(u=>u.name==='Itachi'));
   const unit=pair.units.find(u=>u.name==='Itachi');
   pair.active=pair.units.indexOf(unit);
   pair.x=300;pair.y=320;unit.chakra=8;
   s.anim=null;s.phase='player';s.ready={kind:'pair',ref:pair};s.action='jutsu';s.bbUltimateArmed=true;
   const template=s.enemies.find(e=>e.hp>0);
   const make=(x,y,r=20,hp=1000)=>({...template,x,y,r,hp,maxHp:1000,defense:0,gauge:-99999});
   const lead=make(410,320),large=make(475,330,55),overlap=make(475,330),ko=make(500,320,20,0),outside=make(480,510,55),lethal=make(550,320,20,1);
   const enemies=[lead,large,overlap,ko,outside,lethal];
   s.enemies=enemies;
   const resolve=()=>eval('resolvePlayerTargets')(pair,unit,eval('attackProxy')(unit),true,BlazingUltimate.ability(unit),false);
   const resolveIds=()=>resolve().map(enemy=>enemies.indexOf(enemy));
   const only=[lead];s.enemies=only;
   const one=resolveIds();
   s.enemies=enemies;
   const fallback=resolveIds();
   const select=eval('bbSelectAmaterasuPrimary');
   select(pair,{x:475,y:310});select(pair,{x:475,y:310});
   const selected=resolveIds();
   window.bbLabEnemies=enemies;
   return {geometry,one,fallback,selected};
  });
  assert.ok(checks.geometry.every(Boolean),JSON.stringify(checks));
  assert.deepEqual(checks.one,[0]);
  assert.deepEqual(checks.fallback,[0,1,2,5]);
  assert.deepEqual(checks.selected,[2,1,0,5]);
  await page.screenshot({path:artifacts+'/targeting-hybrid-'+name+'.png'});
  // Advance directly to the authored boundary. Observing HP from Node and then
  // sending a pause can cross the 300 ms window under a slow renderer.
  await page.clock.install({time:0});
  await page.clock.pauseAt(10_000);
  const firstImpact=await page.evaluate(()=>{
   eval('resolvePlayer')();
   return eval('S').floaters.find(f=>f.kind==='bbItachiUltimate').impactAt;
  });
  const active=()=>page.evaluate(()=>{
   const s=eval('S'),fx=s.floaters.find(f=>f.kind==='bbItachiUltimate');
   const enemies=window.bbLabEnemies;
   return {hp:enemies.map(e=>e.hp),burn:enemies.map(e=>BlazingCombatRuntime.getStatus(e,'burn')?.turns??0),
    age:fx?.elapsed,period:fx?.timing.stagger(1),stagger:fx?.timing.stagger(2),
    ko:fx?.pendingKO.has(enemies[5]),untouched:fx?!fx.reactions.has(enemies[4])&&!eval('renderWhileKO')(enemies[3].name,enemies[3]):true,chakra:s.bbChakraTurn?.unit.chakra,
    locked:fx?Object.isFrozen(fx.targets):false};
  });
  await page.clock.fastForward(Math.ceil(firstImpact)+17);
  const hit=await active();
  assert.ok(hit.hp[2]<1000);
  assert.equal(hit.hp[1],1000);
  assert.equal(await page.evaluate(()=>BlazingBattlePause.pause()),true);
  const paused=await active();
  assert.equal(paused.hp[1],1000);
  assert.equal(paused.period,300);
  assert.equal(paused.stagger,475);
  assert.equal(paused.locked,true);
  assert.equal(paused.chakra,0);
  await page.clock.fastForward(450);
  assert.deepEqual(await active(),paused);
  assert.equal(await page.evaluate(()=>BlazingBattlePause.resume()),false);
  await page.clock.fastForward(750);
  const cascade=await active();
  assert.equal(cascade.hp[5],0);
  assert.equal(cascade.ko,true);
  assert.equal(cascade.untouched,true);
  assert.ok(cascade.hp[2]<cascade.hp[1]&&cascade.hp[0]===cascade.hp[1]);
  assert.deepEqual(cascade.burn,[3,3,3,0,0,0]);
  assert.equal(cascade.hp[4],1000);
  await page.screenshot({path:artifacts+'/amaterasu-cascade-'+name+'.png'});
  const remaining=await page.evaluate(()=>{
   const fx=eval('S').floaters.find(f=>f.kind==='bbItachiUltimate');
   return fx.total-fx.elapsed;
  });
  await page.clock.fastForward(Math.ceil(remaining)+17);
  assert.equal(await page.evaluate(()=>eval('S').floaters.some(f=>f.kind==='bbItachiUltimate')),false);
  assert.deepEqual(errors,[]);
  console.log(name+' PASS: QA, reach, geometry, primary selection, cascade, pause, chakra and deferred KO');
 }finally{await browser.close()}
}
