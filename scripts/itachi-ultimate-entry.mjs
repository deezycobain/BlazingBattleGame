// Install the distinct ultimate mode only in the canonical landscape entry.
// Keep the existing Jutsu action/turn engine and use an explicit tier selection.
export function withItachiUltimate(html){
 const patch=(a,b)=>{if(html.split(a).length!==2)throw Error('Itachi ultimate anchor mismatch: '+a.slice(0,100));html=html.replace(a,()=>b)};
 patch('<head>','<head>'+Array.from({length:6},(_,i)=>'<link rel="preload" as="image" type="image/webp" fetchpriority="low" href="assets/characters/itachi/vfx/ultimate/amaterasu/atlas-'+i+'.webp">').join('')+['sprites/runtime/ultimate/amaterasu','vfx/ultimate/amaterasu-blown'].flatMap(root=>Array.from({length:3},(_,i)=>'<link rel="preload" as="image" type="image/webp" fetchpriority="low" href="assets/characters/itachi/'+root+'/atlas-'+i+'.webp">')).join('')+'<script src="runtime/combat/itachi-ultimate.js"></script>');
 // Use the authored cast only during Amaterasu. Preserve the idle canvas
 // registration, current depth, locked facing, lighting and both shadow/body passes.
 patch('sizeScale=1,bbShadowPass=false){', 'sizeScale=1,bbShadowPass=false){\n const bbAmaterasuFx=!isEnemy&&name===\'Itachi\'?S.floaters?.find(f=>f.kind===\'bbItachiUltimate\'&&actionTokenAlive(f.actionToken)&&f.elapsed<f.timing.cast):null;\n const bbAmaterasuBase=(bbAmaterasuFx||isEnemy)&&!bbShadowPass?ctx.getTransform():null;');
 patch('let spriteRef=sprite?getRenderableSprite(sprite,name):null;', "if(bbAmaterasuFx&&idleFrames?.[0]?.complete)sprite=idleFrames[0];\n let spriteRef=sprite?getRenderableSprite(sprite,name):null;");
 patch('if(bbShadowPass)window.BlazingArenaShadows.draw(ctx,{x,y,lift},spriteRef,-w/2,spriteY,w,h);\n   else window.BlazingArenaLighting.draw(ctx,{x,y},spriteRef,-w/2,spriteY,w,h);', 'if(bbAmaterasuFx){\n     if(!bbShadowPass)window.BlazingUltimate.recordMouth(ctx,bbAmaterasuBase,bbAmaterasuFx,w,h,spriteY);\n     window.BlazingUltimate.drawBody(ctx,{x,y,lift},bbAmaterasuFx.elapsed,spriteRef,w,h,spriteY,bbShadowPass);\n   }else if(bbShadowPass)window.BlazingArenaShadows.draw(ctx,{x,y,lift},spriteRef,-w/2,spriteY,w,h);\n   else {if(isEnemy)window.BlazingUltimate.recordEnemy(ctx,bbAmaterasuBase,lift,spriteRef,-w/2,spriteY,w,h);window.BlazingArenaLighting.draw(ctx,{x,y},spriteRef,-w/2,spriteY,w,h);}');
 // Bind actual enemy objects during the body pass (same-name enemies stay distinct).
 const bodyStart=html.indexOf(' // BODY PASS — depth sorted.');
 const bodyEnd=html.indexOf(' // OVERHEAD PASS',bodyStart);
 if(bodyStart<0||bodyEnd<0)throw Error('Amaterasu body pass missing');
 const body=html.slice(bodyStart,bodyEnd);
 const calls=[...body.matchAll(/drawUnit\([^;]*?\);/g)].filter(m=>m[0].includes('e.spriteKey')||m[0].includes('e.sizeScale'));
 if(calls.length!==1)throw Error('Amaterasu enemy body call mismatch '+calls.length);
 const enemyCall=calls[0][0];
 patch(body,body.replace(enemyCall,'window.BlazingUltimate.withTarget(item.enemy,()=>'+enemyCall.slice(0,-1)+');'));
 patch('window.BlazingArenaLighting.capture(ctx,{x,y}),name,','window.BlazingUltimate.captureEnemy(ctx,window.BlazingArenaLighting.capture(ctx,{x,y}),bbAmaterasuBase,lift),name,');
 // Extend the shared render-only KO predicate rather than patching individual
 // scene filters, which are rewritten by the landscape postprocessors.
 patch('function renderWhileKO(name){', `function renderWhileKO(name,enemy){
 const exact=enemy&&S.bbCascadeKO?.get(enemy);
 if(exact&&(window.BlazingBattlePause?.activeTime?.()??performance.now())-exact.start<exact.duration+90)return true;
 if(S.floaters?.some(f=>f.kind==='bbItachiUltimate'&&actionTokenAlive(f.actionToken)&&f.pendingKO
  &&(f.reactions?f.pendingKO.has(enemy):[...f.pendingKO].some(e=>e.name===name))))return true;`);
 html=html.replaceAll('renderWhileKO(e.name)', 'renderWhileKO(e.name,e)');
 patch('function handleEnemyKO(e,dir=1){', 'function handleEnemyKO(e,dir=1,exact=false){');
 patch('startKOReaction(e.name,dir);', `if(exact){
  (S.bbCascadeKO??=new WeakMap()).set(e,{kind:'ko',start:window.BlazingBattlePause?.activeTime?.()??performance.now(),duration:520,dir,activeClock:true});
 }else startKOReaction(e.name,dir);`);
 patch('function isUltimateAction(unit){','function isUltimateAction(unit){\n if(S.bbUltimateArmed&&S.action===\'jutsu\'&&window.BlazingUltimate.ability(unit))return true;');
 patch('function previewHits(a,u,b){',`function previewHits(a,u,b){
  if(u.name==='Itachi'&&S.action==='jutsu'){
   const enemies=aliveEnemies(),eligible=enemies.filter(e=>hits(a,u,e));
   const chosen=S.bbUltimateArmed?window.BlazingUltimate.targets(a,eligible,enemies,window.BlazingUltimate.ability(u)):eligible.sort((x,y)=>d(a,x)-d(a,y)).slice(0,1);
   return chosen.includes(b);
  }`);
 patch("if(S.action==='jutsu'&&!window.BlazingChakra.available(chakraActor)){S.action='normal';updateUI();return;}","if(S.action==='jutsu'&&!window.BlazingChakra.available(chakraActor,S.bbUltimateArmed?'ultimate':'jutsu')){S.bbUltimateArmed=false;S.action='normal';updateUI();return;}");
 patch("let p=S.ready.ref,u=front(p),useJutsu=S.action==='jutsu',proxy=attackProxy(u);",`let p=S.ready.ref,u=front(p),useJutsu=S.action==='jutsu',proxy=attackProxy(u);
 const bbUltimateSpec=useJutsu&&S.bbUltimateArmed?window.BlazingUltimate.ability(u):null;`);
 patch("let targets=supportJutsu?[]:aliveEnemies().filter(e=>hits(p,proxy,e));",`let targets=supportJutsu?[]:aliveEnemies().filter(e=>hits(p,proxy,e));
 if(useJutsu&&u.name==='Itachi')targets=bbUltimateSpec?window.BlazingUltimate.targets(p,targets,aliveEnemies(),bbUltimateSpec):targets.sort((a,b)=>d(p,a)-d(p,b)).slice(0,1);`);
 patch('window.BlazingChakra.commit(u,playerActionToken)','window.BlazingChakra.commit(u,playerActionToken,bbUltimateSpec?\'ultimate\':\'jutsu\')');
 patch(' window.BlazingChakra.checkpoint(S);\n',` window.BlazingChakra.checkpoint(S);
 if(bbUltimateSpec){
  if(!targets.length){S.log='Amaterasu missed — no enemy in range.';return finishAction()}
  S.log='Amaterasu — black flames spread across '+targets.length+' target'+(targets.length===1?'':'s')+'.';
  return bbItachiAmaterasu(u,{x:p.x,y:p.y},targets,bbUltimateSpec);
 }
`);
 patch('function cpuTurn(){\n if(S.phase!==\'cpu\')return;',`function cpuTurn(){
 if(S.phase!=='cpu')return;
 if(window.BlazingBattlePause?.isPaused?.()){
  const world=S,ready=S.ready;setTimeout(()=>{if(S===world&&S.ready===ready)cpuTurn()},50);return;
 }`);
 patch('let e=S.ready.ref;\n if(e.hp<=0){e.gauge=0;return finishAction()}',`let e=S.ready.ref;
 if(e.hp<=0){e.gauge=0;return finishAction()}
 const burn=window.BlazingUltimate.tickBurn(e,S.ready);
 if(burn){
  addFloat(e.x,e.y-44,'BURN -'+burn.amount,'#d4a0ff');
  addImpactFlash(e.x,e.y-15,'#a84dff');
  if(e.hp<=0){handleEnemyKO(e,1);checkVictoryKillshot();return finishAction()}
 }`);
 patch("S.anim=null;S.ready=null;S.action='normal';","S.anim=null;S.ready=null;S.action='normal';S.bbUltimateArmed=false;");
 patch("S.action='normal';\n let p=S.ready.ref,u=front(p);","S.action='normal';S.bbUltimateArmed=false;\n let p=S.ready.ref,u=front(p);");
 patch("S.action='jutsu';\n S.log=", "S.action='jutsu';S.bbUltimateArmed=false;\n S.log=");
 patch("p.active=1-p.active;\n if(S.action==='jutsu'", "p.active=1-p.active;\n if(S.bbUltimateArmed){S.bbUltimateArmed=false;S.action='normal';}\n if(S.action==='jutsu'");
 patch("jutsuLabel=\x60\x24{u.jutsuName||'Jutsu'} · \x24{u.jutsuCost} ◆\x60;", "jutsuLabel=S.bbUltimateArmed?'Amaterasu · '+window.BlazingChakra.cost(u,'ultimate')+' ◆':\x60\x24{u.jutsuName||'Jutsu'} · \x24{u.jutsuCost} ◆\x60;");
 patch("const bbMaouShot=S.floaters?.find(f=>f.kind==='bbMaouAwakening'&&actionTokenAlive(f.actionToken));", "const bbMaouShot=S.floaters?.find(f=>f.kind==='bbMaouAwakening'&&actionTokenAlive(f.actionToken));\n const bbUltimateShot=S.floaters?.find(f=>f.kind==='bbItachiUltimate'&&actionTokenAlive(f.actionToken));");
 patch('bbArena.setCinematicCamera(ctx,bbNioShot?', 'bbArena.setCinematicCamera(ctx,bbUltimateShot?window.BlazingUltimate.camera(bbUltimateShot,performance.now(),bbShotView,bbReduced):bbNioShot?');
 patch('function drawActiveLinkSummary(pair,pos,spriteTop){','function drawActiveLinkSummary(pair,pos,spriteTop){\n if(S.bbUltimateArmed)return;');
 patch('const e=item.enemy;\n   const pos=item.pos;',`const e=item.enemy;
   const pos=item.pos;
   if(e.hp>0)window.BlazingUltimate.drawBurn(ctx,e,pos.x,pos.y,performance.now(),window.matchMedia('(prefers-reduced-motion: reduce)').matches,bbUltimateShot?.targets.includes(e));`);
 patch("}else if(f.kind==='gaaraSandBlast'){",`}else if(f.kind==='bbItachiUltimate'){
     if(actionTokenAlive(f.actionToken))window.BlazingUltimate.drawCast(ctx,f,performance.now(),window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }else if(f.kind==='gaaraSandBlast'){`);
 patch('function bbArenaCrowCast(', `function bbItachiAmaterasu(unit,from,targets,spec,cascade){
 if(cascade)Object.freeze(targets);
 const primary=targets[0],timing=window.BlazingUltimate.timing(targets.length,cascade);
 // Dedicated authored cast, separate from Fireball and the crow attack.
 const pose={kind:'amaterasu_cast',start:performance.now(),duration:timing.cast,frameMs:1000/30};
 const fx={kind:'bbItachiUltimate',actionToken:ACTIVE_ACTION_TOKEN,start:performance.now(),life:1,actor:from,primary,targets,timing,elapsed:0,impactAt:timing.arrival+timing.ignition,total:timing.total,radius:spec.spread_radius,pendingKO:new Set(),reactions:cascade?new WeakMap():null};
 armActionWatchdog('Amaterasu',ACTIVE_ACTION_TOKEN,timing.total+1800);
 window.BlazingUltimate.preload();
 S.floaters.push(fx);S.jutsuDim={start:performance.now(),alpha:.24,end:null};
 const impacted=new Set(),nextRecoil=new Map();
 bbArenaCastTimeline(unit.name,from,primary,pose,[fx],(elapsed)=>{
  fx.elapsed=elapsed;
  // The actor must leave its final throw pose while the target flame continues.
  if(elapsed>=pose.duration&&S.anim?.attackPose?.[unit.name]===pose)delete S.anim.attackPose[unit.name];
  for(const [index,enemy] of targets.entries()){
   if(impacted.has(enemy)||elapsed<fx.impactAt+timing.stagger(index))continue;
   impacted.add(enemy);
   if(enemy.hp<=0)continue;
   const result=window.BlazingUltimate.impact(unit,enemy,index===0,spec);
   addFloat(enemy.x,enemy.y-45,'-'+result.amount,'#d5a0ff');
   const dir=Math.sign(enemy.x-from.x)||1;
   if(enemy.hp<=0)fx.pendingKO.add(enemy);
   else addFloat(enemy.x,enemy.y-65,'BURN','#daafff');
   nextRecoil.set(enemy,elapsed);
  }
  // Keep defeated targets visible and reeling while their authored engulf plays.
  // HP stays at zero, so no targeting, damage duplication or revival is possible.
  for(const [index,enemy] of targets.entries()){
   if(!nextRecoil.has(enemy)||elapsed<nextRecoil.get(enemy)||elapsed>=timing.arrival+timing.stagger(index)+timing.engulf-170)continue;
   const dir=Math.sign(enemy.x-from.x)||1;
   if(fx.reactions)fx.reactions.set(enemy,{kind:'hit',start:window.BlazingBattlePause?.activeTime?.()??performance.now(),duration:230,dir,strong:true,activeClock:true});
   else recoil(enemy,()=>{},dir,true);
   nextRecoil.set(enemy,elapsed+300);
  }
  return elapsed>=fx.total;
 },()=>{
  for(const enemy of fx.pendingKO)handleEnemyKO(enemy,Math.sign(enemy.x-from.x)||1,!!cascade);
  if(S.jutsuDim)S.jutsuDim.end=performance.now();checkVictoryKillshot();finishAction()
 });
}
function bbArenaCrowCast(`);
 return html;
}

