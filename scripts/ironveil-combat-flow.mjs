import { replaceOne } from './widescreen-preview-entry.mjs';

// World-space capture/release thresholds. Hysteresis avoids flicker when the
// pointer jitters at the edge. An initial drag is free to move immediately.
export const MAGNET_ENTER=40, MAGNET_EXIT=54;
// Transfer function for long touch swipes. Near the origin, full 1:1
// precision; far away, continuous position-dependent reach. No velocity,
// timers or accumulation, so reversing the same gesture is exact.
export function arenaDragDesired(point,grab,origin,touch){
 const rawX=point.x+grab.x,rawY=point.y+grab.y;
 if(!touch||!origin)return {x:rawX,y:rawY};
 const dx=rawX-origin.x,excess=Math.max(0,Math.abs(dx)-88);
 const bonus=.32*excess*Math.min(1,excess/100);
 return {x:rawX+Math.sign(dx)*bonus,y:rawY};
}
export function withMagneticMoveCancel(html){
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 patch('let bbArenaDragPointerId=null;',`const BB_MAGNET_ENTER=${MAGNET_ENTER},BB_MAGNET_EXIT=${MAGNET_EXIT};
${arenaDragDesired.toString()}
function bbArenaMagnetPoint(state,legal,desired){
 const magnet=state.bbArenaMagnet,origin=state.dragOrigin;
 if(!magnet||!origin||magnet.origin!==origin)return legal;
 const distance=Math.hypot(desired.x-origin.x,desired.y-origin.y);
 if(!magnet.departed&&distance>BB_MAGNET_ENTER)magnet.departed=true;
 if(magnet.departed)magnet.engaged=distance<=(magnet.engaged?BB_MAGNET_EXIT:BB_MAGNET_ENTER);
 return magnet.engaged?{x:origin.x,y:origin.y}:legal;
}
function bbArenaDrawCancelRing(ctx,state,now){
 const origin=state.dragOrigin,magnet=state.bbArenaMagnet;
 if(!state.drag||!origin||!magnet||magnet.origin!==origin)return;
 const hot=magnet.engaged, pulse=(1+Math.sin(now/120))/2;
 const {x,y}=window.BlazingArenaAnchors.ground(origin);
 ctx.save();
 ctx.fillStyle=hot?'rgba(255,221,122,.19)':'rgba(224,197,135,.06)';
 ctx.strokeStyle=hot?'rgba(255,235,164,.98)':'rgba(221,198,143,.65)';
 ctx.lineWidth=hot?3:1.5;
 ctx.shadowColor='#ffdb80';ctx.shadowBlur=hot?14+8*pulse:3;
 ctx.beginPath();ctx.ellipse(x,y,hot?30+3*pulse:28,hot?13+2*pulse:12,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 if(hot){
  ctx.shadowBlur=6;
  ctx.strokeStyle='rgba(255,237,181,'+(.4+.35*(1-pulse))+')';
  ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(x,y,35+7*pulse,16+3*pulse,0,0,Math.PI*2);ctx.stroke();
  ctx.shadowBlur=5;ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const labelX=Math.max(BATTLE_BOUNDS.left+43,Math.min(BATTLE_BOUNDS.right-43,x));
  const labelY=Math.min(BATTLE_BOUNDS.bottom+20,y+24);
  ctx.lineWidth=3;ctx.strokeStyle='rgba(27,18,13,.9)';ctx.strokeText('CANCEL MOVE',labelX,labelY);
  ctx.fillStyle='#ffe9a7';ctx.fillText('CANCEL MOVE',labelX,labelY);
 }
 ctx.restore();
}
let bbArenaDragPointerId=null;`);
 patch(' S.dragOrigin={x:p.x,y:p.y};',' S.dragOrigin={x:p.x,y:p.y};\n S.bbArenaMagnet={origin:S.dragOrigin,departed:false,engaged:false};');
 patch(' const grab=S.dragGrabOffset||{x:0,y:0};',' const grab=S.dragGrabOffset||{x:0,y:0};\n const desired=arenaDragDesired(pt,grab,S.dragOrigin,ev.pointerType===\'touch\');');
 patch('? {x:clamp(pt.x+grab.x,0,W),y:clamp(pt.y+grab.y,0,H)}\n  : clampToBattlefield({x:pt.x+grab.x,y:pt.y+grab.y});','? {x:clamp(desired.x,0,W),y:clamp(desired.y,0,H)}\n  : clampToBattlefield(desired);');
 patch(' p.x=legal.x;p.y=legal.y;',' legal=bbArenaMagnetPoint(S,legal,desired);\n p.x=legal.x;p.y=legal.y;');
 // Remove the older Obito-only 28px early-return workaround; all fighters use
 // the same forgiving release + engine settlement path in the arena.
 const obitoAt=html.indexOf(' const returningObito=(S.drag&&S.dragUnitName');
 const afterObito=html.indexOf('\n if(!S.drag)return;',obitoAt);
 if(obitoAt<0||afterObito<0)throw Error('Arena magnet: missing Obito cancel boundary');
 patch(html.slice(obitoAt,afterObito),'');
 patch(' let cancelMove=d(p,origin)<=MOVE_CANCEL_RADIUS;',' let cancelMove=!!S.bbArenaMagnet?.engaged||d(p,origin)<=BB_MAGNET_ENTER;\n S.bbArenaMagnet=null;');
 patch('S.dragGrabOffset=null;S.dragFacing=null;\n updateUI();','S.dragGrabOffset=null;S.dragFacing=null;S.bbArenaMagnet=null;\n updateUI();');
 return html;
}

// Only the arena sibling of the shared controller is altered. Explicit opt-in
// comes from a multi-target Basic, not single hits, enemy actions or Jutsu.
export function withDeferredConfiguredReturn(controller){
 controller=replaceOne(controller,'requestFrame=requestAnimationFrame})','deferReturn=false,requestFrame=requestAnimationFrame})');
 // Nio and Johnny have authored circular Basic ranges. Once the drag-release
 // position is in that range, play the strike in place; don't run to an
 // arbitrary presentation standoff. Real chain travel remains intact.
 controller=replaceOne(controller,'const contact=contactPoint({from,target,state,bounds,padding:8}),distance=Math.hypot(contact.x-from.x,contact.y-from.y);',`const plantedBasic=unitName==='Nio'||unitName==='Johnny Fore';
 const targetDistance=plantedBasic?Math.hypot(target.x-from.x,target.y-from.y):0;
 const targetRadius=Math.max(14,Number(target.r)||19);
 const strikeReach=targetRadius+(Number(unitData?.combat?.basic_shape?.r)||(unitName==='Johnny Fore'?60:43));
 const approachReach=targetRadius+28;
 const contact=plantedBasic
  ? (targetDistance<=strikeReach?{...from}:constrainPoint({state,point:{x:target.x-(target.x-from.x)*approachReach/targetDistance,y:target.y-(target.y-from.y)*approachReach/targetDistance},from,bounds,padding:8}))
  : contactPoint({from,target,state,bounds,padding:8});
 const distance=Math.hypot(contact.x-from.x,contact.y-from.y),stationaryBasic=plantedBasic&&distance<.01;`);
 controller=replaceOne(controller,'const t=Math.min(1,elapsed/approachMs),moveEase=', 'const t=stationaryBasic?1:Math.min(1,elapsed/approachMs),moveEase=');
 controller=replaceOne(controller,'onTiming?.(hesitationMs+approachMs+timing.totalMs+returnMs);','onTiming?.(stationaryBasic?timing.totalMs:hesitationMs+approachMs+timing.totalMs+returnMs);');
 controller=replaceOne(controller,"if(phase==='approach'){", "if(phase==='approach'){if(live.bbArenaChainHeld)delete live.bbArenaChainHeld[unitName];");
 return replaceOne(controller,"if(elapsed<timing.totalMs)return requestFrame(step);phase='return';",`if(elapsed<timing.totalMs)return requestFrame(step);
   if(deferReturn){
    if(live.attackPose)delete live.attackPose[unitName];
    (live.bbArenaChainHeld??={})[unitName]=true;
    complete(live);
    return;
   }
   if(stationaryBasic){
    delete live.positions[unitName];
    if(live.attackPose)delete live.attackPose[unitName];
    clearFacing(live,unitName);
    complete(live);
    return;
   }
   phase='return';`);
}

export const arenaChainReturnRuntime=`function bbArenaReturnChain(homes,token,onDone){
 const live=S.anim;
 const legs=[...homes].map(([name,home])=>({name,home,from:live?.positions?.[name]})).filter(leg=>{
  if(!leg.from)return false;
  // Any chain already at its drag-release position needs no return run.
  if(d(leg.from,leg.home)<.01){
   delete live.positions[leg.name];
   if(live.bbArenaChainHeld)delete live.bbArenaChainHeld[leg.name];
   window.BlazingAttackPresentation.clearFacing(live,leg.name);
   return false;
  }
  return true;
 });
 if(!legs.length)return onDone();
 armActionWatchdog('player attack',token);
 const start=performance.now();
 const duration=Math.max(150,Math.min(340,Math.round(Math.max(...legs.map(leg=>d(leg.from,leg.home)))*1.65)));
 for(const leg of legs){
  if(live.bbArenaChainHeld)delete live.bbArenaChainHeld[leg.name];
  window.BlazingAttackPresentation.lockFacing(live,leg.name,leg.from,leg.home);
 }
 function step(now){
  if(!actionTokenAlive(token)||S.anim!==live)return;
  const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t);
  for(const leg of legs)live.positions[leg.name]={x:leg.from.x+(leg.home.x-leg.from.x)*ease,y:leg.from.y+(leg.home.y-leg.from.y)*ease};
  if(t<1)return requestAnimationFrame(step);
  for(const leg of legs){delete live.positions[leg.name];window.BlazingAttackPresentation.clearFacing(live,leg.name);}
  onDone();
 }
 requestAnimationFrame(step);
}`;

export function withArenaBasicChain(html){
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 // Use each attacker's actual animated contact position as its next starting
 // position. The pair's logical drag-release position remains authoritative
 // for ranges, collision, ally links, chakra and the eventual home return.
 patch(' let targetIndex=0;\n function runTarget(){\n  if(targetIndex>=queue.length){',` const bbChainHomes=new Map();
 let targetIndex=0;
 function runTarget(){
  if(!actionTokenAlive(playerActionToken))return;
  if(targetIndex>=queue.length){`);
 patch('  function runAttacker(){\n if(enemy.hp<=0)return runTarget();','  function runAttacker(){\n if(!actionTokenAlive(playerActionToken))return;\n if(enemy.hp<=0)return runTarget();');
 const finishMarker="   S.log=\`${u.name} hit ${targets.length} target${targets.length===1?'':'s'} and completed their turn.\`;\n   return finishAction()";
 patch(finishMarker,finishMarker.replace('return finishAction()','return bbArenaReturnChain(bbChainHomes,playerActionToken,finishAction)'));
 patch('   let ap=attackers[attackIndex++],au=front(ap),dx=enemy.x-ap.x,dy=enemy.y-ap.y,len=Math.max(1,Math.hypot(dx,dy));\n   let stop=(enemy.r||19)+27,to={x:enemy.x-dx/len*stop,y:enemy.y-dy/len*stop},from={x:ap.x,y:ap.y};',`   let ap=attackers[attackIndex++],au=front(ap);
   const previousContact=bbChainHomes.has(au.name)?S.anim?.positions?.[au.name]:null;
   let from=previousContact?{...previousContact}:{x:ap.x,y:ap.y};
   let dx=enemy.x-from.x,dy=enemy.y-from.y,len=Math.max(1,Math.hypot(dx,dy));
   let stop=(enemy.r||19)+27,to={x:enemy.x-dx/len*stop,y:enemy.y-dy/len*stop};`);
 patch('window.BlazingAttackPresentation.lockFacing(S.anim,au.name,from,enemy);\n   runBasicAttack(au.name,from,basicTarget,()=>{',`const bbChainLeg=queue.length>1&&au.name!=='Senku'&&(runBasicAttack===animateLunge||runBasicAttack===animateMadaraTruthSeekingStaff);
   if(bbChainLeg&&!bbChainHomes.has(au.name))bbChainHomes.set(au.name,{x:ap.x,y:ap.y});
   armActionWatchdog('player attack',playerActionToken);
   window.BlazingAttackPresentation.lockFacing(S.anim,au.name,from,enemy);
   runBasicAttack(au.name,from,basicTarget,()=>{`);
 patch('     let nDir=Math.sign(enemy.x-ap.x)||1;', '     let nDir=Math.sign(enemy.x-(bbChainLeg?from.x:ap.x))||1;');
 patch('},()=>{window.BlazingAttackPresentation.clearFacing(S.anim,au.name);setTimeout(runAttacker,85)},effectiveAnimationKind)',
   '},()=>{if(!bbChainLeg)window.BlazingAttackPresentation.clearFacing(S.anim,au.name);setTimeout(runAttacker,85)},effectiveAnimationKind,bbChainLeg)');
 // Forward the opt-in to both ordinary lunge paths and the staff wrapper.
 patch("function animateLunge(unitName,from,to,onImpact,onDone,attackKind='punch'){",
   "function animateLunge(unitName,from,to,onImpact,onDone,attackKind='punch',deferReturn=false){");
 patch('unitData:data,unitName,from,target:to,frames,attackKind,state:S,','unitData:data,unitName,from,target:to,frames,attackKind,deferReturn,state:S,');
 patch('return animateLegacyLunge(unitName,from,fallbackTarget,onImpact,onDone,attackKind);','return animateLegacyLunge(unitName,from,fallbackTarget,onImpact,onDone,attackKind,deferReturn);');
 patch("function animateLegacyLunge(unitName,from,to,onImpact,onDone,attackKind='punch'){","function animateLegacyLunge(unitName,from,to,onImpact,onDone,attackKind='punch',deferReturn=false){\n if(S.anim?.bbArenaChainHeld)delete S.anim.bbArenaChainHeld[unitName];");
 patch('   let bs=performance.now();\n   function ret(n){',`   if(deferReturn){
    const live=ensureAnimState();
    if(live.attackPose)delete live.attackPose[unitName];
    (live.bbArenaChainHeld??={})[unitName]=true;
    try{onDone?.()}catch(err){console.error('Attack completion callback failed:',err);recoverAction('completion callback')}
    return;
   }
   let bs=performance.now();
   function ret(n){`);
 patch("function animateMadaraTruthSeekingStaff(unitName,from,to,onImpact,onDone,attackKind='basic_attack'){","function animateMadaraTruthSeekingStaff(unitName,from,to,onImpact,onDone,attackKind='basic_attack',deferReturn=false){");
 const staffAt=html.indexOf('function animateMadaraTruthSeekingStaff(');
 const staffEnd=html.indexOf('\n}',staffAt)+2;
 if(staffAt<0||staffEnd<2)throw Error('Arena chain: missing staff wrapper');
 const staff=html.slice(staffAt,staffEnd);
 patch(staff,replaceOne(staff,' },attackKind);',' },attackKind,deferReturn);'));
 // Only once all targets (including KO-skipped entries) have resolved, run
 // participating melee bodies back to their exact drag-release positions.
 patch('function animateLunge(unitName,from,to,onImpact,onDone,attackKind=\'punch\',deferReturn=false){',`${arenaChainReturnRuntime}
function animateLunge(unitName,from,to,onImpact,onDone,attackKind='punch',deferReturn=false){`);
 return html;
}
