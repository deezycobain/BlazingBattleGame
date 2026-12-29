import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { arenaChainReturnRuntime } from './ironveil-combat-flow.mjs';
import { withArenaBodyScale } from './ironveil-layered-entry.mjs';
const source=await fs.readFile('runtime/combat/combat-presentation-controller.js','utf8');
const controller=withArenaBodyScale(source);
let now=0,queue=[],active=true;
let anim={positions:{},attackPose:{}},hits=0,done=0,watchdogs=0;
const state={anim};
const lockFacing=(s,n,a,b)=>{(s.facing??={})[n]=[a,b]};
const clearFacing=(s,n)=>{if(s.facing)delete s.facing[n]};
const requestFrame=cb=>queue.push(cb);
const ctx=vm.createContext({window:{BlazingAttackPresentation:{lockFacing,clearFacing}},S:state,performance:{now:()=>now},requestAnimationFrame:requestFrame,actionTokenAlive:()=>active,armActionWatchdog:()=>watchdogs++,d:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),console});
vm.runInContext(controller+'\n'+arenaChainReturnRuntime,ctx);
const api=ctx.window.BlazingCombatPresentation;
const data={abilities:{basic:{delivery:'melee'}},animation_standard:{animations:{basic_attack:{frames:Array(8).fill('frame'),frame_ms:90,events:[{frame:5,event:'apply_melee'}]}}}};
const home={x:400,y:380};
const reset=()=>{now=0;queue=[];active=true;anim={positions:{},attackPose:{}};state.anim=anim;hits=done=watchdogs=0};
const run=(target,{name='Nio',from=home,deferReturn=false}={})=>assert.equal(api.runConfiguredAttack({unitData:data,unitName:name,from,target,frames:data.animation_standard.animations.basic_attack.frames,state,bounds:{left:30,right:930,top:275,bottom:512},tokenAlive:()=>active,onImpact:()=>hits++,onDone:()=>done++,ensureState:()=>anim,lockFacing,clearFacing,requestFrame,deferReturn}),true);
const tick=ms=>{now+=ms;const q=queue.splice(0);q.forEach(cb=>cb(now))};
const running=()=>!!(anim.positions.Nio&&!anim.attackPose.Nio&&!anim.bbArenaChainHeld?.Nio);
const equalPoint=(a,b)=>{assert.equal(a.x,b.x);assert.equal(a.y,b.y)};
const untilDone=()=>{for(let i=0;i<200&&queue.length;i++)tick(16);assert.equal(queue.length,0)};
for(const target of [{x:433,y:380,r:19},{x:370,y:390,r:19},{x:400,y:420,r:19},{x:447,y:380,r:19},{x:460,y:380,r:19},{x:400,y:380,r:19}]){
 reset();run(target);tick(16);equalPoint(anim.positions.Nio,home);assert.ok(anim.attackPose.Nio);assert.equal(running(),false);
 for(let i=0;i<60&&queue.length;i++){tick(16);assert.equal(running(),false);if(anim.positions.Nio)equalPoint(anim.positions.Nio,home)}
 assert.equal(hits,1);assert.equal(done,1);assert.equal(anim.positions.Nio,undefined);assert.equal(anim.attackPose.Nio,undefined);assert.equal(anim.facing.Nio,undefined);
}
reset();run({x:460,y:400,r:19});
let approaches=0,returns=0,contact;
while(queue.length){tick(16);if(running()){if(hits)returns++;else approaches++}if(anim.attackPose.Nio)contact={...anim.positions.Nio}}
assert.ok(approaches>0&&returns>0);assert.ok(Math.abs(Math.hypot(460-contact.x,400-contact.y)-47)<.001);assert.equal(hits,1);assert.equal(done,1);assert.equal(anim.positions.Nio,undefined);
// Two adjacent attacks complete directly, no false run on chain handoff or settlement.
reset();run({x:433,y:380,r:19},{deferReturn:true});untilDone();assert.equal(anim.bbArenaChainHeld.Nio,true);equalPoint(anim.positions.Nio,home);
run({x:370,y:380,r:19},{from:anim.positions.Nio,deferReturn:true});untilDone();
ctx.bbArenaReturnChain(new Map([['Nio',home]]),1,()=>done++);
assert.equal(hits,2);assert.equal(done,3);assert.equal(queue.length,0);assert.equal(watchdogs,0);assert.equal(anim.positions.Nio,undefined);
// A moved chain still returns normally, even if the final punch itself is stationary.
reset();run({x:489,y:380,r:19},{deferReturn:true});untilDone();const moved={...anim.positions.Nio};assert.ok(moved.x>home.x);
run({x:moved.x+33,y:moved.y,r:19},{from:moved,deferReturn:true});untilDone();
ctx.bbArenaReturnChain(new Map([['Nio',home]]),1,()=>done++);assert.equal(watchdogs,1);assert.equal(running(),true);untilDone();assert.equal(hits,2);assert.equal(done,3);assert.equal(anim.positions.Nio,undefined);
// Johnny's longer swing can use the full authored circular range too.
for(const target of [{x:470,y:380,r:19},{x:400,y:450,r:19},{x:360,y:420,r:19}]){
 reset();run(target,{name:'Johnny Fore'});tick(16);equalPoint(anim.positions['Johnny Fore'],home);assert.ok(anim.attackPose['Johnny Fore']);
 while(queue.length){tick(16);if(anim.positions['Johnny Fore']){equalPoint(anim.positions['Johnny Fore'],home);assert.ok(anim.attackPose['Johnny Fore']);}}
 assert.equal(hits,1);assert.equal(done,1);assert.equal(anim.positions['Johnny Fore'],undefined);
}
reset();run({x:470,y:380,r:19},{name:'Johnny Fore',deferReturn:true});untilDone();
ctx.bbArenaReturnChain(new Map([['Johnny Fore',home]]),1,()=>done++);
assert.equal(watchdogs,0);assert.equal(queue.length,0);assert.equal(done,2);
reset();run({x:520,y:380,r:19},{name:'Johnny Fore'});tick(16);assert.equal(anim.attackPose['Johnny Fore'],undefined);untilDone();assert.equal(hits,1);assert.equal(done,1);
// Other units retain the old approach, and invalidated actions cannot deal damage.
reset();run({x:433,y:380,r:19},{name:'Other'});tick(16);assert.equal(anim.attackPose.Other,undefined);untilDone();assert.equal(hits,1);assert.equal(done,1);
reset();run({x:433,y:380,r:19});tick(16);active=false;tick(500);assert.equal(hits,0);assert.equal(done,0);
console.log('Nio stationary punch PASS: close, diagonal, exact reach, overlap, genuine travel, stationary/moved combo settlement, non-Nio, token invalidation');
