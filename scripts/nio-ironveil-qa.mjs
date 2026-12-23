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

export async function addNioQa(entry) {
  await fs.cp(source, 'dist/' + assets, { recursive: true });
  const patch = (before, after) => { entry = replaceOne(entry, before, after); };

  // Preserve the provisional melee stats and give only Nio authored action frames.
  // Jutsu remains the pre-existing QA placeholder, not the new basic punch.
  patch('const UNIT_DATA=window.BLAZING_UNIT_DATA||{};', `const UNIT_DATA=window.BLAZING_UNIT_DATA||{};
const BB_NIO_QA=window.BlazingPreview.qa;
if(BB_NIO_QA){
 const {schema_version,role,archetype,element,rarity,stats,combat,abilities}=UNIT_DATA.crimson;
 UNIT_DATA.nio={
  schema_version,id:'nio',display_name:'Nio',role,archetype,element,rarity,stats,
  combat:{...combat,mark:'N'},
  collection:{owned:true,inventory_visible:true,battle_ready:true},
  render:{size_class:'standard',frame_registration:'fixed_canvas'},
  abilities:{basic:{...abilities.basic,name:'Power Punch',presentation:{...abilities.basic.presentation,melee_animation_kind:'basic_attack'}},jutsu:{...abilities.jutsu,name:'QA Jutsu'}},
  animation_standard:{version:'nio-arena-action-qa-v1',canvas:{width:512,height:768,anchor_x:256,anchor_y:700},animations:{
   run:{frames:${JSON.stringify(runPaths)},frame_ms:60,loop:true,events:[]},
   basic_attack:{frames:${JSON.stringify(attackPaths)},frame_ms:90,loop:false,events:[{frame:5,event:'apply_melee'}]}
  }},
  assets:{art:'card-art.webp',card:'card-art.webp',summon_art:'card-art.webp',team_art_clean:${JSON.stringify(card)}}
 };
}`);
  patch('function unitIdleFrames(name){', `const NIO_IDLE_FRAMES=window.BlazingPreview.qa
 ? window.BlazingFrameRuntime.loadFrames(${JSON.stringify(idlePaths)}) : [];
const NIO_RUN_FRAMES=BB_NIO_QA?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(runPaths.map(p=>assets+'/'+p))}):[];
const NIO_ATTACK_FRAMES=BB_NIO_QA?window.BlazingFrameRuntime.loadFrames(${JSON.stringify(attackPaths.map(p=>assets+'/'+p))}):[];
const NIO_IDLE_FRAME_ENDS=${JSON.stringify(frameEnds)};
function nioRunning(){
 return !!((S?.drag&&S.dragUnitName==='Nio')||(S?.anim?.positions?.Nio&&!S.anim.attackPose?.Nio));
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
 if(name==='Nio'&&['punch','kick','basic','basic_attack','normal','attack','melee_lunge','melee_clean'].includes(kind||'punch'))return NIO_ATTACK_FRAMES;`);
  // Warm movement assets during the existing encounter gate without changing any
  // other actor's readiness contract or requiring a second animation system.
  patch("attack:unitAttackFrames(unit.name,'basic_attack')", "attack:unit.name==='Nio'?[unitAttackFrames(unit.name,'basic_attack'),NIO_RUN_FRAMES]:unitAttackFrames(unit.name,'basic_attack')");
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

