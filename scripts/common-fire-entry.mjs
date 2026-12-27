import {replaceOne} from './widescreen-preview-entry.mjs';

// One authored asset pack serves both roster members and numbered enemies.
export function withCommonFire(html,{unified=true}={}){
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 patch("BB_NIO_QA?['nio','johnny_fore']:[])", "BB_NIO_QA?['nio','johnny_fore','ashbound','cinder_brute']:[])");
 patch("BB_NIO_QA?['Nio','Johnny Fore']:[])", "BB_NIO_QA?['Nio','Johnny Fore','Ashbound Foot Soldier','Cinder Brute']:[])");
 patch('function unitIdleFrames(name){', `function commonFire(name){const def=window.BlazingBasicEnemySprites?.resolve(name);return def?.fixed?def:null}
function commonFrames(name,action){return window.BlazingBasicEnemySprites.fixedFrames(name,action)||[]}
function commonMoving(name){return !!((S?.drag&&S.dragUnitName===name&&!S.bbArenaMagnet?.engaged)||(S?.anim?.positions?.[name]&&!S.anim.attackPose?.[name]&&!S.anim.bbArenaChainHeld?.[name]))}
function unitIdleFrames(name){
 if(commonFire(name))return commonFrames(name,commonMoving(name)?'run':'idle');`);
 patch('function unitAttackFrames(name,kind){','function unitAttackFrames(name,kind){\n if(commonFire(name))return commonFrames(name,\'attack\');');
 patch("let data=null,frames=[];try{data=canonicalUnit(unitName);frames=unitAttackFrames(unitName,attackKind)||[]}catch(_){}",
 "let data=null,frames=[];try{const common=commonFire(unitName);data=canonicalUnit(common?.id||unitName);if(common&&attackKind==='special')attackKind='basic_attack';frames=unitAttackFrames(unitName,attackKind)||[]}catch(_){}");
 patch("const activeTarget=(u.name==='Johnny Fore'||", "const activeTarget=(commonFire(u.name)||u.name==='Johnny Fore'||");
 patch("attacker.name,from,to,", "attacker.name,from,commonFire(attacker.name)?{x:targetPair.x,y:targetPair.y,r:18}:to,");
 patch("hu.name,hfrom,hto,", "hu.name,hfrom,commonFire(hu.name)?enemy:hto,");
 patch("duration:name==='Johnny Fore'?360:", "duration:commonFire(name)?commonFire(name).fixed.recoil*100:name==='Johnny Fore'?360:");
 patch("const ghostFrames=name==='Johnny Fore'?", "const ghostFrames=commonFire(name)?commonFrames(name,'idle'):name==='Johnny Fore'?");
 patch("if(name!=='Johnny Fore'&&name!=='Nio'&&name!=='Lebee'", "if(!commonFire(name)&&name!=='Johnny Fore'&&name!=='Nio'&&name!=='Lebee'");
 patch("let scale=name==='Johnny Fore'?1:", "let scale=(name==='Johnny Fore'||commonFire(name))?1:");
 patch("if(active && !visual && name!=='Johnny Fore')", "if(active && !visual && name!=='Johnny Fore'&&!commonFire(name))");
 patch("let bump=name==='Johnny Fore'?0:", "let bump=(name==='Johnny Fore'||commonFire(name))?0:");
 patch("name,{attackState:basicEnemyAttackState,idlePhase,sizeScale,unitRenderScale:UNIT_RENDER_SCALE}",
 "name,{attackState:basicEnemyAttackState,hitState:fx,moving:commonMoving(name),idlePhase,sizeScale,unitRenderScale:UNIT_RENDER_SCALE}");
 patch("if((!visual||LEGACY_SHINOBI_BODY_RUNTIME.has(name)||name==='Sadao Maou')&&attackState)",
 "if((!visual||commonFire(name)||LEGACY_SHINOBI_BODY_RUNTIME.has(name)||name==='Sadao Maou')&&attackState)");
 patch("let frameIndex=name==='Johnny Fore'?", "let frameIndex=commonFire(name)?Math.floor(elapsedMs/commonFire(name).fixed[commonMoving(name)?'runMs':'idleMs'])%idleFrames.length:name==='Johnny Fore'?");
 patch(" if(name==='Johnny Fore'&&fx?.kind==='hit'){", ` if(commonFire(name)&&fx?.kind==='hit'){
   const frames=commonFrames(name,'recoil'),age=window.BlazingArenaShadows.frameTime-fx.start;
   if(age>=0&&age<fx.duration){const f=frames[Math.min(frames.length-1,Math.floor(age/100))];if(f?.complete&&f.naturalWidth>0)sprite=f;}
 }
 if(name==='Johnny Fore'&&fx?.kind==='hit'){`);
 patch("...(unit.name==='Johnny Fore'?[...JOHN_ART.idle,...JOHN_ART.run,...JOHN_ART.jutsu,...JOHN_ART.vfx,...JOHN_ART.recoil]:[])",
 "...(unit.name==='Johnny Fore'?[...JOHN_ART.idle,...JOHN_ART.run,...JOHN_ART.jutsu,...JOHN_ART.vfx,...JOHN_ART.recoil]:[]),...(commonFire(unit.name)?[...commonFrames(unit.name,'idle'),...commonFrames(unit.name,'run'),...commonFrames(unit.name,'recoil')]:[])");
 // A shorter usable drag radius distinguishes the heavy fighter without changing existing units.
 if(unified)patch('let legal=clampToBattlefield(desired);\n legal=bbArenaMagnetPoint', 'let legal=clampToBattlefield(desired);\n if(commonFire(heldName)){const max=canonicalUnit(heldName).combat.movement_range,delta=d(S.dragOrigin,legal);if(delta>max)legal={x:S.dragOrigin.x+(legal.x-S.dragOrigin.x)*max/delta,y:S.dragOrigin.y+(legal.y-S.dragOrigin.y)*max/delta};}\n legal=bbArenaMagnetPoint');
 // Add to the existing free QA pool without changing the banner odds of individual entries.
 patch("SUMMON_FIGHTERS=LEGACY_FIGHTERS.concat(window.BB_MAOU_TEST?['Sadao Maou']:[]);",
 "SUMMON_FIGHTERS=LEGACY_FIGHTERS.concat(window.BB_MAOU_TEST?['Sadao Maou']:[],['Ashbound Foot Soldier','Cinder Brute']);");
 patch("function weightedRarity(name){return name==='Sadao Maou'?", "function weightedRarity(name){return commonFire(name)?'common':name==='Sadao Maou'?");
 patch("const CORE_FIGHTERS=['Crimson','Sub-Zero','Lebee','Senku','Tyler','Itachi'].concat", "const CORE_FIGHTERS=['Crimson','Sub-Zero','Lebee','Senku','Tyler','Itachi','Ashbound Foot Soldier','Cinder Brute'].concat");
 html=html.replaceAll('12 UNIT EVENT POOL','FEATURED + COMMON POOL').replaceAll('12 UNIT DEV BANNER','EXPANDED DEV BANNER').replaceAll('12 LEGACY OF THE SHINOBI FIGHTERS','FEATURED FIGHTERS + COMMONS');
 return html;
}
