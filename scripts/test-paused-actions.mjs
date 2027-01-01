import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {withPausedActions} from './paused-action-entry.mjs';
const input=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const baseline=process.argv.includes('--baseline');
const html=baseline?input:withPausedActions(input,{required:true});
const actorAnchors=fs.readFileSync('runtime/rendering/experiments/arena-actor-anchors.js','utf8');
const arenaTimeline=baseline?'':fs.readFileSync('runtime/combat/arena-cast-timeline.js','utf8');
const globals=html.match(/^let ACTION_WATCHDOG=null;[\s\S]*?(?=^function animateLegacyLunge)/m)?.[0];
const extract=name=>html.match(new RegExp('^function '+name+'\\([^\\n]*\\)\\{[\\s\\S]*?^\\}', 'm'))?.[0];
assert.ok(globals);
for(const driver of ['animateSeptember27Projectile','animateNioEnergyBeam','bbArenaCastTimeline']){
 for(const {pauseAt,background} of [
  {pauseAt:100,background:false},
  {pauseAt:950,background:false},
  ...(driver==='bbArenaCastTimeline'?[{pauseAt:950,background:true}]:[])
 ]){
  let now=0,pausedAt=null,pausedTotal=0,seq=0,damage=0,complete=0,recovered=0,finished=false;
  const queue=new Map();
  const schedule=(cb,ms=0,raf=false)=>{queue.set(++seq,{cb,at:now+ms,raf});return seq};
  const S={phase:'resolve',anim:{positions:{}},floaters:[]},enemy={x:100,y:50,hp:100};
  const window={BlazingBattlePause:{isPaused:()=>pausedAt!==null,activeTime:()=>now-pausedTotal-(pausedAt===null?0:now-pausedAt)},
   BlazingAttackPresentation:{lockFacing(){return 0},lockRotation(){},clearFacing(){}},
   BlazingNioBeam:{timing:{total:2000},pulseOffsets:[700,950,1200,1450]}};
  const ctx=vm.createContext({S,window,enemy,gameStarted:true,performance:{now:()=>now},
   console:{warn(){recovered++},error:console.error},setTimeout:schedule,clearTimeout:id=>queue.delete(id),
   requestAnimationFrame:cb=>schedule(cb,16,true),clearMeteorFullscreenFlash(){},
   finishAction(){complete++;finished=true;S.phase='charge';vm.runInContext('invalidateActions()',ctx)},
   hit(){damage++;enemy.hp--}});
  vm.runInContext(actorAnchors,ctx);
  vm.runInContext(arenaTimeline,ctx);
  vm.runInContext(globals+'\n'+extract(driver),ctx);
  vm.runInContext('beginActionToken();armActionWatchdog();',ctx);
  if(driver==='animateSeptember27Projectile')vm.runInContext("animateSeptember27Projectile('Itachi',{x:0,y:50},enemy,hit,finishAction,{kind:'itachiFireball'})",ctx);
  if(driver==='animateNioEnergyBeam')vm.runInContext("animateNioEnergyBeam('Nio',{x:0,y:50},enemy,hit,finishAction)",ctx);
  if(driver==='bbArenaCastTimeline')vm.runInContext("let hitOnce=false;bbArenaCastTimeline('John',{x:0,y:50},enemy,{start:0},[],elapsed=>{if(elapsed>=1200&&!hitOnce){hitOnce=true;hit()}return elapsed>=2100},finishAction)",ctx);
  const advance=until=>{while(queue.size){const [id,t]=[...queue].sort((a,b)=>a[1].at-b[1].at)[0];if(t.at>until)break;queue.delete(id);now=t.at;t.cb(now)}now=until};
  advance(pauseAt);const before=damage;pausedAt=now;
  if(background) for(const pending of queue.values()) if(pending.raf) pending.at=now+5016;
  advance(now+5000);
  if(baseline&&!background){console.log('BASELINE',driver,pauseAt,{before,damage,complete,recovered});continue}
  assert.equal(damage,before,driver+' damage while paused');assert.equal(complete,0,driver+' settled while paused');
  pausedTotal+=now-pausedAt;pausedAt=null;
  if(background){
   advance(now+200);
   if(baseline){console.log('BASELINE suspended RAF', {before,damage,complete,recovered});continue}
   assert.equal(damage,before,driver+' counted paused wall time after frames resumed');
   assert.equal(complete,0,driver+' completed prematurely after frames resumed');
  }
  advance(now+5000);
  assert.equal(damage,driver==='animateNioEnergyBeam'?4:1,driver+' missed or duplicate hit');
  assert.equal(complete,1);assert.equal(recovered,0);assert.ok(finished);assert.equal(queue.size,0);
  console.log('Pause clock PASS',driver,pauseAt,background?'suspended RAF':'continuous RAF');
 }
}
