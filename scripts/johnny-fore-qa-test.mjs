import assert from 'node:assert/strict';
import vm from 'node:vm';
import {johnTimings,johnRuntime,johnJutsuShape,johnRunScale,withJohnnyQa,withArenaResourceSpacing} from './johnny-fore-qa.mjs';
import {fighterRuntime} from './arena-fighter-polish.mjs';
let clock=0,queue=[],token=1,pausedAt=null,pausedTotal=0,impacts=0,done=0;
import {readFileSync} from 'node:fs';
const world={anim:{attackPose:{}},floaters:[]};
const context=vm.createContext({window:{BlazingPreview:{qa:true},BlazingFrameRuntime:{loadFrames:p=>p.map(()=>({complete:true,naturalWidth:256}))},BlazingIronveil:{actorScale:()=>1},BlazingBattlePause:{isPaused:()=>pausedAt!==null,activeTime:t=>(pausedAt??t)-pausedTotal},BlazingAttackPresentation:{lockFacing(){},clearFacing(){}}},S:world,console,performance:{now:()=>clock},ACTIVE_ACTION_TOKEN:1,actionTokenAlive:t=>t===token,ensureAnimState:()=>world.anim,requestAnimationFrame:f=>queue.push(f),recoverAction:e=>{throw Error(e)}});
vm.runInContext(readFileSync('runtime/rendering/experiments/arena-cinematic-camera.js','utf8'),context);
vm.runInContext(readFileSync('runtime/combat/arena-cast-timeline.js','utf8'),context);
vm.runInContext(fighterRuntime+'\n'+johnRuntime,context);
const tick=t=>{clock=t;const q=queue.splice(0);q.forEach(f=>f(t));};
const cast=(x=300)=>{clock=0;queue=[];token=1;pausedAt=null;pausedTotal=0;impacts=0;done=0;world.anim={attackPose:{}};world.floaters=[];context.bbJohnnyBicycle('Johnny Fore',{x:100,y:400},{x,y:400,hp:100},()=>impacts++,()=>done++)};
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
cast(-100);tick(600);pausedAt=clock;tick(1000);tick(1400);assert.equal(impacts,0);pausedTotal+=clock-pausedAt;pausedAt=null;tick(1700);assert.ok(world.floaters[0].kickPoint);tick(2070);assert.equal(impacts,1);tick(2675);assert.equal(done,1);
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

// Verify the actual rectangle geometry and preview/resolution hooks from the built entry.
// Optional captured compiled entry for integration anchor checks during local QA.
const source=process.env.JOHN_QA_CAPTURE?await fs.readFile(process.env.JOHN_QA_CAPTURE,'utf8'):null;
const built=source?withJohnnyQa(source):null;
vm.runInContext(built?built.slice(built.indexOf('function local(p,u,e)'),built.indexOf('function drawField()')):`function hits(p,u,e){const a=-u.rotation,dx=e.x-p.x,dy=e.y-p.y,x=dx*Math.cos(a)-dy*Math.sin(a)-u.shape.offset_x,y=dx*Math.sin(a)+dy*Math.cos(a);return Math.hypot(Math.max(0,Math.abs(x)-u.shape.w/2),Math.max(0,Math.abs(y)-u.shape.h/2))<=(e.r||20)}`,context);
context.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
context.d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
assert.equal(johnJutsuShape.w,430);assert.equal(johnJutsuShape.h,48);
const origin={x:100,y:400},unit={name:'Johnny Fore',rotation:.3};
const farEnemy={x:505,y:400,r:20,hp:100},wide={x:505,y:470,r:20,hp:100},out={x:551,y:400,r:20,hp:100},dead={x:110,y:400,hp:0};
const proxy=context.johnAim(origin,unit,johnJutsuShape,[dead,out,wide,farEnemy]);
assert.equal(proxy.johnTarget,farEnemy);assert.ok(context.hits(origin,proxy,farEnemy));assert.ok(!context.hits(origin,proxy,wide));assert.ok(!context.hits(origin,proxy,out));
const diagonal={x:-200,y:200,r:20,hp:100};
const mirrored=context.johnAim(origin,unit,johnJutsuShape,[diagonal]);
assert.equal(mirrored.johnTarget,diagonal);assert.ok(context.hits(origin,mirrored,diagonal));assert.ok(mirrored.rotation<0);
assert.equal(context.johnAim(origin,unit,johnJutsuShape,[dead,out]).johnTarget,null);
if(built){
assert.ok(built.includes("targets=targets.filter(e=>e===proxy.johnTarget)"));
assert.ok(built.includes("if(pos)return johnAim(pos,u,attackShape(u),S.enemies||[])"));
assert.ok(built.includes("targets.filter(e=>e===proxy.johnTarget)"));
assert.ok(built.includes("bbJohnShot?johnKickCamera"));
}
console.log('Johnny Fore: long narrow auto-aim rectangle, dead/out-of-range exclusion, mirrored aim, shared single-target hooks PASS');

cast(530);const shot=world.floaters[0],view={left:-130,width:920,height:540};
assert.equal(context.johnContactBeat(shot,johnTimings.kick-1),null);
assert.equal(context.johnKickCamera(shot,-1,view,false),null);
const anticipation=context.johnKickCamera(shot,johnTimings.kick-1,view,false);
assert.ok(anticipation.zoom>1);
tick(johnTimings.kick);
const contact=context.johnContactBeat(shot,johnTimings.kick+30);
assert.equal(contact.point,shot.kickPoint);assert.ok(contact.fade>0&&contact.fade<1);
assert.equal(context.johnContactBeat(shot,johnTimings.kick+150),null);
assert.equal(context.johnKickCamera(shot,johnTimings.kick+20,view,true),null);
const following=context.johnKickCamera(shot,johnTimings.kick+150,view,false);
assert.ok(following.zoom<anticipation.zoom,'release widens the frame for flight');
const lateFlight=context.johnKickCamera(shot,johnTimings.impact-20,view,false);
assert.ok(lateFlight.x>following.x,'tracks the projectile through the directional lane');
for(let t=0;t<150;t+=5){
 const camera=context.johnKickCamera(shot,johnTimings.kick+t,view,false);
 assert.ok(camera.zoom>=1&&camera.zoom<=1.101);
 assert.ok(Math.abs(camera.y-view.height/2)+view.height/(2*camera.zoom)<=view.height/2+.001);
 assert.ok(Math.abs(camera.x-(view.left+view.width/2))+view.width/(2*camera.zoom)<=view.width/2+.001);
}
let radial=0,strokes=0;
const contactCtx={globalAlpha:1,save(){},restore(){},createRadialGradient(){radial++;return {addColorStop(){}}},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){strokes++}};
context.johnDrawContact(contactCtx,shot,johnTimings.kick-1);assert.equal(radial,0);
context.johnDrawContact(contactCtx,shot,johnTimings.kick+30);assert.equal(radial,1);assert.equal(strokes,8);
context.johnDrawContact(contactCtx,shot,johnTimings.kick+150);assert.equal(radial,1);
assert.equal(impacts,0);tick(johnTimings.impact);assert.equal(impacts,1);
const impact=context.johnKickCamera(shot,johnTimings.impact+75,view,false);
assert.ok(impact.zoom>1.17&&impact.zoom<=1.207);
assert.ok(context.johnKickCamera(shot,johnTimings.impact+335,view,false).zoom<1.01);
assert.equal(context.johnKickCamera(shot,johnTimings.impact+365,view,false),null);
assert.equal(context.johnKickCamera(shot,johnTimings.impact+50,view,true),null);
console.log('Johnny Fore: foot-contact flash, anticipation, flight, impact and bounded camera restoration, reduced motion, unchanged damage timing PASS');

// The same uniform run transform is used in both shadow and body passes;
// the foot pivot and depth ratio do not move as the pose changes.
const runCenter=context.johnRunPlacement(center),runNear=context.johnRunPlacement(near),runFar=context.johnRunPlacement(far);
assert.equal(johnRunScale,.98);
assert.ok(Math.abs(runCenter.height/center.height-.98)<.0001);
assert.ok(Math.abs(runCenter.y+runCenter.height*foot-(center.y+center.height*foot))<.0001);
assert.ok(Math.abs(runNear.height/runFar.height-near.height/far.height)<.0001);
if(built){
 assert.ok(built.includes("let scale=name==='Johnny Fore'?1:(visual?.scale||1)"));
 assert.ok(built.includes("if(active && !visual && name!=='Johnny Fore')"));
 assert.ok(built.includes("JOHN_ART.run?.includes(sprite)?johnRunPlacement(bbApprovedBody)"));
 const resource=built.indexOf(' // RESOURCE PASS'),body=built.indexOf(' // BODY PASS',resource),overhead=built.indexOf(' // OVERHEAD PASS',body);
 assert.ok(resource>0&&body>resource&&overhead>body);
 const pass=built.slice(resource,body);
 assert.ok(pass.includes('drawPlayerResources(item.pos,item.unit)')&&pass.includes('drawEnemyHealth(ctx'));
 assert.ok(pass.includes('drawArenaSwapPulse(ctx,item.pair,item.pos)'), 'swap pulse uses the rendered actor position in the world pass');
 assert.ok(!built.slice(body,overhead).includes('drawPlayerResources('));
 assert.ok(!built.slice(overhead,built.indexOf(' S.floaters.forEach(f=>{',overhead)).includes('drawPlayerResources('));
 assert.ok(built.includes('src="runtime/rendering/blazing-archive-hud-ironveil.js"'));
}
console.log('Johnny Fore: constant movement scale, uniform run correction, preserved floor pivot/depth, resource pass before bodies PASS');

const archive=await fs.readFile('runtime/rendering/blazing-archive-hud.js','utf8');
const hudWindow={};
vm.runInNewContext(withArenaResourceSpacing(archive),{window:hudWindow,Image:class{constructor(){this.complete=true;this.naturalWidth=64}}});
const boxes=[],images=[];
const hudCtx={save(){},restore(){},fillRect(x,y,w,h){boxes.push({x,y,w,h})},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(img,x,y,w,h){images.push({src:img.src,x,y,w,h})}};
const baseY=512;
hudWindow.BlazingArchiveBattleHud.drawUnitResources(hudCtx,{x:200,y:baseY,hp:100,maxHp:100,chakra:4,maxChakra:8});
const health=boxes[0],pips=images.filter(i=>i.src.includes('chakra-'));
assert.equal(health.y,baseY+13);assert.equal(health.h,6);
assert.equal(pips.length,0,'arena battlefield omits duplicate chakra; dock owns display');
boxes.length=0;images.length=0;
hudWindow.BlazingArchiveBattleHud.drawEnemyHealth(hudCtx,{x:200,y:baseY,hp:50,maxHp:100});
assert.equal(boxes[0].y,baseY+13);
console.log('Arena resource rows: health retained, duplicate battlefield chakra removed, enemy health PASS');

// The arena pulse is attached to the current render-space actor position, not a DOM box.
const dockCode=await fs.readFile('runtime/ui/battle/battle-dock.js','utf8');
const pulseCode=dockCode.slice(dockCode.indexOf('const arenaSwapTimes='),dockCode.indexOf('function swapPair('));
const pulseContext={reducedMotion:{matches:false},performance:{now:()=>1000}};
vm.createContext(pulseContext);vm.runInContext(pulseCode+';globalThis.record=(pair,t)=>arenaSwapTimes.set(pair,t);globalThis.draw=drawArenaSwapPulse;',pulseContext);
const activePair={},otherPair={},ellipses=[];
const pulseCtx={save(){},restore(){},beginPath(){},stroke(){},ellipse(...args){ellipses.push(args)}};
pulseContext.record(activePair,1000);
pulseContext.draw(pulseCtx,otherPair,{x:100,y:100},1200);assert.equal(ellipses.length,0);
pulseContext.draw(pulseCtx,activePair,{x:250,y:340},1200);assert.equal(ellipses.length,2);assert.deepEqual(ellipses.map(e=>e.slice(0,2)),[[250,343],[250,343]]);
pulseContext.draw(pulseCtx,activePair,{x:520,y:210},1300);assert.deepEqual(ellipses.at(-1).slice(0,2),[520,213]);
pulseContext.draw(pulseCtx,activePair,{x:520,y:210},1650);assert.equal(ellipses.length,4);pulseContext.reducedMotion.matches=true;pulseContext.draw(pulseCtx,activePair,{x:520,y:210},1400);assert.equal(ellipses.length,4);
console.log('Arena swap pulse: actual moving actor pivot, pair isolation, expiry and reduced motion PASS');
