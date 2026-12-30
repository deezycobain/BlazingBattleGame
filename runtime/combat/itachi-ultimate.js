(()=> {
'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lastBurnTurn=new WeakMap();
function ability(unit){return window.BlazingChakra?.ability(unit,'ultimate')}
function available(unit){return !!ability(unit)&&window.BlazingChakra.available(unit,'ultimate')}
function targets(origin,eligible,enemies,spec){
 const main=[...new Set(eligible)].filter(e=>e?.hp>0).sort((a,b)=>distance(origin,a)-distance(origin,b))[0];
 if(!main)return [];
 return [main,...[...new Set(enemies)].filter(e=>e!==main&&e?.hp>0&&distance(main,e)<=spec.spread_radius).sort((a,b)=>distance(main,a)-distance(main,b))];
}
function impact(unit,target,primary,spec){
 const combat=window.BlazingCombatRuntime;
 const damage=combat.computeScaledDamage(unit.attack,primary?spec.damage_multiplier:spec.splash_multiplier);
 const result=combat.applyDamage(target,damage);
 if(target.hp>0){
  const raw=Math.max(1,Math.min(spec.burn.max_damage_per_turn,Math.round(target.maxHp*spec.burn.damage_percent_max_hp)));
  const previous=combat.getStatus(target,'burn')?.damage||0;
  const applied=combat.applyStatus(target,'burn',{turns:spec.burn.turns,source:unit.name});
  applied.status.damage=Math.max(previous,raw);
 }
 return result;
}
function tickBurn(target,turn){
 const combat=window.BlazingCombatRuntime,status=combat.getStatus(target,'burn');
 if(!status||target.hp<=0||!turn||lastBurnTurn.get(target)===turn)return null;
 lastBurnTurn.set(target,turn);
 const result=combat.applyDamage(target,status.damage);
 const consumed=combat.consumeStatusTurn(target,'burn');
 return {...result,remaining:consumed.after};
}
// Supplied Amaterasu Crossing: 120 ordered cells, split into six low-memory pages.
const ASSET_ROOT='assets/characters/itachi/vfx/ultimate/amaterasu/';
const FRAME_MS=1000/30,FRAME_COUNT=120,CELL=256,DURATION=4000,RELEASE=700,FLIGHT=800,IGNITION=250;
const CAST_DURATION=2000,BLOWN_DURATION=1500,CAST_ROOT='assets/characters/itachi/sprites/runtime/ultimate/amaterasu/',BLOWN_ROOT='assets/characters/itachi/vfx/ultimate/amaterasu-blown/';
const atlasPages=[],bodyPages=[],blownPages=[];
function atlasFrame(age,count,perPage,cols,width,height){
 if(age<0||age>=count*1000/30)return null;
 const index=Math.min(count-1,Math.floor(age/FRAME_MS+1e-7)),cell=index%perPage;
 return {index,page:Math.floor(index/perPage),sx:cell%cols*width,sy:Math.floor(cell/cols)*height};
}
const bodyFrameAt=age=>atlasFrame(age,60,20,10,256,256);
const blownFrameAt=age=>atlasFrame(age,45,18,9,256,144);
function ready(image){return !!image?.complete&&image.naturalWidth>0}
function loadPages(pages,root,count){
 for(let i=0;i<count;i++)if(!pages[i]){const im=new Image();im.src=root+'atlas-'+i+'.webp';pages[i]=im;}
}
function drawBody(ctx,actor,age,idle,w,h,y,shadowPass){
 const frame=bodyFrameAt(age),image=frame&&bodyPages[frame.page];
 const renderer=shadowPass?window.BlazingArenaShadows:window.BlazingArenaLighting;
 const drawIdle=()=>renderer.draw(ctx,actor,idle,-w/2,y,w,h);
 if(!frame||!ready(image))return drawIdle();
 const blend=clamp((age-1820)/180),drawCast=()=>renderer.draw(ctx,actor,image,frame.sx,frame.sy,256,256,-w/2,y,w,h);
 if(shadowPass)return blend>.5?drawIdle():drawCast();
 ctx.save();const alpha=ctx.globalAlpha;
 ctx.globalAlpha=alpha*(1-blend);drawCast();
 if(blend>0){ctx.globalAlpha=alpha*blend;drawIdle();}
 ctx.restore();
}
function mouthAnchor(age){
 // The first two ignition frames precede the full forward lean.
 const p=clamp((age-700)/67);
 return {x:.56+(.73-.56)*p,y:.12+(.305-.12)*p};
}
function recordMouth(ctx,base,fx,w,h,spriteY){
 if(!base||fx.elapsed<RELEASE||fx.elapsed>1170)return;
 const m=mouthAnchor(fx.elapsed),matrix=base.inverse().multiply(ctx.getTransform());
 const x=(m.x-.5)*w,y=spriteY+m.y*h;
 fx.mouth={x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f};
}
function drawBlown(ctx,fx,age){
 const frame=blownFrameAt(age-fx.timing.release),image=frame&&blownPages[frame.page];if(!frame||!ready(image))return;
 const dir=fx.primary.x>=fx.actor.x?1:-1,scale=scaleAt(fx.actor);
 const origin=fx.mouth||{x:fx.actor.x+dir*18*scale,y:fx.actor.y-44*scale};
 const end={x:fx.primary.x,y:fx.primary.y-18*scaleAt(fx.primary)};
 const dx=end.x-origin.x,dy=end.y-origin.y,len=Math.max(12,Math.hypot(dx,dy));
 const w=len/.815,h=76*scale;
 ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(Math.atan2(dy*dir,dx*dir));ctx.scale(dir,1);
 // Cross-fade the nonempty final tail into the target engulf.
 ctx.globalAlpha*=1-clamp((age-fx.timing.release-1250)/250);
 ctx.drawImage(image,frame.sx,frame.sy,256,144,-.105*w,-.479*h,w,h);ctx.restore();
}
function preload(){
 if(typeof Image==='undefined')return;
 loadPages(atlasPages,ASSET_ROOT,6);loadPages(bodyPages,CAST_ROOT,3);loadPages(blownPages,BLOWN_ROOT,3);
}
preload();
function timing(count){
 const stagger=i=>Math.min(520,i*130);
 return {release:RELEASE,flight:FLIGHT,arrival:RELEASE+FLIGHT,ignition:IGNITION,stagger,total:RELEASE+FLIGHT+DURATION+stagger(Math.max(0,count-1))};
}
function frameAt(age){
 if(age<0||age>=DURATION)return null;
 const index=Math.min(FRAME_COUNT-1,Math.floor(age/FRAME_MS+1e-7)),cell=index%20;
 return {index,page:Math.floor(index/20),sx:cell%5*CELL,sy:Math.floor(cell/5)*CELL};
}
function drawFrame(ctx,x,y,size,age,alpha=1){
 const frame=frameAt(age);if(!frame)return false;
 const image=atlasPages[frame.page];if(!image?.complete||!image.naturalWidth)return false;
 ctx.save();ctx.globalAlpha*=alpha;
 ctx.drawImage(image,frame.sx,frame.sy,CELL,CELL,x-size*.5,y-size*.83,size,size);
 ctx.restore();return true;
}
function scaleAt(e){return (window.BlazingIronveil?.actorScale(e.y)??1)*clamp((e.r||19)/19,.85,1.35)}
function drawCast(ctx,fx,now,reduced){
 const age=fx.elapsed??(now-fx.start),t=fx.timing;
 if(age<0||age>=fx.total)return;
 drawBlown(ctx,fx,age);
 for(const [i,e] of fx.targets.entries()){
  const local=age-t.arrival-t.stagger(i);
  drawFrame(ctx,e.x,e.y,(i===0?174:148)*scaleAt(e),local);
 }
}
function camera(fx,now,view,reduced){
 if(reduced)return null;
 const age=fx.elapsed??(now-fx.start);if(age<0||age>=fx.total)return null;
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
 const envelope=smooth(age/380)*(1-smooth((age-(fx.total-520))/520));
 const points=[fx.actor,...fx.targets],xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys)-85,bottom=Math.max(...ys)+20;
 const maxZoom=Math.max(1,Math.min(1.24,view.width/(right-left+115),view.height/(bottom-top+75)));
 const zoom=1+(maxZoom-1)*envelope,hw=view.width/(2*zoom),hh=view.height/(2*zoom);
 const centerX=view.left+view.width/2,centerY=view.height/2;
 return {zoom,x:clamp(centerX+((left+right)/2-centerX)*envelope,view.left+hw,view.left+view.width-hw),
 y:clamp(centerY+((top+bottom)/2-centerY)*envelope,hh,view.height-hh),darken:.16*envelope};
}
function drawBurn(ctx,target,x,y,now,reduced,castActive=false){
 const status=window.BlazingCombatRuntime.getStatus(target,'burn');if(!status)return;
 // One authored hold pose for the persistent status; never loop the 4s cinematic.
 if(!castActive)drawFrame(ctx,x,y,70*scaleAt(target),1550,reduced?.68:.62+.08*Math.sin(now/380));
 ctx.save();ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillStyle='#deacff';ctx.strokeStyle='#210b35';ctx.lineWidth=2.4;const label='BURN '+status.turns;ctx.strokeText(label,x,y-63);ctx.fillText(label,x,y-63);ctx.restore();
}
window.BlazingUltimate=Object.freeze({ability,available,targets,impact,tickBurn,drawCast,drawBurn,camera,timing,frameAt,bodyFrameAt,blownFrameAt,drawBody,mouthAnchor,recordMouth,preload});
})();
