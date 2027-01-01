import {replaceOne} from './widescreen-preview-entry.mjs';

export function withCombatPrecisionTargeting(source){
 let html=source;
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 patch('return {...u,shape:attackShape(u),rotation}', `const shape=attackShape(u);
  const pair=S.ready?.kind==='pair'?S.ready.ref:null;
  const ability=S.action!=='jutsu'?'basic':S.bbUltimateArmed?'ultimate':'jutsu';
  const labId=UNIT_NAME_TO_ID[u.name]||'';
  if(!shape||!pair||!window.BlazingDesignLab.enabled()||(ability!=='basic'&&isAllySupportJutsu(u)))return {...u,shape,rotation};
  const settings=window.BlazingDesignLab.get('geometry',labId,ability);
  if(ability==='ultimate'&&u.name==='Itachi'){
   const bbCascade=window.BlazingDesignLab.get('amaterasu',labId,ability);
   const nearest=aliveEnemies().reduce((best,e)=>!best||d(pair,e)<d(pair,best)?e:best,null);
   const side=nearest&&nearest.x!==pair.x?Math.sign(nearest.x-pair.x):Math.sign(Math.cos(u.rotation||0));
   rotation=side<0?Math.PI:0;
   const {width,depth,offset}=bbCascade;
   // The generic rectangle stores forward length as depth. Amaterasu width
   // is the battlefield's horizontal span, regardless of facing.
   const rectangle=window.BlazingAttackGeometryLab.geometry(shape,{...settings,shape:'Rectangle',width:depth,depth:width,offset});
   return {...u,shape:rectangle,rotation,bbCascade};
  }
  const aimedShape=window.BlazingAttackGeometryLab.geometry(shape,settings);
  const nearest=(settings.centered||settings.offset!==0||settings.shape!=='Existing')
   ?aliveEnemies().reduce((best,e)=>!best||d(pair,e)<d(pair,best)?e:best,null):null;
  const aimCenter=settings.centered&&nearest&&hits(pair,{shape,rotation},nearest)?nearest:null;
  if(nearest&&!aimCenter)rotation=Math.atan2(nearest.y-pair.y,nearest.x-pair.x);
  return {...u,shape:aimedShape,rotation,aimCenter}`);
 patch('function hits(p,u,e){let s=u.shape,q=local(p,u,e),er=e.r||20;', `function hits(p,u,e){
 const s=u.shape;
 let q=local(u.aimCenter||p,u,e),er=e.r||20;
 if(s.lab){
  const contains=window.BlazingAttackGeometryLab.contains(s,q);
  if(contains!==null)return contains;
  q.x-=s.labOffset;er=0;
 }`);
 patch("if(s.type==='circle')return d(p,e)<=s.r+er;", "if(s.type==='circle')return Math.hypot(q.x,q.y)<=s.r+er+1e-7;");
 patch('bbShadowPass=false){\n const bbAmaterasuFx', 'bbShadowPass=false,bbTargetLock=null,bbEnemyEffect=null){\n const bbAmaterasuFx');
 patch('let fx=name?unitFX(name):null;', 'let fx=bbEnemyEffect||(name?unitFX(name):null);');
 patch('let elapsed=window.BlazingArenaShadows.frameTime-fx.start;', 'let elapsed=(fx.activeClock?(window.BlazingBattlePause?.activeTime?.()??performance.now()):window.BlazingArenaShadows.frameTime)-fx.start;');
 patch('}else if(S.anim?.unitFX){', '}else if(!bbEnemyEffect&&S.anim?.unitFX){');
 patch('window.BlazingArenaLighting.capture(ctx,{x,y}),bbAmaterasuBase,lift),name,','window.BlazingArenaLighting.capture(ctx,{x,y}),bbAmaterasuBase,lift,bbTargetLock),name,');
 patch('(e.sizeScale||1),true);','(e.sizeScale||1),true,null,bbUltimateShot?.reactions?.get(e)||S.bbCascadeKO?.get(e));');
 patch('else {if(isEnemy)window.BlazingUltimate.recordEnemy', 'else {if(bbTargetLock)window.BlazingTargetConfirmationLab.outline(ctx,spriteRef,-w/2,spriteY,w,h,bbTargetLock);if(isEnemy)window.BlazingUltimate.recordEnemy');
 patch('let bbArenaDragPointerId=null;',`let bbArenaDragPointerId=null;
 function bbSelectAmaterasuPrimary(pair,point){
  if(!S.bbUltimateArmed)return false;
  const unit=front(pair),proxy=attackProxy(unit);
  if(!proxy.bbCascade)return false;
  const spec=window.BlazingUltimate.ability(unit);
  const choices=resolvePlayerTargets(pair,unit,proxy,true,spec,false).filter(enemy=>{
   const {bounds,ground}=window.BlazingArenaAnchors.body(enemy,enemy);
   return point.x>=bounds.x-8&&point.x<=bounds.x+bounds.width+8&&point.y>=bounds.y-8&&point.y<=ground.y+14;
  });
  if(!choices.length)return false;
  // Use encounter order for overlapping targets, so repeated taps cycle predictably.
  choices.sort((a,b)=>S.enemies.indexOf(a)-S.enemies.indexOf(b));
  const previous=S.bbAmaterasuSelection?.turn===S.ready?S.bbAmaterasuSelection.enemy:null;
  const enemy=choices[(choices.indexOf(previous)+1)%choices.length];
  S.bbAmaterasuSelection={turn:S.ready,enemy};
  S.log='Amaterasu primary · '+enemy.name;
  return true;
 }`);
 patch(' let cancelMove=!!S.bbArenaMagnet?.engaged||d(p,origin)<=BB_MAGNET_ENTER;',` let cancelMove=!!S.bbArenaMagnet?.engaged||d(p,origin)<=BB_MAGNET_ENTER;
 const release=S.bbUltimateArmed?inputPoint(ev):null;
 const grab=S.dragGrabOffset;
 const tapTarget=cancelMove&&S.bbUltimateArmed&&grab&&!S.bbArenaMagnet?.departed
  &&Math.hypot(release.x-(origin.x-grab.x),release.y-(origin.y-grab.y))<10?release:null;`);
 patch('p.x=origin.x;p.y=origin.y;S.dragOrigin=null;',`p.x=origin.x;p.y=origin.y;S.dragOrigin=null;
       if(tapTarget&&bbSelectAmaterasuPrimary(p,tapTarget)){updateUI();return;}`);
 patch('return bbItachiAmaterasu(u,{x:p.x,y:p.y},targets,bbUltimateSpec);','return bbItachiAmaterasu(u,{x:p.x,y:p.y},targets,bbUltimateSpec,proxy.bbCascade);');
 const from=html.indexOf('function previewHits(');
 const to=html.indexOf('function updateFacing()',from);
 if(from<0||to<0)throw Error('Combat precision preview anchor missing');
 patch(html.slice(from,to),`function resolvePlayerTargets(p,u,proxy,useJutsu,bbUltimateSpec,supportJutsu){
 if(supportJutsu||!proxy.shape)return [];
 const enemies=aliveEnemies();
 const targets=enemies.filter(e=>hits(p,proxy,e));
 if(useJutsu){
  if(u.name==='Itachi'&&bbUltimateSpec){
   if(proxy.bbCascade)return window.BlazingUltimate.cascadeTargets(p,targets,S.bbAmaterasuSelection?.turn===S.ready?S.bbAmaterasuSelection.enemy:null);
   return window.BlazingUltimate.targets(p,targets,enemies,bbUltimateSpec);
  }
  if(u.name==='Johnny Fore')return targets.filter(e=>e===proxy.johnTarget);
  if(u.name==='Nio')return targets.filter(e=>e===proxy.nioBeamTarget);
  if(['Itachi','Sadao Maou','Sub-Zero'].includes(u.name))return targets.sort((a,b)=>d(p,a)-d(p,b)).slice(0,1);
 }else if(targets.length>1){
  let basic;
  try{basic=canonicalUnit(u.name)?.abilities?.basic}catch(_){}
  if(basic?.target_mode==='single')return targets.sort((a,b)=>d(p,a)-d(p,b)).slice(0,1);
 }
 return targets;
}

function previewHits(p,proxy,target){
 const unit=front(p),useJutsu=S.action==='jutsu';
 const spec=useJutsu&&S.bbUltimateArmed?window.BlazingUltimate.ability(unit):null;
 return resolvePlayerTargets(p,unit,proxy,useJutsu,spec,useJutsu&&isAllySupportJutsu(unit)).includes(target);
}

`);
 const commit=html.indexOf(' let targets=supportJutsu?');
 const startAction=html.indexOf(' p.gauge=0;',commit);
 const narrow=html.indexOf(" if(!useJutsu){",startAction);
 const miss=html.indexOf(' if(!targets.length){',narrow);
 if([commit,startAction,narrow,miss].some(i=>i<0)||!html.slice(narrow,miss).includes('basicAbility.target_mode'))throw Error('Combat precision resolution anchor missing');
 patch(html.slice(narrow,miss),'');
 patch(html.slice(commit,startAction),' const targets=resolvePlayerTargets(p,u,proxy,useJutsu,bbUltimateSpec,supportJutsu);\n');

 const aimStart=html.indexOf(' const showPlayer=');
 const aimEnd=html.indexOf('\n S.enemies.forEach',aimStart);
 if(aimStart<0||aimEnd<0)throw Error('Combat precision aim anchor missing');
 patch(html.slice(aimStart,aimEnd),` const activePair=S.ready?.kind==='pair'?S.ready.ref:null;
 const attackUnit=activePair?front(activePair):null;
 const jutsu=S.action==='jutsu';
 const showPlayer=!!attackUnit&&attackUnit.hp>0&&S.phase==='player'&&!S.anim
  &&(!window.BlazingBattlePause?.isPaused?.()||window.BlazingDesignLab.previewing())
  &&(S.drag?(!S.bbArenaMagnet?.engaged&&d(activePair,S.dragOrigin)>BB_MAGNET_ENTER):jutsu||window.BlazingDesignLab.enabled())
  &&(!jutsu||window.BlazingChakra.available(attackUnit,S.bbUltimateArmed?'ultimate':'jutsu'));
 const proxy=showPlayer?attackProxy(attackUnit):null;
 const support=jutsu&&attackUnit&&isAllySupportJutsu(attackUnit);
 const ultimate=showPlayer&&jutsu&&S.bbUltimateArmed?window.BlazingUltimate.ability(attackUnit):null;
 const aimed=showPlayer&&!support&&proxy.shape;
 const confirmed=aimed?resolvePlayerTargets(activePair,attackUnit,proxy,jutsu,ultimate,false):[];
 const tier=aimed&&jutsu&&isUltimateAction(attackUnit)?'ultimate':jutsu?'jutsu':'basic';
 const labEnabled=window.BlazingDesignLab.enabled();
 const attackId=attackUnit?UNIT_NAME_TO_ID[attackUnit.name]:null;
 const energy=aimed&&labEnabled?window.BlazingDesignLab.get('energy',attackId,tier):null;
 const confirmation=aimed&&labEnabled?window.BlazingDesignLab.get('confirmation',attackId,tier):null;
 const readability=window.BlazingCombatReadability;
 const controllable=labEnabled?readability.controllable(S):null;
 const activeProfile=controllable?readability.activeProfile(attackUnit,attackId):null;
 const activeSignal=activeProfile?readability.activeSignal(activeProfile):0;
 if(aimed){
   const shape=proxy.shape;
   // The committed pair position is the floor-plane destination. Sprite
   // registration offsets and the camera's visual actor scale stay out of range math.
   const options={origin:proxy.aimCenter||activePair,shape,rotation:proxy.rotation||0,bounds:BATTLE_BOUNDS,precision:true,energy:energy?.enabled?energy:null,reduced:bbReduced};
   const draw=window.BlazingBattlefieldRenderer.drawShape;
   window.BlazingIronveil.trackAim(options,point=>hits(activePair,proxy,point),draw);
   draw(ctx,options);
 }
`);
 const ringStart=html.indexOf(' const ringActor=');
 const items=html.indexOf(' for(const item of scene)',ringStart);
 if(ringStart<0||items<0)throw Error('Combat precision HP preview anchor missing');
 patch(html.slice(ringStart,items),'');
 patch('item.liveHit=enemy&&unit.hp>0&&showPlayer&&activePair&&!ringSupport&&previewHits(activePair,ringProxy,unit);',`item.liveHit=enemy&&confirmed.includes(unit);
   if(item.liveHit&&confirmation)item.bbTargetLock={config:confirmation,color:confirmation.inherit?energy.color:confirmation.color,primary:unit===confirmed[0],now:window.BlazingArenaShadows.frameTime,reduced:bbReduced};`);
 patch('if(rings.capBehind(item.ring))rings.cap(ctx,item.ring);',`if(rings.capBehind(item.ring))rings.cap(ctx,item.ring);
   if(activeProfile&&!enemy&&item.pair===controllable)readability.aura(ctx,item.ring,activeProfile,activeSignal);
   if(item.bbTargetLock)window.BlazingTargetConfirmationLab.ground(ctx,foot,(unit.r||20)*depth,item.bbTargetLock);`);
 patch('(e.sizeScale||1)\n   ));','(e.sizeScale||1),false,item.bbTargetLock,bbUltimateShot?.reactions?.get(e)||S.bbCascadeKO?.get(e)\n   ));');
 patch("   if(linkState.linked)window.BlazingBattlefieldRenderer.drawOverheadLinkIcon(ctx,{x:pos.x,y:playerSpriteTopY(p,selected)-10,strength:linkVisualStrength(p)});", `   if(linkState.linked)window.BlazingBattlefieldRenderer.drawOverheadLinkIcon(ctx,{x:pos.x,y:playerSpriteTopY(p,selected)-10,strength:linkVisualStrength(p)});
   if(activeProfile&&p===controllable){
     const top=Math.min(playerSpriteTopY(p,selected),window.BlazingArenaAnchors.body(pos,u).head.y);
     readability.crown(ctx,pos.x,top,activeProfile,activeSignal);
   }`);
 const before=html.indexOf("   const activePlayer=S.ready",html.indexOf(' // BODY PASS — depth sorted.'));
 const body=html.indexOf('   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget',before);
 if(before<0||body<0)throw Error('Combat precision enemy preview anchor missing');
 patch(html.slice(before,body),'');
 const lock=html.indexOf("   if(targetLock&&targetLock.color");
 const lockEnd=html.indexOf('\n });',lock);
 if(lock<0||lockEnd<0)throw Error('Combat precision lock anchor missing');
 patch(html.slice(lock,lockEnd),`   if(item.bbTargetLock?.primary){
     const {head}=window.BlazingArenaAnchors.body(pos,e);
     window.BlazingIronveil.trackTargetLock({head,lock:item.bbTargetLock},window.BlazingTargetConfirmationLab.marker);
   }
   if(!confirmation&&aimed&&e.hp>0){
     const {chest,bounds}=window.BlazingArenaAnchors.body(pos,e);
     window.BlazingIronveil.trackTargetLock(
       {x:chest.x,y:chest.y,width:bounds.width,height:bounds.height,valid:item.liveHit},
       window.BlazingBattlefieldRenderer.drawAttackConfirmation
     );
   }`);
 return html;
}
