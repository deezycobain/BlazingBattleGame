import assert from 'node:assert/strict';
import vm from 'node:vm';
import {johnTimings,johnRuntime} from './johnny-fore-qa.mjs';
import {fighterRuntime} from './arena-fighter-polish.mjs';
let clock=0,queue=[],token=1,paused=false,impacts=0,done=0;
const world={anim:{attackPose:{}},floaters:[]};
const context=vm.createContext({window:{BlazingPreview:{qa:true},BlazingFrameRuntime:{loadFrames:p=>p.map(()=>({complete:true,naturalWidth:256}))},BlazingIronveil:{actorScale:()=>1},BlazingBattlePause:{isPaused:()=>paused},BlazingAttackPresentation:{lockFacing(){},clearFacing(){}}},S:world,console,performance:{now:()=>clock},ACTIVE_ACTION_TOKEN:1,actionTokenAlive:t=>t===token,ensureAnimState:()=>world.anim,requestAnimationFrame:f=>queue.push(f),recoverAction:e=>{throw Error(e)}});
vm.runInContext(fighterRuntime+'\n'+johnRuntime,context);
const tick=t=>{clock=t;const q=queue.splice(0);q.forEach(f=>f(t));};
const cast=(x=300)=>{clock=0;queue=[];token=1;paused=false;impacts=0;done=0;world.anim={attackPose:{}};world.floaters=[];context.bbJohnnyBicycle('Johnny Fore',{x:100,y:400},{x,y:400,hp:100},()=>impacts++,()=>done++)};
cast();
assert.equal(world.floaters.length,1);
const f=world.floaters[0];
const g={flip:1,x:100,y:400,scale:1,w:100,h:100,spriteY:-88};
const right=context.johnPoint(g,222,23),left=context.johnPoint({...g,flip:-1},222,23);
assert.ok(right.x>100&&left.x<100);assert.equal(right.y,left.y);
assert.equal(context.johnBallPoint(f,johnTimings.impact).x,300);
tick(johnTimings.kick-1);assert.equal(impacts,0);assert.equal(f.kickPoint,null);
tick(johnTimings.kick);assert.ok(f.kickPoint);assert.equal(impacts,0);
tick(johnTimings.impact-1);assert.equal(impacts,0);
tick(johnTimings.impact);assert.equal(impacts,1);tick(johnTimings.total);assert.equal(impacts,1);assert.equal(done,1);assert.equal(world.floaters.length,0);assert.equal(world.anim.attackPose['Johnny Fore'],undefined);
cast(-100);tick(600);paused=true;tick(1000);tick(1400);assert.equal(impacts,0);paused=false;tick(1700);assert.ok(world.floaters[0].kickPoint);tick(2070);assert.equal(impacts,1);tick(2675);assert.equal(done,1);
cast();tick(700);token=2;tick(900);assert.equal(impacts,0);assert.equal(done,0);assert.equal(world.floaters.length,0);
console.log('Johnny Fore: mirrored sockets, release/impact timing, pause, cleanup, invalidated action PASS');

// Visual data follows the actual kicked path, does not precede release, and
// ends on impact. Mirroring must not invert the tail or change damage timing.
for(const target of [300,-100]){
 cast(target);tick(johnTimings.kick);
 const shot=world.floaters[0];
 assert.equal(context.johnTrailGeometry(shot,johnTimings.kick-1),null);
 assert.equal(context.johnTrailGeometry(shot,johnTimings.impact),null);
 const g=context.johnTrailGeometry(shot,johnTimings.kick+185);
 assert.ok(g&&g.length<=86);
 assert.ok(Math.sign(g.head.x-g.tail.x)===Math.sign(target-shot.kickPoint.x));
 assert.ok(Math.hypot(g.tail.x-shot.kickPoint.x,g.tail.y-shot.kickPoint.y)<=Math.hypot(g.head.x-shot.kickPoint.x,g.head.y-shot.kickPoint.y)+.001);
 let radial=0,linear=0,draws=0;
 const gradient=()=>({addColorStop(){}});
 const ctx={globalAlpha:1,save(){},restore(){},translate(){},rotate(){},createRadialGradient(){radial++;return gradient()},createLinearGradient(){linear++;return gradient()},beginPath(){},arc(){},fill(){},moveTo(){},quadraticCurveTo(){},lineTo(){},closePath(){},stroke(){},drawImage(){draws++}};
 context.johnDrawBall(ctx,shot,shot.start+johnTimings.kick+185);
 assert.equal(radial,1);assert.equal(linear,2);assert.equal(draws,1);
}
console.log('Johnny Fore: emerald aura, bounded directional trail, no pre-kick/impact trail PASS');

const {withArenaBodyScale}=await import('./ironveil-layered-entry.mjs');
const fs=await import('node:fs/promises');
const baseController=await fs.readFile('runtime/combat/combat-presentation-controller.js','utf8');
const w={BLAZING_UNIT_DATA:{johnny_fore:{display_name:'Johnny Fore',render:{frame_registration:'fixed_canvas'}}}};
vm.runInNewContext(withArenaBodyScale(baseController),{window:w,console});
const place=(depth=1)=>w.BlazingCombatPresentation.approvedBodyPlacement('Johnny Fore',null,{height:100,width:100,y:-88,depthScale:depth});
const center=place(),near=place(1.12),far=place(.88),foot=700/768;
assert.ok(Math.abs(center.height-100*1.12*1.28)<.0001);
assert.ok(Math.abs(center.y+center.height*foot-(-88+100*foot))<.0001);
assert.ok(Math.abs(near.height/far.height-1.12/.88)<.0001);
assert.ok(Math.abs(near.y+near.height*foot-(far.y+far.height*foot))<.0001);
console.log('Johnny Fore: 28% enlargement, fixed foot pivot, original near/far depth ratio PASS');
