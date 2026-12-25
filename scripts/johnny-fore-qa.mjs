import fs from 'node:fs/promises';
import { replaceOne } from './widescreen-preview-entry.mjs';

const assets='assets/characters/johnny_fore';
const paths=(action,count)=>Array.from({length:count},(_,i)=>action+'/frame_'+String(i+1).padStart(2,'0')+'.webp');
const idle=paths('idle',12),run=paths('run',8),basic=paths('attack',16),jutsu=paths('jutsu',25),vfx=paths('vfx',12),recoil=paths('recoil',6);
const allPaths=Object.fromEntries(Object.entries({idle,run,basic,jutsu,vfx,recoil}).map(([k,a])=>[k,a.map(p=>assets+'/'+p)]));
// Source coordinates in the approved 256-square sheet. Every cell receives
// the same 423/256 transform and (+44,+61) registration in the 512 canvas.
export const johnTimings=Object.freeze({frameMs:75,release:525,kick:900,flight:370,impact:1270,total:1875});
export const johnRuntime=`
const JOHN_TIMING=${JSON.stringify(johnTimings)};
const JOHN_ART=window.BlazingPreview.qa?Object.fromEntries(Object.entries(${JSON.stringify(allPaths)}).map(([k,p])=>[k,window.BlazingFrameRuntime.loadFrames(p)])):{};
function johnRunning(){return !!((S?.drag&&S.dragUnitName==='Johnny Fore'&&!S.bbArenaMagnet?.engaged)||(S?.anim?.positions?.['Johnny Fore']&&!S.anim.attackPose?.['Johnny Fore']&&!S.anim.bbArenaChainHeld?.['Johnny Fore']));}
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
function johnDrawBall(ctx,f,now){
 const t=now-f.start;if(t<150||t>JOHN_TIMING.total)return;
 const p=johnBallPoint(f,t),frames=JOHN_ART.vfx||[];
 const age=t-JOHN_TIMING.kick,hit=t>=JOHN_TIMING.impact;
 const index=hit?Math.min(11,8+Math.floor((t-JOHN_TIMING.impact)/100)):age>=0?4+Math.min(3,Math.floor(age/95)):Math.min(3,Math.floor((t-150)/125));
 const image=frames[index],size=hit?79:age>=0?49:31;
 if(!image?.complete||!image.naturalWidth)return;
 ctx.save();ctx.translate(hit?f.to.x:p.x,hit?f.to.y:p.y);
 if(age>=0&&!hit){const a=f.kickPoint||f.geometry;ctx.rotate(Math.atan2(f.to.y-a.y,f.to.x-a.x));}
 if(hit)ctx.globalAlpha*=Math.max(0,1-(t-JOHN_TIMING.impact)/(JOHN_TIMING.total-JOHN_TIMING.impact));
 ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();
}
function bbJohnnyBicycle(unitName,from,enemy,onImpact,onDone){
 const dir=enemy.x>=from.x?1:-1,scale=window.BlazingIronveil?.actorScale(from.y)??1;
 const pose={kind:'john_bicycle',start:performance.now(),duration:JOHN_TIMING.total,frameMs:JOHN_TIMING.frameMs};
 const fx={kind:'johnBicycleBall',start:performance.now(),actionToken:ACTIVE_ACTION_TOKEN,life:1,
  geometry:{flip:dir,x:from.x,y:from.y,scale:1,w:95*scale,h:95*scale,spriteY:12-95*scale},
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
   combat:{...base.combat,mark:'J',basic_shape:{type:'circle',r:60},jutsu_shape:{type:'circle',r:230},chakra_start:4,chakra_max:8},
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
 patch("if(name!=='Nio'&&name!=='Lebee'","if(name!=='Johnny Fore'&&name!=='Nio'&&name!=='Lebee'");
 patch("let frameIndex=name==='Nio'?","let frameIndex=name==='Johnny Fore'?Math.floor(elapsedMs/(idleFrames===JOHN_ART.run?60:120))%idleFrames.length:name==='Nio'?");
 patch("h=bbApprovedBody.height;w=bbApprovedBody.width;spriteY=bbApprovedBody.y;","h=bbApprovedBody.height;w=bbApprovedBody.width;spriteY=bbApprovedBody.y;\n   if(!bbShadowPass&&name==='Johnny Fore')johnRegisterSocket(directionalFlip,x,y-lift,scale*activePulse*bbRoadDepthScale*bbRoadCameraCompensation*bbFighterVisualScale,w,h,spriteY);");

 patch("duration:name==='Sadao Maou'?600:strong?230:180","duration:name==='Johnny Fore'?360:name==='Sadao Maou'?600:strong?230:180");
 patch("       let t=elapsed/fx.duration;\n       let bump=Math.sin(t*Math.PI);","       let t=elapsed/fx.duration;\n       let bump=name==='Johnny Fore'?0:Math.sin(t*Math.PI);");
 patch(" if(!visual&&name==='Sadao Maou'&&fx?.kind==='hit'){",` if(name==='Johnny Fore'&&fx?.kind==='hit'){
   const age=window.BlazingArenaShadows.frameTime-fx.start;
   if(age>=0&&age<fx.duration){const f=JOHN_ART.recoil[Math.min(5,Math.floor(age/fx.duration*6))];if(f?.complete&&f.naturalWidth>0)sprite=f;}
 }
 if(!visual&&name==='Sadao Maou'&&fx?.kind==='hit'){`);
 patch("const basic=actor?.name?((actor.name==='Nio'||(BB_NIO_QA&&actor.name==='Itachi'))","const basic=actor?.name?((actor.name==='Johnny Fore'||actor.name==='Nio'||(BB_NIO_QA&&actor.name==='Itachi'))");
 patch("if(useJutsu&&u.name==='Nio')targets=targets.filter(e=>e===proxy.nioBeamTarget);","if(useJutsu&&u.name==='Johnny Fore')targets=targets.sort((a,b)=>d(p,a)-d(p,b)).slice(0,1);\n if(useJutsu&&u.name==='Nio')targets=targets.filter(e=>e===proxy.nioBeamTarget);");
 patch("const runActiveJutsu=u.name==='Nio'?","const runActiveJutsu=u.name==='Johnny Fore'?bbJohnnyBicycle:u.name==='Nio'?");
 patch("const activeTarget=(u.name==='Nio'||","const activeTarget=(u.name==='Johnny Fore'||u.name==='Nio'||");
 patch("   if(f.kind==='nioEnergyBeam'){","   if(f.kind==='johnBicycleBall'){if(actionTokenAlive(f.actionToken))johnDrawBall(ctx,f,performance.now());\n   }else if(f.kind==='nioEnergyBeam'){");
 patch("...(unit.name==='Sadao Maou'?MAOU_RUNTIME.all():[])","...(unit.name==='Sadao Maou'?MAOU_RUNTIME.all():[]),...(unit.name==='Johnny Fore'?[...JOHN_ART.idle,...JOHN_ART.run,...JOHN_ART.jutsu,...JOHN_ART.vfx,...JOHN_ART.recoil]:[])");
 return html;
}
export async function addJohnnyQa(html){
 await fs.cp('_not_for_runtime/johnny-qa/runtime','dist/'+assets,{recursive:true});
 return withJohnnyQa(html);
}
