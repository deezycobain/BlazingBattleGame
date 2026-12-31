import { readFileSync } from 'node:fs';
import { replaceOne } from './widescreen-preview-entry.mjs';

export function withBattlefieldHealth(html){
 const patch=(before,after)=>{html=replaceOne(html,before,after)};
 const config=JSON.parse(readFileSync('assets/ui/combat/whisper-ink-ring/ring_config.json','utf8'));
 patch('<head>',`<head><script>window.BB_HEALTH_RING_CONFIG=${JSON.stringify(config)};</script><script src="runtime/rendering/battlefield-health-rings.js"></script>`);
 patch("const showPlayer=S.phase==='player'&&S.ready?.kind==='pair'&&(S.drag||S.action==='normal'||S.action==='jutsu');",
  "const showPlayer=S.phase==='player'&&S.ready?.kind==='pair'&&(S.drag||S.action==='jutsu');");
 const first=html.indexOf(' // RESOURCE PASS — beneath every depth-sorted body');
 const end=html.indexOf(' // BODY PASS — depth sorted.',first);
 if(first<0||end<0)throw Error('Battlefield HP resource pass missing');
 patch(html.slice(first,end),` // Ground rings use the same back-to-front order as the actors.
 const rings=window.BlazingHealthRings;
 rings.begin(S.enemies,window.BlazingBattlePause?.activeTime?.()??window.BlazingArenaShadows.frameTime,!!window.BlazingBattlePause?.isPaused?.(),bbReduced,window.BlazingIronveil.selectedMap.id);
 const ringActor=S.ready?.kind==='pair'?front(S.ready.ref):null;
 const ringProxy=ringActor?attackProxy(ringActor):null;
 const ringSupport=ringActor&&S.action==='jutsu'&&isAllySupportJutsu(ringActor);
 for(const item of scene){
   const enemy=item.kind==='enemy',unit=enemy?item.enemy:item.unit;
   const active=!enemy&&item.selected;
   item.liveHit=enemy&&unit.hp>0&&showPlayer&&activePair&&!ringSupport&&previewHits(activePair,ringProxy,unit);
   if(!enemy&&unit.hp>0)window.BlazingBattleDock?.drawArenaSwapPulse(ctx,item.pair,item.pos);
   if(enemy&&unit.hp>0)window.BlazingArchiveBattleHud?.drawStatusMarkers?.(ctx,{x:item.pos.x,y:item.pos.y,target:unit});
   const castTarget=enemy&&(bbUltimateShot?.targets.includes(unit)||bbNioShot?.targetRef===unit||bbJohnShot?.targetRef===unit);
   const targeted=!!item.liveHit||castTarget;
   const depth=window.BlazingIronveil.actorScale(item.pos.y);
   const size=enemy?(unit.sizeScale||1):(unit.renderScale||1);
   const elite=enemy&&(size>=1.18||unit.boss===true||unit.bbBasicEnemyId==='cinder_brute');
   const foot=window.BlazingArenaAnchors.ground(item.pos);
   item.ring=rings.draw(ctx,unit,foot,{enemy,active,targeted,elite,scale:depth*Math.min(1.2,elite?Math.max(1,size/1.18):size)});
   if(rings.capBehind(item.ring))rings.cap(ctx,item.ring);
 }

`);
 patch(`   const proxy=activePlayer?attackProxy(activePlayer):null;
   const supportJutsu=activePlayer&&S.action==='jutsu'&&isAllySupportJutsu(activePlayer);
   const liveHit=showPlayer&&activePair&&!supportJutsu&&previewHits(activePair,proxy,e);`, '   const liveHit=item.liveHit;');
 patch("      const targetPad=jutsu?", "      if(jutsu||comboLinked||activePlayer?.name==='Tyler'){\n      const targetPad=jutsu?");
 patch('     ctx.restore();\n   }\n\n   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget',
  '     ctx.restore();\n     }\n   }\n\n   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget');
 patch('   if(targetLock){\n     window.BlazingIronveil.protectActor', "   if(targetLock&&targetLock.color!=='#ffffff'){\n     window.BlazingIronveil.protectActor");
 patch('     ctx.restore();\n     return;\n   }\n\n   const e=item.enemy;', '     ctx.restore();\n     if(!rings.capBehind(item.ring))rings.cap(ctx,item.ring);\n     return;\n   }\n\n   const e=item.enemy;');
 patch("   if(targetLock&&targetLock.color!=='#ffffff'){", "   if(!rings.capBehind(item.ring))rings.cap(ctx,item.ring);\n   if(targetLock&&targetLock.color!=='#ffffff'){");
 return html;
}
