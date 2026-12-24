import fs from 'node:fs/promises';
import { replaceOne } from './widescreen-preview-entry.mjs';

const source = '_not_for_runtime/nio-qa/runtime';
const assets = 'assets/characters/nio';
const frameEnds = [250, 400, 550, 730, 880, 1030, 1230, 1600];
const idlePaths = frameEnds.map((_, i) => `${assets}/idle/frame_${String(i + 1).padStart(2, '0')}.png`);
const card = `${assets}/card-art.webp`;
const actionPaths = action => Array.from({length:8}, (_, i) => `${action}/frame_${String(i+1).padStart(2,'0')}.png`);
const runPaths=actionPaths('run');
const attackPaths=actionPaths('attack');
const castPaths=Array.from({length:6},(_,i)=>'jutsu/frame_'+String(i+1).padStart(2,'0')+'.png');

export async function addNioQa(entry) {
  await fs.cp(source, 'dist/' + assets, { recursive: true });
  const patch = (before, after) => { entry = replaceOne(entry, before, after); };

  // The existing basic attack and stats remain untouched; Nio alone gets a ranged single-target Jutsu.
  patch('const UNIT_DATA=window.BLAZING_UNIT_DATA||{};', `const UNIT_DATA=window.BLAZING_UNIT_DATA||{};
const BB_NIO_QA=window.BlazingPreview.qa;
if(BB_NIO_QA){
 const {schema_version,role,archetype,element,rarity,stats,combat,abilities}=UNIT_DATA.crimson;
 UNIT_DATA.nio={
  schema_version,id:'nio',display_name:'Nio',role,archetype,element,rarity,stats,
  combat:{...combat,mark:'N',jutsu_shape:{type:'circle',r:220}},
  collection:{owned:true,inventory_visible:true,battle_ready:true},
  render:{size_class:'standard',frame_registration:'fixed_canvas'},
  abilities:{basic:{...abilities.basic,name:'Power Punch',presentation:{...abilities.basic.presentation,melee_animation_kind:'basic_attack'}},jutsu:{...abilities.jutsu,id:'kamehameha',name:'Kamehameha',delivery:'projectile',target_mode:'single',single_target_selector:'nearest_in_shape',presentation:{...abilities.jutsu.presentation,runtime_driver:'animateNioEnergyBeam',body_facing_mode:'target_locked',projectile_origin_mode:'forward_facing'}}},
  animation_standard:{version:'nio-arena-action-qa-v3',canvas:{width:512,height:768,anchor_x:256,anchor_y:700},animations:{
   run:{frames:${JSON.stringify(runPaths)},frame_ms:60,loop:true,events:[]},
   basic_attack:{frames:${JSON.stringify(attackPaths)},frame_ms:90,loop:false,events:[{frame:5,event:'apply_melee'}]},
   jutsu:{frames:${JSON.stringify(castPaths)},frame_ms:100,loop:false,events:[{frame:4,event:'release_projectile'}]}
  }},
  assets:{art:'card-art.webp',card:'card-art.webp',summon_art:'card-art.webp',team_art_clean:${JSON.stringify(card)}}
 };
}`);
  patch('function unitIdleFrames(name){', `const NIO_IDLE_FRAMES=window.BlazingPreview.qa
 ? window.BlazingFrameRuntime.loadFrames(${JSON.stringify(idlePaths)}) : [];
const NIO_RUN_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(runPaths.map(p=>assets+'/'+p+'?v=ninja-run-v2'))}):[];
const NIO_ATTACK_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(attackPaths.map(p=>assets+'/'+p))}):[];
const NIO_CAST_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(castPaths.map(p=>assets+'/'+p))}):[];
window.BB_NIO_QA_ACTION_FRAMES=window.BlazingPreview.qa?[NIO_RUN_FRAMES,NIO_ATTACK_FRAMES,NIO_CAST_FRAMES]:[];
const NIO_IDLE_FRAME_ENDS=${JSON.stringify(frameEnds)};
function nioRunning(){
 return !!((S?.drag&&S.dragUnitName==='Nio'&&!S.bbArenaMagnet?.engaged)||(S?.anim?.positions?.Nio&&!S.anim.attackPose?.Nio&&!S.anim.bbArenaChainHeld?.Nio));
}
function nioRunFrameIndex(elapsedMs){return Math.floor(Math.max(0,elapsedMs)/60)%8;}
function nioFramesReady(frames){return frames.length===8&&frames.every(frame=>frame.complete&&frame.naturalWidth>0);}

function nioIdleFrameIndex(elapsedMs){
 const loopMs=NIO_IDLE_FRAME_ENDS.at(-1);
 return NIO_IDLE_FRAME_ENDS.findIndex(end=>elapsedMs%loopMs<end);
}
function unitIdleFrames(name){
 if(name==='Nio')return nioRunning()&&nioFramesReady(NIO_RUN_FRAMES)?NIO_RUN_FRAMES:NIO_IDLE_FRAMES;`);
  patch('function unitAttackFrames(name,kind){', `function unitAttackFrames(name,kind){
 if(name==='Nio'&&['jutsu','special','nio_kamehameha'].includes(kind))return NIO_CAST_FRAMES;
 if(name==='Nio'&&['punch','kick','basic','basic_attack','normal','attack','melee_lunge','melee_clean'].includes(kind||'punch'))return NIO_ATTACK_FRAMES;`);
  // Use the same engine-facing lock, lifecycle, and one-shot damage callback as
  // other ranged Jutsu. The effect descriptor is not part of the body sprite.
  patch('function unitAttackFrames(name,kind){', `function animateNioEnergyBeam(unitName,from,enemy,onImpact,onDone){
 const token=ACTIVE_ACTION_TOKEN,state=ensureAnimState(),timing=window.BlazingNioBeam.timing;
 if(!state.attackPose)state.attackPose={};
 const start=performance.now();
 state.attackPose[unitName]={kind:'nio_kamehameha',start,duration:timing.total,frameMs:100,frameSequence:[0,1,1,1,2,2,2,3,4,4,4,4,4,4,4,4,5,5,5,5]};
 const facing=window.BlazingAttackPresentation.lockFacing(state,unitName,from,enemy);
 const dir=Math.cos(facing)<0?-1:1;
 const fx={kind:'nioEnergyBeam',actionToken:token,start,life:1,
  actor:{x:from.x,y:from.y},target:{x:enemy.x,y:enemy.y},
  charge:{x:from.x-dir*15,y:from.y-45},
  thrust:{x:from.x+dir*20,y:from.y-56},
  from:{x:from.x+dir*33,y:from.y-66},
  to:{x:enemy.x,y:enemy.y-34}};
 S.floaters.push(fx);
 function clear(){
  S.floaters=S.floaters.filter(item=>item!==fx);
  const active=ensureAnimState();if(active.attackPose)delete active.attackPose[unitName];
  window.BlazingAttackPresentation.clearFacing(active,unitName);
 }
 setTimeout(()=>{
  if(!actionTokenAlive(token))return;
  try{onImpact&&onImpact()}catch(error){console.error('Nio Kamehameha impact failed:',error);clear();recoverAction('Nio Kamehameha impact');return;}
 },timing.charge+timing.travel);
 setTimeout(()=>{
  if(!actionTokenAlive(token))return;
  clear();
  try{onDone&&onDone()}catch(error){console.error('Nio Kamehameha completion failed:',error);recoverAction('Nio Kamehameha completion')}
 },timing.total);
}
function unitAttackFrames(name,kind){`);
  patch("const basic=actor?.name?canonicalUnit(actor.name)?.abilities?.basic:null;",
    "const basic=actor?.name?(actor.name==='Nio'&&S.action==='jutsu'?canonicalUnit(actor.name)?.abilities?.jutsu:canonicalUnit(actor.name)?.abilities?.basic):null;");
  patch("if(useJutsu&&(u.name==='Sadao Maou'||u.name==='Sub-Zero'))",
    "if(useJutsu&&(u.name==='Nio'||u.name==='Sadao Maou'||u.name==='Sub-Zero'))");
  patch("const runActiveJutsu=u.name==='Sadao Maou'?",
    "const runActiveJutsu=u.name==='Nio'?animateNioEnergyBeam:u.name==='Sadao Maou'?");
  patch("const activeTarget=(u.name==='Sadao Maou'||",
    "const activeTarget=(u.name==='Nio'||u.name==='Sadao Maou'||");
  patch("   if(f.kind==='maouDemonBurst'){",
    "   if(f.kind==='nioEnergyBeam'){if(actionTokenAlive(f.actionToken))window.BlazingNioBeam.draw(ctx,f,performance.now(),window.matchMedia('(prefers-reduced-motion: reduce)').matches);\n   }else if(f.kind==='maouDemonBurst'){");
  patch("   .concat(window.BB_MAOU_TEST?['sadao_maou_mgronald']:[])",
    "   .concat(window.BB_MAOU_TEST?['sadao_maou_mgronald']:[],BB_NIO_QA?['nio']:[])");
  patch(".concat(window.BB_MAOU_TEST?['Sadao Maou']:[]));\nconst DEFAULT_ACTIVE_TEAM",
    ".concat(window.BB_MAOU_TEST?['Sadao Maou']:[],BB_NIO_QA?['Nio']:[]));\nconst DEFAULT_ACTIVE_TEAM");
  patch('const DEFAULT_ACTIVE_TEAM=Object.freeze(window.BB_MAOU_TEST?',
    "const DEFAULT_ACTIVE_TEAM=Object.freeze(BB_NIO_QA?['Nio',null,'Itachi',null,'Sadao Maou',null]:window.BB_MAOU_TEST?");
  patch('let frameIndex=Math.floor((performance.now()+idlePhase*7)/idleMs)%idleFrames.length;',
    "const elapsedMs=performance.now()+idlePhase*7;\n   let frameIndex=name==='Nio'?(idleFrames===NIO_RUN_FRAMES?nioRunFrameIndex(elapsedMs):nioIdleFrameIndex(elapsedMs)):Math.floor(elapsedMs/idleMs)%idleFrames.length;");
  patch("if(name!=='Lebee'&&name!=='Egyptian Gaara'&&name!=='Solar Pharaoh Naruto'){",
    "if(name!=='Nio'&&name!=='Lebee'&&name!=='Egyptian Gaara'&&name!=='Solar Pharaoh Naruto'){");
  return entry;
}

