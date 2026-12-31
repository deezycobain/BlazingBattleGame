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
const splitter=source.match(/function splitNioPulseDamage\(raw,defense,combat=window\.BlazingCombatRuntime\)\{[\s\S]*?\n\}(?=\nfunction animateNioEnergyBeam)/)[0];
const system={window:{},console};
vm.createContext(system);
vm.runInContext(await fs.readFile('runtime/rendering/experiments/arena-cinematic-camera.js','utf8'),system);
vm.runInContext(await fs.readFile(path,'utf8'),system);
vm.runInContext(await fs.readFile('runtime/rendering/experiments/arena-actor-anchors.js','utf8'),system);
const anchors=system.window.BlazingArenaAnchors;
const beam=system.window.BlazingNioBeam;
vm.runInContext(await fs.readFile('runtime/combat/combat-runtime.js','utf8'),system);
vm.runInContext(splitter,system);
const combat=system.window.BlazingCombatRuntime;
assert.deepEqual(Array.from(beam.pulseOffsets),[900,1105,1310,1515]);
for(const offset of beam.pulseOffsets){
 assert.ok(beam.sample(offset).pulse>1.34,'width crests on every damage beat');
 assert.equal(beam.sample(offset).hitAge,0);
 assert.ok(beam.sample(offset+102).pulse<1.01,'beam contracts after each hit');
}
// Actual damage routine preserves the exact original total at every defense
// and rounds odd values without accumulating four independent rounding errors.
for(const raw of [0,1,2,3,4,7,39,77,80,83,190]){
 for(const defense of [0,1,17,37,67,100]){
  const total=combat.mitigatedDamage(raw,defense).damage;
  const target={hp:1000,defense};
  const parts=system.splitNioPulseDamage(raw,defense);
  const amounts=Array.from(parts,d=>combat.execute('damage_target',{target,damage:d}).amount);
  assert.equal(1000-target.hp,total);
  assert.equal(amounts.length,4);
  assert.ok(Math.max(...amounts)-Math.min(...amounts)<=1);
 }
}
assert.deepEqual(Array.from(system.splitNioPulseDamage(80,0)),[20,20,20,20]);
assert.equal(beam.sample(0).phase,'charge');
assert.equal(beam.sample(700).phase,'travel');
assert.equal(beam.sample(900).phase,'hold');
assert.equal(beam.sample(1600).phase,'fade');
assert.equal(beam.sample(2000).phase,'done');
const pulseSamples=Array.from({length:50},(_,i)=>beam.sample(900+i*12).pulse);assert.ok(Math.max(...pulseSamples)-Math.min(...pulseSamples)>.55,'pronounced beam pulses');
assert.equal(beam.sample(970,true).pulse,1);
assert.equal(beam.sample(899).hit,false);
assert.equal(beam.sample(900).hit,true);
assert.equal(beam.sample(2000).opacity,0);

let count=0,depth=0,strokes=0,fills=0;
const canvas={save(){depth++},restore(){depth--},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},arc(){},fill(){fills++},stroke(){strokes++},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}};
const f={start:0,charge:{x:80,y:300},from:{x:126,y:289},to:{x:300,y:320}};
for(const t of [100,710,880,940,1120,1330,1535,1730,2000]){beam.draw(canvas,f,t);assert.equal(depth,0)}
assert.ok(strokes>250&&fills>25,'independent layered beam, waves, spark trails and impacts drawn');
const view={left:-100,width:1160,height:540};
const scene={start:0,actor:{x:420,y:420},target:{x:570,y:420}};
assert.equal(beam.camera(scene,0,view).zoom,1);
assert.ok(beam.camera(scene,600,view).zoom>1.72,'substantial charge push-in');
const hold=beam.camera(scene,1100,view);
assert.ok(hold.zoom>1.88&&hold.zoom<=1.93,'close-up during beam');
assert.ok(beam.camera(scene,1850,view).zoom<hold.zoom,'ease out during recovery');
assert.equal(beam.camera(scene,2000,view),null,'no transform after cast');
assert.equal(beam.camera(scene,1000,view,true),null,'reduced motion disables camera');
for(const [a,b] of [
 [{x:-50,y:500},{x:100,y:485}],
 [{x:1000,y:495},{x:850,y:285}],
 [{x:455,y:275},{x:455,y:495}],
]){
 const shot=beam.camera({start:0,actor:a,target:b},1100,view);
 const hw=view.width/(2*shot.zoom),hh=view.height/(2*shot.zoom);
 assert.ok(shot.zoom>=1&&shot.zoom<=1.93);
 assert.ok(shot.x-hw>=view.left-.01&&shot.x+hw<=view.left+view.width+.01,'camera stays within art span');
 assert.ok(shot.y-hh>=-.01&&shot.y+hh<=view.height+.01,'camera stays within floor/sky');
 for(const actor of [a,b]){
  assert.ok(actor.x>=shot.x-hw&&actor.x<=shot.x+hw&&actor.y>=shot.y-hh&&actor.y<=shot.y+hh,'both actors remain in view');
 }
}

function exercise({cancelAfter=Infinity,left=false,hp=1000,diagonal=false}={}){
 let now=1000,active=true,damage=0,done=0;const impacts=[];
 const timers=[],S={floaters:[]},anim={attackPose:{}};
 const window={BlazingNioBeam:beam,BlazingArenaAnchors:anchors,BlazingAttackPresentation:{
  lockRotation(state,name,rotation){state.facing={[name]:rotation};return rotation},
  clearFacing(state,name){delete state.facing[name]}
 }};
 const context={window,S,ACTIVE_ACTION_TOKEN:7,ensureAnimState:()=>anim,actionTokenAlive:t=>active&&t===7,performance:{now:()=>now},setTimeout:(fn,ms)=>timers.push({fn,ms}),recoverAction(){throw Error('unexpected recovery')},console};
 vm.runInNewContext(driver,context);
 const enemy={x:left?250:550,y:diagonal?285:420,hp};
 context.animateNioEnergyBeam('Nio',{x:400,y:420},enemy,i=>{
  impacts.push(i);damage++;enemy.hp=Math.max(0,enemy.hp-20);
 },()=>done++);
 assert.equal(S.floaters.length,1);
 assert.equal(anim.attackPose.Nio.kind,'nio_kamehameha');
 assert.equal(anim.facing.Nio,left?Math.PI:0,'body stays horizontal regardless of aim');
 assert.equal(S.floaters[0].to.y,anchors.body(enemy,enemy).chest.y,'beam endpoint uses the target chest');
 assert.equal(S.floaters[0].from.y,354,'release stays on the original horizontal hand line');
 assert.equal(S.floaters[0].thrust.y,S.floaters[0].from.y,'horizontal throughout hand thrust');
 assert.equal(anim.attackPose.Nio.frameSequence[7],3);
 assert.equal(anim.attackPose.Nio.frameSequence[8],4);
 assert.equal(Math.sign(S.floaters[0].from.x-400),left?-1:1);
 assert.deepEqual(timers.map(t=>t.ms),[900,1105,1310,1515,2000]);
 const expectedHits=Math.min(cancelAfter,4,Math.ceil(hp/20));
 const fx=S.floaters[0];
 for(const [i,job] of timers.entries()){
  if(i>=cancelAfter)active=false;
  now=1000+job.ms;job.fn();
  if(i<expectedHits){assert.equal(fx.lastImpactAt,now);assert.equal(fx.hitCount,i+1)}
 }
 assert.equal(damage,expectedHits);assert.deepEqual(impacts,Array.from({length:expectedHits},(_,i)=>i));
 assert.equal(fx.hitCount,expectedHits);
 assert.equal(done,cancelAfter<=4?0:1);
 if(cancelAfter>4){assert.equal(S.floaters.length,0);assert.equal(anim.attackPose.Nio,undefined);assert.equal(anim.facing.Nio,undefined)}
 count++;
}
exercise();exercise({left:true});exercise({diagonal:true});exercise({left:true,diagonal:true});exercise({cancelAfter:0});exercise({cancelAfter:2});exercise({hp:25});
assert.equal(count,7);
console.log('Nio Kamehameha PASS: 6 RGBA frames, independent charge/beam/particles, larger layered pulse/fade, bounded cinematic camera with reduced-motion off, mirrored hand origin, four synchronized impacts, exact defense-adjusted total, early-KO and stale-token cancellation, cleanup.');



function expectedY({from,to},extension){
 const bend=Math.max(.34,1-76/Math.max(Math.abs(to.x-from.x),1));
 const t=Math.max(0,Math.min(1,(extension-bend)/(1-bend)));
 return from.y+(to.y-from.y)*t*t*(3-2*t);
}
for(const unit of [{sizeScale:.7},{},{sizeScale:1.8,boss:true}]){
 const at={x:310,y:390};
 assert.deepEqual({...anchors.body(at,unit).ground},{x:310,y:402});
 assert.ok(anchors.body(at,unit).chest.y<at.y);
}

// All six filled envelopes and the three flowing strands reach zero alpha at
// their visible end. A larger, feathered radial cap bridges the final ramp.
for(const to of [{x:300,y:320},{x:-25,y:240},{x:126,y:470},{x:144,y:290}]){
 for(const now of [780,900,1200,1700]){
  const fx={...f,to},linear=[],radial=[],solidFills=[];
  const gradient=(list,args)=>{const g={args,stops:[],addColorStop(k,color){this.stops.push([k,color])}};list.push(g);return g};
  const c={...canvas,createLinearGradient(...args){return gradient(linear,args)},createRadialGradient(...args){return gradient(radial,args)},fill(){if(typeof this.fillStyle==='string')solidFills.push(this.fillStyle)}};
  beam.draw(c,fx,now);
  assert.equal(linear.length,9);
  const extension=beam.sample(now).extension;
  const end={x:fx.from.x+(to.x-fx.from.x)*extension,y:expectedY(fx,extension)};
  for(const g of linear){
   assert.ok(Math.abs(g.args[2]-end.x)<.001&&Math.abs(g.args[3]-end.y)<.001);
   assert.equal(g.stops.at(-1)[0],1);assert.ok(g.stops.at(-1)[1].endsWith('00'));
   assert.ok(g.stops[1][0]>=.31&&g.stops[1][0]<=.82+.001);
  }
  const bloom=radial.find(g=>Math.abs(g.args[0]-end.x)<.001&&Math.abs(g.args[1]-end.y)<.001);
  assert.ok(bloom&&bloom.args[5]>0);
  assert.equal(bloom.stops.at(-1)[1],'rgba(0,81,255,0)');
  assert.equal(solidFills.length,1,'only the caster hand orb has a solid core');
 }
}
console.log('Nio beam endpoint PASS: six envelopes + three strands feather to transparent, moving radial cap, mirrored/vertical/short/fading casts, no hard terminal disk.');

// Before the first accepted damage callback, the beam nose is already
// rounded and luminous. Every polygon closes at one point (not a flat end).
for(const to of [{x:300,y:320},{x:65,y:345},{x:132,y:430}]){
 for(const t of [710,840,899,900,925,1700]){
  const paths=[],blooms=[],fx={...f,to,hitCount:0};
  let points=[];
  const g=()=>({addColorStop(){}});
  const c={...canvas,beginPath(){points=[]},moveTo(x,y){points.push({x,y})},lineTo(x,y){points.push({x,y})},
   createLinearGradient(){return g()},createRadialGradient(...args){blooms.push(args);return g()},closePath(){paths.push(points.slice())}};
  beam.draw(c,fx,t);
  const extension=beam.sample(t).extension;
  const endX=f.from.x+(to.x-f.from.x)*extension,endY=expectedY(fx,extension);
  assert.equal(paths.length,6);
  for(const path of paths){
   assert.equal(path.length,50);
   // Top and bottom vertices at the nose are coincident. There is no
   // straight vertical seam regardless of the angle or callback timing.
   for(const nose of [path[24],path[25]])assert.ok(Math.hypot(nose.x-endX,nose.y-endY)<.0001);
  }
  assert.ok(blooms.some(b=>Math.hypot(b[0]-endX,b[1]-endY)<.0001&&b[5]>0));
 }
}
console.log('Nio rounded nose PASS: all six polygons meet at a single point, with a radial bloom even before accepted impact callbacks.');
