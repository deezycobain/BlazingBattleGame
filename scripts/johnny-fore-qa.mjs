import fs from 'node:fs/promises';
import { replaceOne } from './widescreen-preview-entry.mjs';

const assets='assets/characters/johnny_fore';
const paths=(action,count)=>Array.from({length:count},(_,i)=>action+'/frame_'+String(i+1).padStart(2,'0')+'.webp');
const idle=paths('idle',12),run=paths('run',8),basic=paths('attack',16),jutsu=paths('jutsu',25),vfx=paths('vfx',12),recoil=paths('recoil',6);
const allPaths=Object.fromEntries(Object.entries({idle,run,basic,jutsu,vfx,recoil}).map(([k,a])=>[k,a.map(p=>assets+'/'+p)]));
// Source coordinates in the approved 256-square sheet. Every cell receives
// the same 423/256 transform and (+44,+61) registration in the 512 canvas.
export const johnBodyScale=1.28;
export const johnRunScale=.98;
export const johnJutsuShape=Object.freeze({type:'rect',w:430,h:48,offset_x:215});
export const johnTimings=Object.freeze({frameMs:75,release:525,kick:900,flight:370,impact:1270,total:1875});
export const johnRuntime=`
const JOHN_TIMING=${JSON.stringify(johnTimings)};
const JOHN_BODY_SCALE=${johnBodyScale};
const JOHN_RUN_SCALE=${johnRunScale};
const JOHN_ART=window.BlazingPreview.qa?Object.fromEntries(Object.entries(${JSON.stringify(allPaths)}).map(([k,p])=>[k,window.BlazingFrameRuntime.loadFrames(p)])):{};
// Aim the narrow forward lane at exactly one living enemy, using its collision radius.
function johnAim(origin,unit,shape,enemies){
 const distance=e=>Math.hypot(e.x-origin.x,e.y-origin.y);
 const target=enemies.filter(e=>e&&e.hp>0&&distance(e)<=shape.offset_x+shape.w/2+(e.r||20))
  .sort((a,b)=>distance(a)-distance(b))[0]||null;
 return {...unit,shape,rotation:target?Math.atan2(target.y-origin.y,target.x-origin.x):unit.rotation||0,johnTarget:target};
}
function johnRunning(){return !!((S?.drag&&S.dragUnitName==='Johnny Fore'&&!S.bbArenaMagnet?.engaged)||(S?.anim?.positions?.['Johnny Fore']&&!S.anim.attackPose?.['Johnny Fore']&&!S.anim.bbArenaChainHeld?.['Johnny Fore']));}
// Apply one run-sequence correction, never per-frame scaling. Keep the pivot.
function johnRunPlacement(body){
 const {height,width,y}=body;
 return {height:height*JOHN_RUN_SCALE,width:width*JOHN_RUN_SCALE,y:y+height*(700/768)*(1-JOHN_RUN_SCALE)};
}
function johnReady(frames){return !!frames?.length&&frames.every(f=>f.complete&&f.naturalWidth>0)}
function johnRegisterSocket(flip,x,y,scale,w,h,spriteY){
 if(S?.anim?.attackPose?.['Johnny Fore']?.kind!=='john_bicycle')return;
 S.anim.johnGeometry={flip,x,y,scale,w,h,spriteY};
}
function johnPoint(g,sx,sy){
 const nx=(44+sx*(423/256))/512,ny=(61+sy*(423/256))/512;
 return {x:g.x+g.flip*g.scale*g.w*(nx-.5),y:g.y+g.scale*(5+g.spriteY+g.h*ny)};
}
function johnMix(a,b,p){return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p}}
function johnBallPoint(f,t){
 const g=S.anim?.johnGeometry||f.geometry;
 const catchPoint=johnPoint(g,222,23),releasePoint=johnPoint(g,240,106);
 if(t<JOHN_TIMING.release){
  // Charge at the moving free-hand socket; authored toss begins on frame 5.
  const sockets=[[0,100,136],[300,113,137],[375,181,81],[450,240,106],[525,240,106]];
  let k=1;while(k<sockets.length-1&&t>sockets[k][0])k++;
  const a=sockets[k-1],b=sockets[k],p=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
  return johnPoint(g,a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p);
 }
 if(t<JOHN_TIMING.kick){
  const p=Math.max(0,Math.min(1,(t-JOHN_TIMING.release)/(JOHN_TIMING.kick-JOHN_TIMING.release)));
  const q=johnMix(releasePoint,catchPoint,p);q.y-=Math.sin(Math.PI*p)*g.h*g.scale*.30;return q;
 }
 const p=Math.max(0,Math.min(1,(t-JOHN_TIMING.kick)/JOHN_TIMING.flight));
 return johnMix(f.kickPoint||catchPoint,f.to,p);
}
// Sample a finite tail along the real flight, never behind the kicking foot.
function johnTrailGeometry(f,t){
 if(t<JOHN_TIMING.kick||t>=JOHN_TIMING.impact)return null;
 const origin=f.kickPoint||johnPoint(S.anim?.johnGeometry||f.geometry,222,23);
 const head=johnBallPoint(f,t),dx=head.x-origin.x,dy=head.y-origin.y,dist=Math.hypot(dx,dy);
 if(dist<.5)return null;
 const length=Math.min(86,dist),ux=dx/dist,uy=dy/dist;
 return {head,tail:{x:head.x-ux*length,y:head.y-uy*length},ux,uy,length};
}
function johnGlow(ctx,x,y,r,a){
 if(!(a>0))return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba(220,255,231,'+(.85*a)+')');
 g.addColorStop(.2,'rgba(80,255,138,'+(.75*a)+')');
 g.addColorStop(.46,'rgba(11,211,92,'+(.34*a)+')');
 g.addColorStop(1,'rgba(0,176,73,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
const JOHN_CONTACT_MS=150;
function johnContactBeat(f,t){
 const age=t-JOHN_TIMING.kick;
 if(!f.kickPoint||age<0||age>=JOHN_CONTACT_MS)return null;
 return {point:f.kickPoint,progress:age/JOHN_CONTACT_MS,fade:1-age/JOHN_CONTACT_MS};
}
function johnKickCamera(f,now,view,reduced){
 const elapsed=now-f.start,beat=johnContactBeat(f,elapsed);
 if(beat){
  const age=beat.progress*JOHN_CONTACT_MS;
  return window.BlazingArenaCinematic.sample('IMPACT',{age,total:JOHN_CONTACT_MS,pan:0,
   caster:f.geometry,targets:[f.groundTarget],impactAge:age},view,reduced);
 }
 // The original foot-contact impulse precedes the projectile. A separate
 // short shot reads the real impact, including when a slow frame skips kick.
 if(!f.hit)return null;
 const age=elapsed-JOHN_TIMING.impact;
 return window.BlazingArenaCinematic.sample('IMPACT',{age,total:300,
  caster:f.geometry,targets:[f.groundTarget],impactAge:age},view,reduced);
}
function johnDrawContact(ctx,f,t){
 const beat=johnContactBeat(f,t);if(!beat)return;
 const {point:{x,y},progress:p,fade}=beat;
 ctx.save();ctx.globalCompositeOperation='lighter';
 johnGlow(ctx,x,y,22+25*p,.95*fade);
 ctx.strokeStyle='rgba(165,255,194,'+(.9*fade)+')';ctx.lineWidth=2.5*fade;
 ctx.beginPath();ctx.arc(x,y,5+30*p,0,Math.PI*2);ctx.stroke();
 const angle=Math.atan2(f.to.y-y,f.to.x-x);
 ctx.strokeStyle='rgba(245,255,246,'+fade+')';ctx.lineWidth=2.2*fade;ctx.lineCap='round';
 for(let i=0;i<7;i++){
  const a=angle+i*Math.PI*2/7,r=7+12*p,outer=r+(i%2?10:21)*fade;
  ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*outer,y+Math.sin(a)*outer);ctx.stroke();
 }
 ctx.restore();
}
function johnDrawBall(ctx,f,now){
 const t=now-f.start;if(t<150||t>JOHN_TIMING.total)return;
 johnDrawContact(ctx,f,t);
 const p=johnBallPoint(f,t),frames=JOHN_ART.vfx||[];
 const age=t-JOHN_TIMING.kick,hit=t>=JOHN_TIMING.impact;
 const index=hit?Math.min(11,8+Math.floor((t-JOHN_TIMING.impact)/100)):age>=0?4+Math.min(3,Math.floor(age/95)):Math.min(3,Math.floor((t-150)/125));
 const image=frames[index],size=hit?79:age>=0?54:31;
 const fade=hit?Math.max(0,1-(t-JOHN_TIMING.impact)/(JOHN_TIMING.total-JOHN_TIMING.impact)):1;
 const center=hit?f.to:p,trail=johnTrailGeometry(f,t);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=fade;
 if(trail){
  // A tapered emerald ribbon and a narrow white-hot core follow the projectile.
  const {head,tail,ux,uy,length}=trail,nx=-uy,ny=ux;
  const g=ctx.createLinearGradient(tail.x,tail.y,head.x,head.y);
  g.addColorStop(0,'rgba(0,180,60,0)');g.addColorStop(.45,'rgba(5,209,75,.34)');g.addColorStop(1,'rgba(137,255,181,.85)');
  const ribbon=width=>{ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.quadraticCurveTo(head.x-ux*length*.38+nx*width,head.y-uy*length*.38+ny*width,head.x+nx*width*.42,head.y+ny*width*.42);ctx.lineTo(head.x-nx*width*.42,head.y-ny*width*.42);ctx.quadraticCurveTo(head.x-ux*length*.38-nx*width,head.y-uy*length*.38-ny*width,tail.x,tail.y);ctx.closePath();ctx.fill();};
  ctx.fillStyle=g;ribbon(14);
  ctx.globalAlpha*=.72;ribbon(6);ctx.globalAlpha/=.72;
  const core=ctx.createLinearGradient(tail.x,tail.y,head.x,head.y);
  core.addColorStop(0,'rgba(167,255,200,0)');core.addColorStop(.65,'rgba(155,255,191,.42)');core.addColorStop(1,'rgba(239,255,240,.9)');
  ctx.strokeStyle=core;ctx.lineWidth=2.3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(head.x,head.y);ctx.stroke();
 }
 johnGlow(ctx,center.x,center.y,hit?57:age>=0?37:20,hit?.65:age>=0?.88:.45);
 ctx.restore();
 if(!image?.complete||!image.naturalWidth)return;
 ctx.save();ctx.translate(center.x,center.y);ctx.globalAlpha*=fade;
 if(age>=0&&!hit){const a=f.kickPoint||johnPoint(S.anim?.johnGeometry||f.geometry,222,23);ctx.rotate(Math.atan2(f.to.y-a.y,f.to.x-a.x));}
 ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();
}
function bbJohnnyBicycle(unitName,from,enemy,onImpact,onDone){
 const dir=enemy.x>=from.x?1:-1,scale=window.BlazingIronveil?.actorScale(from.y)??1;
 const pose={kind:'john_bicycle',start:performance.now(),duration:JOHN_TIMING.total,frameMs:JOHN_TIMING.frameMs};
 const fx={kind:'johnBicycleBall',start:performance.now(),actionToken:ACTIVE_ACTION_TOKEN,life:1,
  geometry:{flip:dir,x:from.x,y:from.y,scale:1,w:95*scale*JOHN_BODY_SCALE,h:95*scale*JOHN_BODY_SCALE,spriteY:12-95*scale+95*scale*(467/512)*(1-JOHN_BODY_SCALE)},
  targetRef:enemy,groundTarget:{x:enemy.x,y:enemy.y},
  to:{x:enemy.x,y:enemy.y-30*(window.BlazingIronveil?.actorScale(enemy.y)??1)},hit:false,kickPoint:null};
 S.floaters.push(fx);
 bbArenaCastTimeline(unitName,from,enemy,pose,[fx],(elapsed,now)=>{
  if(!fx.kickPoint&&elapsed>=JOHN_TIMING.kick)fx.kickPoint=johnPoint(S.anim?.johnGeometry||fx.geometry,222,23);
  if(!fx.hit&&elapsed>=JOHN_TIMING.impact){fx.hit=true;if(enemy.hp>0)onImpact?.();}
  return elapsed>=JOHN_TIMING.total;
 },onDone);
}
`;
export function withJohnnyQa(html){
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 patch('const UNIT_NAME_TO_ID=Object.freeze',`if(BB_NIO_QA){
  const base=UNIT_DATA.nio;
  UNIT_DATA.johnny_fore={...base,id:'johnny_fore',display_name:'Johnny Fore',title:'Emerald Striker',element:'Wind',
   combat:{...base.combat,mark:'J',basic_shape:{type:'circle',r:60},jutsu_shape:${JSON.stringify(johnJutsuShape)},chakra_start:4,chakra_max:8},
   abilities:{basic:{...base.abilities.basic,id:'golf_drive',name:'Golf Drive',delivery:'melee',target_mode:'single',single_target_selector:'nearest_in_shape'},
    jutsu:{...base.abilities.jutsu,id:'emerald_bicycle',name:'Emerald Bicycle Kick',cost:4,delivery:'projectile',target_mode:'single',single_target_selector:'nearest_in_shape',presentation:{...base.abilities.jutsu.presentation,runtime_driver:'bbJohnnyBicycle',body_facing_mode:'target_locked',projectile_origin_mode:'forward_facing'}}},
   render:{size_class:'standard',frame_registration:'fixed_canvas'},
   animation_standard:{version:'johnny-fore-qa-v1',canvas:{width:512,height:512,anchor_x:256,anchor_y:467},animations:{
    idle:{frames:${JSON.stringify(idle)},frame_ms:120,loop:true,events:[]},
    run:{frames:${JSON.stringify(run)},frame_ms:60,loop:true,events:[]},
    basic_attack:{frames:${JSON.stringify(basic)},frame_ms:70,loop:false,events:[{frame:8,event:'apply_melee'}]},
    recoil:{frames:${JSON.stringify(recoil)},frame_ms:60,loop:false,events:[]},
    jutsu:{frames:${JSON.stringify(jutsu)},frame_ms:75,loop:false,events:[{frame:13,event:'release_projectile'}]}}},
   assets:{art:'card-art.webp',card:'card-art.webp',summon_art:'card-art.webp',team_art_clean:'card-art.webp',jutsu_art:'jutsu-art.webp'}};
 }
 const UNIT_NAME_TO_ID=Object.freeze`);
 patch('const NIO_IDLE_FRAMES=',''+johnRuntime+'\nconst NIO_IDLE_FRAMES=');
 patch('function unitIdleFrames(name){',`function unitIdleFrames(name){
 if(name==='Johnny Fore')return johnRunning()&&johnReady(JOHN_ART.run)?JOHN_ART.run:JOHN_ART.idle;`);
 patch('function unitAttackFrames(name,kind){',`function unitAttackFrames(name,kind){
 if(name==='Johnny Fore')return ['jutsu','special','john_bicycle'].includes(kind)?JOHN_ART.jutsu:JOHN_ART.basic;`);
 patch("BB_NIO_QA?['nio']:[]","BB_NIO_QA?['nio','johnny_fore']:[]");
 patch("BB_NIO_QA?['Nio']:[]","BB_NIO_QA?['Nio','Johnny Fore']:[]");
 // Preserve existing test fronts and saved teams; new QA sessions get John as Nio's reserve.
 patch("BB_NIO_QA?['Nio',null,'Itachi',null,'Sadao Maou',null]","BB_NIO_QA?['Nio','Johnny Fore','Itachi',null,'Sadao Maou',null]");
 patch("if(name==='Nio'&&S.anim?.attackPose?.Nio?.kind==='nio_kamehameha')visual=null;","if(name==='Johnny Fore'&&S.anim?.attackPose?.['Johnny Fore']?.kind==='john_bicycle')visual=null;\n if(name==='Nio'&&S.anim?.attackPose?.Nio?.kind==='nio_kamehameha')visual=null;");
 patch("let scale=visual?.scale||1,rot=visual?.rot||0,lift=visual?.lift||0;","let scale=name==='Johnny Fore'?1:(visual?.scale||1),rot=visual?.rot||0,lift=visual?.lift||0;");
 patch("if(active && !visual){","if(active && !visual && name!=='Johnny Fore'){");
 patch("const ghostFrames=name==='Itachi'?","const ghostFrames=name==='Johnny Fore'?JOHN_ART.idle:name==='Itachi'?");
 patch("if(name!=='Nio'&&name!=='Lebee'","if(name!=='Johnny Fore'&&name!=='Nio'&&name!=='Lebee'");
 patch("let frameIndex=name==='Nio'?","let frameIndex=name==='Johnny Fore'?Math.floor(elapsedMs/(idleFrames===JOHN_ART.run?60:120))%idleFrames.length:name==='Nio'?");
 patch("h=bbApprovedBody.height;w=bbApprovedBody.width;spriteY=bbApprovedBody.y;","const bbJohnnyBody=name==='Johnny Fore'&&JOHN_ART.run?.includes(sprite)?johnRunPlacement(bbApprovedBody):bbApprovedBody;h=bbJohnnyBody.height;w=bbJohnnyBody.width;spriteY=bbJohnnyBody.y;\n   if(!bbShadowPass&&name==='Johnny Fore')johnRegisterSocket(directionalFlip,x,y-lift,scale*activePulse*bbRoadDepthScale*bbRoadCameraCompensation*bbFighterVisualScale,w,h,spriteY);");

 patch("duration:name==='Sadao Maou'?600:strong?230:180","duration:name==='Johnny Fore'?360:name==='Sadao Maou'?600:strong?230:180");
 patch("       let t=elapsed/fx.duration;\n       let bump=Math.sin(t*Math.PI);","       let t=elapsed/fx.duration;\n       let bump=name==='Johnny Fore'?0:Math.sin(t*Math.PI);");
 patch(" if(!visual&&name==='Sadao Maou'&&fx?.kind==='hit'){",` if(name==='Johnny Fore'&&fx?.kind==='hit'){
   const age=window.BlazingArenaShadows.frameTime-fx.start;
   if(age>=0&&age<fx.duration){const f=JOHN_ART.recoil[Math.min(5,Math.floor(age/fx.duration*6))];if(f?.complete&&f.naturalWidth>0)sprite=f;}
 }
 if(!visual&&name==='Sadao Maou'&&fx?.kind==='hit'){`);
 patch("const basic=actor?.name?((actor.name==='Nio'||(BB_NIO_QA&&actor.name==='Itachi'))","const basic=actor?.name?((actor.name==='Johnny Fore'||actor.name==='Nio'||(BB_NIO_QA&&actor.name==='Itachi'))");
 patch('function attackProxy(u){',`function attackProxy(u){
  if(u.name==='Johnny Fore'&&S.action==='jutsu'){
    const pair=S.ready?.kind==='pair'?S.ready.ref:null,pos=pair?actorPos(pair,u):null;
    if(pos)return johnAim(pos,u,attackShape(u),S.enemies||[]);
  }`);
 patch('function previewHits(a,u,b){',`function previewHits(a,u,b){
  if(u.name==='Johnny Fore'&&S.action==='jutsu'){
    const target=u.johnTarget;
    return !!target&&hits(a,u,b)&&(b===target||(Math.abs(b.x-target.x)<.01&&Math.abs(b.y-target.y)<.01));
  }`);
 patch("['Nio','Itachi'].includes(activeUnit.name)?0:-22","(['Nio','Itachi'].includes(activeUnit.name)||(activeUnit.name==='Johnny Fore'&&jutsu))?0:-22");
 patch(" const bbNioShot=S.floaters?.find", " const bbJohnShot=S.floaters?.find(f=>f.kind==='johnBicycleBall'&&actionTokenAlive(f.actionToken));\n const bbNioShot=S.floaters?.find");
 patch("bbArenaMaouShot(bbMaouShot,performance.now(),bbShotView,bbReduced):null);","bbArenaMaouShot(bbMaouShot,performance.now(),bbShotView,bbReduced):bbJohnShot?johnKickCamera(bbJohnShot,performance.now(),bbShotView,bbReduced):null);");
 patch("if(useJutsu&&u.name==='Nio')targets=targets.filter(e=>e===proxy.nioBeamTarget);","if(useJutsu&&u.name==='Johnny Fore')targets=targets.filter(e=>e===proxy.johnTarget);\n if(useJutsu&&u.name==='Nio')targets=targets.filter(e=>e===proxy.nioBeamTarget);");
 patch("const runActiveJutsu=u.name==='Nio'?","const runActiveJutsu=u.name==='Johnny Fore'?bbJohnnyBicycle:u.name==='Nio'?");
 patch("const activeTarget=(u.name==='Nio'||","const activeTarget=(u.name==='Johnny Fore'||u.name==='Nio'||");
 patch("   if(f.kind==='nioEnergyBeam'){","   if(f.kind==='johnBicycleBall'){if(actionTokenAlive(f.actionToken))johnDrawBall(ctx,f,performance.now());\n   }else if(f.kind==='nioEnergyBeam'){");
 patch("...(unit.name==='Sadao Maou'?MAOU_RUNTIME.all():[])","...(unit.name==='Sadao Maou'?MAOU_RUNTIME.all():[]),...(unit.name==='Johnny Fore'?[...JOHN_ART.idle,...JOHN_ART.run,...JOHN_ART.jutsu,...JOHN_ART.vfx,...JOHN_ART.recoil]:[])");
 // Ground indicators are drawn once, after ground shadows and before ANY body.
 const hpStart=html.indexOf(' S.enemies.forEach(e=>{\n   if(e.hp<=0)return;\n   if(renderWhileKO(e.name))return;');
 const hpEnd=html.indexOf('\n S.floaters.forEach(f=>{',hpStart);
 if(hpStart<0||hpEnd<0)throw Error('Arena resource pass anchor missing');
 const enemyResources=html.slice(hpStart,hpEnd);
 patch(enemyResources,'');
 patch('   const linkState=playerLinkState(p);\n   drawPlayerResources(pos,u,linkState,selected,p);',`   const linkState=playerLinkState(p);
   if(linkState.linked)window.BlazingBattlefieldRenderer.drawOverheadLinkIcon(ctx,{x:pos.x,y:playerSpriteTopY(p,selected)-10,strength:linkVisualStrength(p)});`);
 patch(' // BODY PASS — depth sorted.',` // RESOURCE PASS — beneath every depth-sorted body, never across a front actor.
 for(const item of scene){
   if(item.kind==='player'&&item.unit.hp>0){
     window.BlazingBattleDock?.drawArenaSwapPulse(ctx,item.pair,item.pos);
     drawPlayerResources(item.pos,item.unit);
   }
 }
 ${enemyResources.replaceAll('pos.y+29','pos.y+13')}
 // BODY PASS — depth sorted.`);
 patch(' // HUD PASS — stays readable above the depth-sorted bodies.',' // OVERHEAD PASS — support/link cues only; foot resources already drawn.');
 patch('src="runtime/rendering/blazing-archive-hud.js"','src="runtime/rendering/blazing-archive-hud-ironveil.js"');
 return html;
}
// Preserve existing archive artwork but fit the two rows below the foot pivot.
export function withArenaResourceSpacing(code){
 const patch=(a,b)=>{code=replaceOne(code,a,b)};
 patch('y:args.y+20,ratio:hpRatio,width:34','y:args.y+13,ratio:hpRatio,width:34');
 patch('    drawChakra(ctx,{x:args.x,y:args.y+25,chakra:args.chakra,maxChakra:args.maxChakra});','    // Arena chakra is drawn once in the command rail; health stays on the field.');
 patch('y:y+20,ratio,width:34','y:y+13,ratio,width:34');
 return code;
}
export async function addJohnnyQa(html){
 await fs.cp('_not_for_runtime/johnny-qa/runtime','dist/'+assets,{recursive:true});
 const hud='dist/runtime/rendering/blazing-archive-hud';
 await fs.writeFile(hud+'-ironveil.js',withArenaResourceSpacing(await fs.readFile(hud+'.js','utf8')));
 return withJohnnyQa(html);
}
