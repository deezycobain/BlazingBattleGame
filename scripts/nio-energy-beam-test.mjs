import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const path='runtime/rendering/experiments/nio-energy-beam.js';
const castDir='_not_for_runtime/nio-qa/runtime/jutsu';
for(let i=1;i<=6;i++){
 const png=await fs.readFile(castDir+'/frame_'+String(i).padStart(2,'0')+'.png');
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(png.readUInt32BE(16),512);
 assert.equal(png.readUInt32BE(20),768);
 assert.equal(png[25],6,'body-only RGBA canvas');
}

const source=await fs.readFile('scripts/nio-ironveil-qa.mjs','utf8');
const driver=source.match(/function animateNioEnergyBeam\(unitName,from,enemy,onImpact,onDone\)\{[\s\S]*?\n\}\n(?=function unitAttackFrames)/)[0];
const system={window:{},console};
vm.createContext(system);
vm.runInContext(await fs.readFile(path,'utf8'),system);
const beam=system.window.BlazingNioBeam;
assert.equal(beam.sample(0).phase,'charge');
assert.equal(beam.sample(500).phase,'travel');
assert.equal(beam.sample(680).phase,'hold');
assert.equal(beam.sample(1200).phase,'fade');
assert.equal(beam.sample(1500).phase,'done');
assert.ok(beam.sample(760).pulse!==beam.sample(820).pulse);
assert.equal(beam.sample(760,true).pulse,1);
assert.equal(beam.sample(679).hit,false);
assert.equal(beam.sample(680).hit,true);
assert.equal(beam.sample(1500).opacity,0);

let count=0,depth=0,strokes=0;
const canvas={save(){depth++},restore(){depth--},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},arc(){},fill(){},stroke(){strokes++},createRadialGradient(){return{addColorStop(){}}}};
const f={start:0,charge:{x:80,y:300},from:{x:126,y:289},to:{x:300,y:320}};
for(const t of [100,510,660,780,1050,1320,1500]){beam.draw(canvas,f,t);assert.equal(depth,0)}
assert.ok(strokes>20,'independent beam and particles are drawn');

function exercise({cancel=false,left=false}={}){
 let now=1000,active=true,damage=0,done=0;
 const timers=[],S={floaters:[]},anim={attackPose:{}};
 const window={BlazingNioBeam:beam,BlazingAttackPresentation:{
  lockFacing(state,name,from,to){state.facing={[name]:Math.atan2(to.y-from.y,to.x-from.x)};return state.facing[name]},
  clearFacing(state,name){delete state.facing[name]}
 }};
 const context={window,S,ACTIVE_ACTION_TOKEN:7,ensureAnimState:()=>anim,actionTokenAlive:t=>active&&t===7,performance:{now:()=>now},setTimeout:(fn,ms)=>timers.push({fn,ms}),recoverAction(){throw Error('unexpected recovery')},console};
 vm.runInNewContext(driver,context);
 context.animateNioEnergyBeam('Nio',{x:400,y:420},{x:left?250:550,y:420},()=>damage++,()=>done++);
 assert.equal(S.floaters.length,1);
 assert.equal(anim.attackPose.Nio.kind,'nio_kamehameha');
 assert.equal(anim.attackPose.Nio.frameSequence[5],3);
 assert.equal(anim.attackPose.Nio.frameSequence[6],4);
 assert.equal(Math.sign(S.floaters[0].from.x-400),left?-1:1);
 assert.equal(timers[0].ms,680);
 assert.equal(timers[1].ms,1500);
 if(cancel)active=false;
 for(const job of timers){now=1000+job.ms;job.fn()}
 assert.equal(damage,cancel?0:1);
 assert.equal(done,cancel?0:1);
 if(!cancel){assert.equal(S.floaters.length,0);assert.equal(anim.attackPose.Nio,undefined);assert.equal(anim.facing.Nio,undefined)}
 count++;
}
exercise();exercise({left:true});exercise({cancel:true});
assert.equal(count,3);
console.log('Nio Kamehameha PASS: 6 RGBA frames, independent charge/beam/particles, pulse/fade, mirrored hand origin, one damage callback, cleanup, stale-token cancellation.');
