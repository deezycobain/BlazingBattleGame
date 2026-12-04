import fs from 'node:fs/promises';
import vm from 'node:vm';
const branch=process.env.WORKERS_CI_BRANCH||process.env.BB_BRANCH||'local';
// Dev is authorized for isolated URL testing only; keep public/friend builds blocked.
if(['main','playtest/friend-full-game'].includes(branch))throw Error('Maou candidate is blocked on release builds until strict artwork QA passes.');
let html=await fs.readFile('dist/index.html','utf8');
const one=(from,to)=>{if(html.split(from).length!==2)throw Error('Maou build anchor mismatch: '+from.slice(0,100));html=html.replace(from,to)};
one('<head>','<head><script src="runtime/core/maou-test-storage.js"></script>');
// The native data stays explicitly unapproved. Only the isolated URL activates it.
const tag=html.match(/<script id="blazing-unit-data">[\s\S]*?<\/script>/)?.[0];
if(!tag)throw Error('Maou canonical data anchor missing');
one(tag,tag+`<script>if(!window.BB_MAOU_TEST)delete window.BLAZING_UNIT_DATA.sadao_maou_mgronald;else Object.assign(window.BLAZING_UNIT_DATA.sadao_maou_mgronald.collection,{inventory_visible:true,battle_ready:true});</script>`);
one("   .filter(id=>UNIT_DATA[id])","   .concat(window.BB_MAOU_TEST?['sadao_maou_mgronald']:[])\n   .filter(id=>UNIT_DATA[id])");
const active=html.match(/const ACTIVE_PLAYABLE_UNITS=Object.freeze\((\[[^\]]+\])\);/);
if(!active)throw Error('Maou active roster anchor missing');
one(active[0],`const ACTIVE_PLAYABLE_UNITS=Object.freeze(${active[1]}.concat(window.BB_MAOU_TEST?['Sadao Maou']:[]));`);
one('const DEFAULT_ACTIVE_TEAM=Object.freeze(',"const DEFAULT_ACTIVE_TEAM=Object.freeze(window.BB_MAOU_TEST?['Sadao Maou',null,'Sub-Zero',null,'Senku',null]:");
one("const TEAM_STORAGE_KEY=window.BlazingCollection?.testMode?", "const TEAM_STORAGE_KEY=window.BB_MAOU_TEST?'blazingBattle.maouTestTeam.v1':window.BlazingCollection?.testMode?");
one('function unitIdleFrames(name){',(await fs.readFile('runtime/animation/maou-preview.js','utf8'))+`\nfunction unitIdleFrames(name){
 if(name==='Sadao Maou')return MAOU_RUNTIME.frames(MAOU_RUNTIME.moving()?'run':'idle');`);
one('function unitAttackFrames(name,kind){',"function unitAttackFrames(name,kind){if(name==='Sadao Maou')return MAOU_RUNTIME.frames(['jutsu','special'].includes(kind)?'special':'basic_attack');");
one('(!visual||LEGACY_SHINOBI_BODY_RUNTIME.has(name))&&attackState',"(!visual||LEGACY_SHINOBI_BODY_RUNTIME.has(name)||name==='Sadao Maou')&&attackState");
one('const idleMs=bbQualityRunning?',"const idleMs=name==='Sadao Maou'?(MAOU_RUNTIME.moving()?90:150):bbQualityRunning?");
one(' let spriteRef=sprite?getRenderableSprite(sprite,name):null;',` if(!visual&&name==='Sadao Maou'&&fx?.kind==='hit'){
  const elapsed=performance.now()-fx.start;
  if(elapsed<600)sprite=window.BlazingFrameRuntime.frameAt(MAOU_RUNTIME.frames('recoil'),{elapsedMs:elapsed,frameMs:100});
 }
 let spriteRef=sprite?getRenderableSprite(sprite,name):null;`);
one("duration:strong?230:180,dir:dir||1", "duration:name==='Sadao Maou'?600:strong?230:180,dir:dir||1");
// Authored recoil may outlive the legacy 220ms action cleanup. Keep the existing
// token boundary, but allow active hit art to finish before clearing S.anim.
one('const token=ACTIVE_ACTION_TOKEN;\n clearActionWatchdog();\n setTimeout(()=>{',`const token=ACTIVE_ACTION_TOKEN;
 clearActionWatchdog();
 const pendingHitMs=Math.max(0,...Object.values(S.anim?.unitFX||{}).filter(fx=>fx?.kind==='hit').map(fx=>fx.start+fx.duration-performance.now()));
 setTimeout(()=>{`);
one(',220)\n}\n\nfunction enemiesMutuallyLinked',',Math.max(220,pendingHitMs))\n}\n\nfunction enemiesMutuallyLinked');
one("   if(f.kind==='screenFlash'){","   if(f.kind==='maouDemonBurst'){MAOU_RUNTIME.draw(ctx,f);\n   }else if(f.kind==='screenFlash'){");
one(" const runActiveJutsu=u.name==='Sub-Zero'?", " const runActiveJutsu=u.name==='Sadao Maou'?animateMaouDemonBurst:u.name==='Sub-Zero'?");
one("const activeTarget=(u.name==='Sub-Zero'||", "const activeTarget=(u.name==='Sadao Maou'||u.name==='Sub-Zero'||");
one(" let targets=supportJutsu?[]:aliveEnemies().filter(e=>hits(p,proxy,e));", " let targets=supportJutsu?[]:aliveEnemies().filter(e=>hits(p,proxy,e));\n if(useJutsu&&(u.name==='Sadao Maou'||u.name==='Sub-Zero'))targets=targets.sort((a,b)=>d(p,a)-d(p,b)).slice(0,1);");
one("attack:unitAttackFrames(unit.name,'basic_attack')", "attack:[...unitAttackFrames(unit.name,'basic_attack'),...(unit.name==='Sadao Maou'?MAOU_RUNTIME.all():[])]");
one("const CORE_FIGHTERS=['Crimson','Sub-Zero','Lebee','Senku','Tyler','Itachi'];", "const CORE_FIGHTERS=['Crimson','Sub-Zero','Lebee','Senku','Tyler','Itachi'].concat(window.BB_MAOU_TEST?['Sadao Maou']:[]);");
one('SUMMON_FIGHTERS=LEGACY_FIGHTERS;', "SUMMON_FIGHTERS=LEGACY_FIGHTERS.concat(window.BB_MAOU_TEST?['Sadao Maou']:[]);");
one("function weightedRarity(name){return name==='Tyler'?'super':'legendary'}", "function weightedRarity(name){return name==='Sadao Maou'?'common':name==='Tyler'?'super':'legendary'}");
// Suppress the generic active-fighter bloom on the already-glowing casting art.
one('if(active && !visual){\n     let elapsed=',"if(active && !visual && !(name==='Sadao Maou'&&attackState?.kind==='special')){\n     let elapsed=");
// WPE/WebKit can composite the hidden back face over a settled Common card.
// Flatten only Maou's completed reveal; the existing flip sequence is preserved.
one('</head>',`<style id="bb-maou-settled-card">
#summonPullScreen #pullScene[data-bb-reveal-stage="done"] #pullCardWrap[data-fighter="Sadao Maou"] .bb-card-flipper{animation:none!important;transform:none!important;-webkit-transform:none!important}
#summonPullScreen #pullScene[data-bb-reveal-stage="done"] #pullCardWrap[data-fighter="Sadao Maou"] .bb-card-front{transform:none!important;-webkit-transform:none!important;backface-visibility:visible!important;-webkit-backface-visibility:visible!important}
#summonPullScreen #pullScene[data-bb-reveal-stage="done"] #pullCardWrap[data-fighter="Sadao Maou"] .bb-card-back{display:none!important}
</style></head>`);
for(const [i,match] of [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].entries())if(match[1].trim())new vm.Script(match[1],{filename:'maou-final-'+i});
await fs.writeFile('dist/index.html',html);
console.log('Maou isolated preview integrated: ?bbMaouTest=1; immutable frames; existing configured melee; independent projectile; strict artwork approval remains false.');
