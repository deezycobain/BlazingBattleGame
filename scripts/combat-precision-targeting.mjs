import {replaceOne} from './widescreen-preview-entry.mjs';

export function withCombatPrecisionTargeting(source){
 let html=source;
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 const from=html.indexOf('function previewHits(');
 const to=html.indexOf('function updateFacing()',from);
 if(from<0||to<0)throw Error('Combat precision preview anchor missing');
 patch(html.slice(from,to),`function resolvePlayerTargets(p,u,proxy,useJutsu,bbUltimateSpec,supportJutsu){
 if(supportJutsu||!proxy.shape)return [];
 const enemies=aliveEnemies();
 const targets=enemies.filter(e=>hits(p,proxy,e));
 if(useJutsu){
  if(u.name==='Itachi'&&bbUltimateSpec)return window.BlazingUltimate.targets(p,targets,enemies,bbUltimateSpec);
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
  &&!window.BlazingBattlePause?.isPaused?.()
  &&(S.drag?(!S.bbArenaMagnet?.engaged&&d(activePair,S.dragOrigin)>BB_MAGNET_ENTER):jutsu)
  &&(!jutsu||window.BlazingChakra.available(attackUnit,S.bbUltimateArmed?'ultimate':'jutsu'));
 const proxy=showPlayer?attackProxy(attackUnit):null;
 const support=jutsu&&attackUnit&&isAllySupportJutsu(attackUnit);
 const ultimate=showPlayer&&jutsu&&S.bbUltimateArmed?window.BlazingUltimate.ability(attackUnit):null;
 const aimed=showPlayer&&!support&&proxy.shape;
 const confirmed=aimed?resolvePlayerTargets(activePair,attackUnit,proxy,jutsu,ultimate,false):[];
 if(aimed){
   const shape=proxy.shape;
   // The committed pair position is the floor-plane destination. Sprite
   // registration offsets and the camera's visual actor scale stay out of range math.
   const options={origin:activePair,shape,rotation:proxy.rotation||0,bounds:BATTLE_BOUNDS,precision:true};
   const draw=window.BlazingBattlefieldRenderer.drawShape;
   window.BlazingIronveil.trackAim(options,point=>hits(activePair,proxy,point),draw);
   draw(ctx,options);
 }
`);
 const ringStart=html.indexOf(' const ringActor=');
 const items=html.indexOf(' for(const item of scene)',ringStart);
 if(ringStart<0||items<0)throw Error('Combat precision HP preview anchor missing');
 patch(html.slice(ringStart,items),'');
 patch('item.liveHit=enemy&&unit.hp>0&&showPlayer&&activePair&&!ringSupport&&previewHits(activePair,ringProxy,unit);','item.liveHit=enemy&&confirmed.includes(unit);');
 const before=html.indexOf("   const activePlayer=S.ready",html.indexOf(' // BODY PASS — depth sorted.'));
 const body=html.indexOf('   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget',before);
 if(before<0||body<0)throw Error('Combat precision enemy preview anchor missing');
 patch(html.slice(before,body),'');
 const lock=html.indexOf("   if(targetLock&&targetLock.color");
 const lockEnd=html.indexOf('\n });',lock);
 if(lock<0||lockEnd<0)throw Error('Combat precision lock anchor missing');
 patch(html.slice(lock,lockEnd),`   if(aimed&&e.hp>0){
     const {chest,bounds}=window.BlazingArenaAnchors.body(pos,e);
     window.BlazingIronveil.trackTargetLock(
       {x:chest.x,y:chest.y,width:bounds.width,height:bounds.height,valid:item.liveHit},
       window.BlazingBattlefieldRenderer.drawAttackConfirmation
     );
   }`);
 return html;
}
