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

  // Nio alone uses a circular melee field and horizontal single-target beam.
  patch('const UNIT_DATA=window.BLAZING_UNIT_DATA||{};', `const UNIT_DATA=window.BLAZING_UNIT_DATA||{};
const BB_NIO_QA=window.BlazingPreview.qa;
if(BB_NIO_QA){
 if(UNIT_DATA.itachi?.combat){
  const itachi=UNIT_DATA.itachi;
  const {single_target_selector,...basic}=itachi.abilities.basic;
  UNIT_DATA.itachi={...itachi,combat:{...itachi.combat,basic_shape:{type:'circle',r:180}},abilities:{...itachi.abilities,basic:{...basic,target_mode:'area'}}};
 }
 if(UNIT_DATA.sadao_maou_mgronald?.abilities?.jutsu){
  const maou=UNIT_DATA.sadao_maou_mgronald;
  UNIT_DATA.sadao_maou_mgronald={...maou,abilities:{...maou.abilities,jutsu:{...maou.abilities.jutsu,name:"Demon King’s Awakening"}}};
 }

 UNIT_DATA.nio={
  schema_version:3,id:'nio',display_name:'Nio',role:'playable',archetype:'assassin_melee',element:'Fire',rarity:'Legendary',
  stats:{level:1,hp:72,attack:42,defense:26,speed:76},
  combat:{movement_range:96,chakra_max:8,chakra_start:2,mark:'N',basic_shape:{type:'circle',r:43},jutsu_shape:{type:'rect',w:220,h:64,offset_x:110}},
  collection:{owned:true,inventory_visible:true,battle_ready:true},
  render:{size_class:'standard',frame_registration:'fixed_canvas'},
  abilities:{basic:{id:'basic_strike',name:'Power Punch',damage_multiplier:1,chakra_gain:1,delivery:'melee',presentation:{melee_animation_kind:'basic_attack'}},jutsu:{cost:4,damage_multiplier:1.9,category:'jutsu',ultimate:false,id:'kamehameha',name:'Kamehameha',delivery:'projectile',target_mode:'single',single_target_selector:'nearest_in_shape',presentation:{runtime_driver:'animateNioEnergyBeam',body_facing_mode:'target_locked',projectile_origin_mode:'forward_facing'}}},
  animation_standard:{version:'nio-arena-action-qa-v3',canvas:{width:512,height:768,anchor_x:256,anchor_y:700},animations:{
   run:{frames:${JSON.stringify(runPaths)},frame_ms:60,loop:true,events:[]},
   basic_attack:{frames:${JSON.stringify(attackPaths)},frame_ms:90,loop:false,events:[{frame:5,event:'apply_melee'}]},
   jutsu:{frames:${JSON.stringify(castPaths)},frame_ms:100,loop:false,events:[{frame:4,event:'release_projectile'}]}
  }},
  assets:{art:'card-art.webp',card:'card-art.webp',summon_art:'card-art.webp',team_art_clean:${JSON.stringify(card)}}
 };
 // QA only: playable roster starts at half chakra except Itachi, whose test start is full.
 for(const [id,unit] of Object.entries(UNIT_DATA))if(unit?.role==='playable'&&unit.combat){
   UNIT_DATA[id]={...unit,combat:{...unit.combat,chakra_start:id==='itachi'?8:4,chakra_max:8}};
 }
}`);
  patch('function unitIdleFrames(name){', `const NIO_IDLE_FRAMES=window.BlazingPreview.qa
 ? window.BlazingFrameRuntime.loadFrames(${JSON.stringify(idlePaths)},{defer:document.documentElement.hasAttribute('data-bb-unified')}):[];
const NIO_RUN_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(runPaths.map(p=>assets+'/'+p+'?v=ninja-run-v2'))},{defer:document.documentElement.hasAttribute('data-bb-unified')}):[];
const NIO_ATTACK_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(attackPaths.map(p=>assets+'/'+p))},{defer:document.documentElement.hasAttribute('data-bb-unified')}):[];
const NIO_CAST_FRAMES=window.BlazingPreview.qa?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(castPaths.map(p=>assets+'/'+p))},{defer:document.documentElement.hasAttribute('data-bb-unified')}):[];
window.BlazingFrameRuntime.registerEncounterFrames('Nio',()=>[NIO_IDLE_FRAMES,NIO_RUN_FRAMES,NIO_ATTACK_FRAMES,NIO_CAST_FRAMES]);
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
  // Keep the existing mitigation/rounding for the full Jutsu. Convert each
  // quarter of the resolved amount back to a raw engine input; the normal
  // damage_target path applies defense exactly once per pulse without rounding drift.
  patch('function unitAttackFrames(name,kind){', `function splitNioPulseDamage(raw,defense,combat=window.BlazingCombatRuntime){
 const count=window.BlazingNioBeam.pulseOffsets.length;
 const total=combat.mitigatedDamage(raw,defense).damage;
 const base=Math.floor(total/count),remainder=total%count;
 const scale=1-combat.defenseMitigation(defense);
 return Array.from({length:count},(_,i)=>(base+(i<remainder?1:0))/scale);
}
function animateNioEnergyBeam(unitName,from,enemy,onImpact,onDone){
 const token=ACTIVE_ACTION_TOKEN,state=ensureAnimState(),timing=window.BlazingNioBeam.timing;
 if(!state.attackPose)state.attackPose={};
 const start=performance.now();
 state.attackPose[unitName]={kind:'nio_kamehameha',start,duration:timing.total,frameMs:100,frameSequence:[0,1,1,1,2,2,2,3,4,4,4,4,4,4,4,4,5,5,5,5]};
 const dir=enemy.x<from.x?-1:1;
 window.BlazingAttackPresentation.lockRotation(state,unitName,dir<0?Math.PI:0);
 const visualScale=window.BlazingIronveil?.actorScale(from.y)??1;
 const source=window.BlazingArenaAnchors.body(from,{name:unitName},dir).attack;
 const chest=window.BlazingArenaAnchors.body(enemy,enemy).chest;
 const beamY=source.y;
 const fx={kind:'nioEnergyBeam',actionToken:token,start,life:1,hitCount:0,lastImpactAt:null,targetRef:enemy,
  actor:{x:from.x,y:from.y},target:{x:enemy.x,y:enemy.y},
  charge:{x:from.x-dir*15*visualScale,y:from.y-45*visualScale},
  thrust:{x:from.x+dir*20*visualScale,y:beamY},
  from:source,
  to:chest};
 S.floaters.push(fx);
 function clear(){
  S.floaters=S.floaters.filter(item=>item!==fx);
  const active=ensureAnimState();if(active.attackPose)delete active.attackPose[unitName];
  window.BlazingAttackPresentation.clearFacing(active,unitName);
 }
 window.BlazingNioBeam.pulseOffsets.forEach((offset,index)=>setTimeout(()=>{
  if(!actionTokenAlive(token)||enemy.hp<=0)return;
  try{
   if(onImpact?.(index)!==false){fx.hitCount++;fx.lastImpactAt=performance.now();}
  }catch(error){console.error('Nio Kamehameha impact failed:',error);clear();recoverAction('Nio Kamehameha impact');}
 },offset));
 setTimeout(()=>{
  if(!actionTokenAlive(token))return;
  clear();
  try{onDone&&onDone()}catch(error){console.error('Nio Kamehameha completion failed:',error);recoverAction('Nio Kamehameha completion')}
 },timing.total);
}
function unitAttackFrames(name,kind){`);
  // Use the same proxy for the ground preview, target highlight and commit.
  // Test both horizontal lanes with the real rectangle; no diagonal aiming.
  patch('function attackProxy(u){', `function attackProxy(u){
  if(u.name==='Nio'&&S.action==='jutsu'){
    const pair=S.ready?.kind==='pair'?S.ready.ref:null;
    const shape=attackShape(u),pos=pair?actorPos(pair,u):null;
    if(pos){
      const eligible=(S.enemies||[]).filter(e=>e&&e.hp>0).map(e=>({e,rotation:e.x<pos.x?Math.PI:0}))
        .filter(({e,rotation})=>hits(pos,{shape,rotation},e)).sort((a,b)=>d(pos,a.e)-d(pos,b.e));
      const target=eligible[0]?.e;
      const rotation=eligible[0]?.rotation??(Math.cos(u.rotation||0)<0?Math.PI:0);
      return {...u,shape,rotation,nioBeamTarget:target||null};
    }
  }`);
  patch("const basic=actor?.name?canonicalUnit(actor.name)?.abilities?.basic:null;",
    "const basic=actor?.name?(actor.name==='Nio'&&S.action==='jutsu'?canonicalUnit(actor.name)?.abilities?.jutsu:canonicalUnit(actor.name)?.abilities?.basic):null;");
  patch("if(useJutsu&&(u.name==='Sadao Maou'||u.name==='Sub-Zero'))",
    "if(useJutsu&&u.name==='Nio')targets=targets.filter(e=>e===proxy.nioBeamTarget);\n if(useJutsu&&(u.name==='Sadao Maou'||u.name==='Sub-Zero'))");
  patch('function previewHits(a,u,b){', `function previewHits(a,u,b){
  if(u.name==='Nio'&&S.action==='jutsu'){
    const target=u.nioBeamTarget;
    return !!target&&hits(a,u,b)&&(b===target||(Math.abs(b.x-target.x)<.01&&Math.abs(b.y-target.y)<.01));
  }`);
  patch("const runActiveJutsu=u.name==='Sadao Maou'?",
    "const runActiveJutsu=u.name==='Nio'?animateNioEnergyBeam:u.name==='Sadao Maou'?");
  patch("const activeTarget=(u.name==='Sadao Maou'||",
    "const activeTarget=(u.name==='Nio'||u.name==='Sadao Maou'||");
  patch("   const activeFrom=from;\n   const activeTarget=", "   const nioPulseDamage=u.name==='Nio'?splitNioPulseDamage(u.jutsuDamage,enemy.defense):null;\n   const activeFrom=from;\n   const activeTarget=");
  patch(`    ()=>{
     window.BlazingCombatRuntime.execute('damage_target',{target:enemy,damage:u.jutsuDamage});
     addImpactFlash(enemy.x,enemy.y-8,u.name==='Crimson'?'#ff405c':'#8cecff');
     addFloat(enemy.x,enemy.y-34,'-'+u.jutsuDamage,'#57e7ff');`, `    (pulseIndex)=>{
     const damage=nioPulseDamage?nioPulseDamage[pulseIndex]:u.jutsuDamage;
     if(nioPulseDamage&&(enemy.hp<=0||!(damage>0)))return false;
     const result=window.BlazingCombatRuntime.execute('damage_target',{target:enemy,damage});
     addImpactFlash(enemy.x,enemy.y-8,u.name==='Crimson'?'#ff405c':'#8cecff');
     // Slightly offset rapid damage numbers so the prior pulse can rise away.
     const floatX=enemy.x+(nioPulseDamage?[-18,14,-9,20][pulseIndex]:0);
     addFloat(floatX,enemy.y-54+(nioPulseDamage?(pulseIndex%2)*9:20),'-'+(nioPulseDamage?result.amount:u.jutsuDamage),'#57e7ff');`);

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


