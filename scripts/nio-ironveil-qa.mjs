import fs from 'node:fs/promises';
import { replaceOne } from './widescreen-preview-entry.mjs';

const source = '_not_for_runtime/nio-qa/runtime';
const assets = 'assets/characters/nio';
const frameEnds = [250, 400, 550, 730, 880, 1030, 1230, 1600];
const idlePaths = frameEnds.map((_, i) => `${assets}/idle/frame_${String(i + 1).padStart(2, '0')}.png`);
const card = `${assets}/card-art.webp`;

export async function addNioQa(entry) {
  await fs.cp(source, 'dist/' + assets, { recursive: true });
  const patch = (before, after) => { entry = replaceOne(entry, before, after); };

  // Clone the existing melee combat data without installing Crimson's artwork,
  // authored attack timelines, or character-specific VFX for Nio.
  patch('const UNIT_DATA=window.BLAZING_UNIT_DATA||{};', `const UNIT_DATA=window.BLAZING_UNIT_DATA||{};
const BB_NIO_QA=window.BlazingPreview.qa;
if(BB_NIO_QA){
 const {schema_version,role,archetype,element,rarity,stats,combat,abilities}=UNIT_DATA.crimson;
 UNIT_DATA.nio={
  schema_version,id:'nio',display_name:'Nio',role,archetype,element,rarity,stats,
  combat:{...combat,mark:'N'},
  collection:{owned:true,inventory_visible:true,battle_ready:true},
  render:{size_class:'standard',frame_registration:'fixed_canvas'},
  abilities:{basic:abilities.basic,jutsu:{...abilities.jutsu,name:'QA Jutsu'}},
  assets:{art:'card-art.webp',card:'card-art.webp',summon_art:'card-art.webp',team_art_clean:${JSON.stringify(card)}}
 };
}`);
  patch('function unitIdleFrames(name){', `const NIO_IDLE_FRAMES=window.BlazingPreview.qa
 ? window.BlazingFrameRuntime.loadFrames(${JSON.stringify(idlePaths)}) : [];
const NIO_IDLE_FRAME_ENDS=${JSON.stringify(frameEnds)};
function nioIdleFrameIndex(elapsedMs){
 const loopMs=NIO_IDLE_FRAME_ENDS.at(-1);
 return NIO_IDLE_FRAME_ENDS.findIndex(end=>elapsedMs%loopMs<end);
}
function unitIdleFrames(name){
 if(name==='Nio')return NIO_IDLE_FRAMES;`);
  patch("   .concat(window.BB_MAOU_TEST?['sadao_maou_mgronald']:[])",
    "   .concat(window.BB_MAOU_TEST?['sadao_maou_mgronald']:[],BB_NIO_QA?['nio']:[])");
  patch(".concat(window.BB_MAOU_TEST?['Sadao Maou']:[]));\nconst DEFAULT_ACTIVE_TEAM",
    ".concat(window.BB_MAOU_TEST?['Sadao Maou']:[],BB_NIO_QA?['Nio']:[]));\nconst DEFAULT_ACTIVE_TEAM");
  patch('const DEFAULT_ACTIVE_TEAM=Object.freeze(window.BB_MAOU_TEST?',
    "const DEFAULT_ACTIVE_TEAM=Object.freeze(BB_NIO_QA?['Nio',null,'Itachi',null,'Sadao Maou',null]:window.BB_MAOU_TEST?");
  patch('let frameIndex=Math.floor((performance.now()+idlePhase*7)/idleMs)%idleFrames.length;',
    "const elapsedMs=performance.now()+idlePhase*7;\n   let frameIndex=name==='Nio'?nioIdleFrameIndex(elapsedMs):Math.floor(elapsedMs/idleMs)%idleFrames.length;");
  patch("if(name!=='Lebee'&&name!=='Egyptian Gaara'&&name!=='Solar Pharaoh Naruto'){",
    "if(name!=='Nio'&&name!=='Lebee'&&name!=='Egyptian Gaara'&&name!=='Solar Pharaoh Naruto'){");
  return entry;
}
