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
 patch(html.slice(first,end),` // Ground resources share the world transform. Emphasized rings draw last
 // on this layer while the body layer still occludes every back arc.
 const rings=window.BlazingHealthRings;
 rings.begin(S.enemies,window.BlazingBattlePause?.activeTime?.()??window.BlazingArenaShadows.frameTime,!!window.BlazingBattlePause?.isPaused?.(),bbReduced,window.BlazingIronveil.selectedMap.id);
 const ringActor=S.ready?.kind==='pair'?front(S.ready.ref):null;
 const ringProxy=ringActor?attackProxy(ringActor):null;
 const ringSupport=ringActor&&S.action==='jutsu'&&isAllySupportJutsu(ringActor);
 const ringItems=[];
 for(const item of scene){
   const enemy=item.kind==='enemy',unit=enemy?item.enemy:item.unit;
   const active=!enemy&&item.selected;
   item.liveHit=enemy&&unit.hp>0&&showPlayer&&activePair&&!ringSupport&&previewHits(activePair,ringProxy,unit);
   if(!enemy&&unit.hp>0)window.BlazingBattleDock?.drawArenaSwapPulse(ctx,item.pair,item.pos);
   if(enemy&&unit.hp>0)window.BlazingArchiveBattleHud?.drawStatusMarkers?.(ctx,{x:item.pos.x,y:item.pos.y,target:unit});
   const castTarget=enemy&&(bbUltimateShot?.targets.includes(unit)||bbNioShot?.targetRef===unit||bbJohnShot?.targetRef===unit);
   ringItems.push({item,unit,enemy,active,targeted:!!item.liveHit||castTarget});
 }
 ringItems.sort((a,b)=>Number(a.active||a.targeted)-Number(b.active||b.targeted));
 for(const row of ringItems){
   const {item,unit,enemy,active,targeted}=row;
   const depth=window.BlazingIronveil.actorScale(item.pos.y);
   const size=enemy?(unit.sizeScale||1):(unit.renderScale||1);
   const elite=enemy&&(size>=1.18||unit.boss===true||unit.bbBasicEnemyId==='cinder_brute');
   const foot=window.BlazingArenaAnchors.ground(item.pos);
   row.ring=rings.draw(ctx,unit,foot,{enemy,active,targeted,elite,scale:depth*Math.min(1.2,elite?Math.max(1,size/1.18):size)});
 }

`);
 patch(`   const proxy=activePlayer?attackProxy(activePlayer):null;
   const supportJutsu=activePlayer&&S.action==='jutsu'&&isAllySupportJutsu(activePlayer);
   const liveHit=showPlayer&&activePair&&!supportJutsu&&previewHits(activePair,proxy,e);`, '   const liveHit=item.liveHit;');
 patch("      const targetPad=jutsu?", "      if(jutsu||comboLinked||activePlayer?.name==='Tyler'){\n      const targetPad=jutsu?");
 patch('     ctx.restore();\n   }\n\n   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget',
  '     ctx.restore();\n     }\n   }\n\n   ctx.save();\n   ctx.globalAlpha=1;\n   window.BlazingUltimate.withTarget');
 patch('   if(targetLock){\n     window.BlazingIronveil.protectActor', "   if(targetLock&&targetLock.color!=='#ffffff'){\n     window.BlazingIronveil.protectActor");
 patch(' const atmosphereDelta=window.BlazingIronveil.drawForeground(ctx,performance.now());',
  ' for(const row of ringItems)rings.cap(ctx,row.ring);\n const atmosphereDelta=window.BlazingIronveil.drawForeground(ctx,performance.now());');
 return html;
}
