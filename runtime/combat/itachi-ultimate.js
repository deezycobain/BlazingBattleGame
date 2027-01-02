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
function cascadeTargets(origin,eligible,selected){
 const enemies=[...new Set(eligible)].filter(enemy=>enemy.hp>0);
 const primary=enemies.includes(selected)?selected:enemies.reduce((closest,enemy)=>
  !closest||distance(origin,enemy)<distance(origin,closest)?enemy:closest,null);
 if(!primary)return [];
 return [primary,...enemies.filter(enemy=>enemy!==primary).sort((a,b)=>distance(primary,a)-distance(primary,b))];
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
const FRAME_MS=1000/30,FRAME_COUNT=120,CELL=256,DURATION=2500,DISSIPATION=350,RELEASE=700,FLIGHT=700,IGNITION=120;
const CAST_DURATION=2200,BLOWN_DURATION=1500,CAST_ROOT='assets/characters/itachi/sprites/runtime/ultimate/amaterasu/',BLOWN_ROOT='assets/characters/itachi/vfx/ultimate/amaterasu-blown/';
const atlasPages=[],bodyPages=[],blownPages=[];
function atlasFrame(age,count,perPage,cols,width,height){
 if(age<0||age>=count*1000/30)return null;
 const index=Math.min(count-1,Math.floor(age/FRAME_MS+1e-7)),cell=index%perPage;
 return {index,page:Math.floor(index/perPage),sx:cell%cols*width,sy:Math.floor(cell/cols)*height};
}
const bodyFrameAt=age=>atlasFrame(age<RELEASE?age:RELEASE+(age-RELEASE)*1300/(CAST_DURATION-RELEASE),60,20,10,256,256);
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
 const blend=clamp((age-(CAST_DURATION-180))/180),drawCast=()=>renderer.draw(ctx,actor,image,frame.sx,frame.sy,256,256,-w/2,y,w,h);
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
 return [atlasPages,bodyPages,blownPages];
}
if(typeof document==='undefined'||!document.documentElement.hasAttribute('data-bb-unified'))preload();
function timing(count,cascade){
 const stagger=cascade
  ? i=>i===0?0:cascade.delay+(i-1)*cascade.stagger
  : i=>Math.min(520,i*130);
 const arrival=RELEASE+FLIGHT+(cascade?IGNITION:0);
 return {release:RELEASE,flight:FLIGHT,arrival,ignition:cascade?0:IGNITION,engulf:DURATION,dissipation:DISSIPATION,cast:CAST_DURATION,stagger,total:arrival+DURATION+stagger(Math.max(0,count-1))};
}
function frameAt(age){
 if(age<0||age>=DURATION)return null;
 const index=Math.min(FRAME_COUNT-1,Math.floor(age*FRAME_COUNT/DURATION+1e-7)),cell=index%20;
 return {index,page:Math.floor(index/20),sx:cell%5*CELL,sy:Math.floor(cell/5)*CELL};
}
function drawFrame(ctx,x,y,size,age,alpha=1,width=size){
 const frame=frameAt(age);if(!frame)return false;
 const image=atlasPages[frame.page];if(!image?.complete||!image.naturalWidth)return false;
 ctx.save();ctx.globalAlpha*=alpha;
 ctx.drawImage(image,frame.sx,frame.sy,CELL,CELL,x-width*.5,y-size*.83,width,size);
 ctx.restore();return true;
}
function scaleAt(e){return (window.BlazingIronveil?.actorScale(e.y)??1)*clamp((e.r||19)/19,.85,1.35)}
// The body pass records the same source crop and transform as the enemy renderer.
// A small alpha mask is cached per source/crop; no full battlefield readback.
const enemyGeometry=new WeakMap(),alphaBounds=new WeakMap();
let activeTarget=null;
function withTarget(target,draw){const prior=activeTarget;activeTarget=target;try{return draw()}finally{activeTarget=prior}}
function visibleBounds(image,sx,sy,sw,sh){
 let cached=alphaBounds.get(image);if(!cached){cached=new Map();alphaBounds.set(image,cached)}
 const key=[sx,sy,sw,sh].join(':');if(cached.has(key))return cached.get(key);
 let bounds={left:0,top:0,right:1,bottom:1};
 try{
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,sx,sy,sw,sh,0,0,64,64);const d=g.getImageData(0,0,64,64).data;
  let l=64,t=64,r=-1,b=-1;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(d[(y*64+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(r>=l&&b>=t)bounds={left:l/64,top:t/64,right:(r+1)/64,bottom:(b+1)/64};
 }catch{}
 cached.set(key,bounds);return bounds;
}
function recordEnemy(ctx,base,lift,image,...args){
 if(!activeTarget||!base||!image?.naturalWidth)return;
 let sx=0,sy=0,sw=image.naturalWidth,sh=image.naturalHeight,x,y,w,h;
 if(args.length===4)[x,y,w,h]=args;else if(args.length===8)[sx,sy,sw,sh,x,y,w,h]=args;else return;
 const b=visibleBounds(image,sx,sy,sw,sh),m=base.inverse().multiply(ctx.getTransform());
 const point=(u,v)=>({x:m.a*(x+w*u)+m.c*(y+h*v)+m.e,y:m.b*(x+w*u)+m.d*(y+h*v)+m.f});
 const corners=[point(b.left,b.top),point(b.right,b.top),point(b.left,b.bottom),point(b.right,b.bottom)];
 const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y),height=Math.max(...ys)-Math.min(...ys),width=Math.max(...xs)-Math.min(...xs);
 if(height>0&&width>0)enemyGeometry.set(activeTarget,{x:activeTarget.x,y:Math.max(...ys)+(Number(lift)||0),height,width});
}
function captureEnemy(ctx,renderer,base,lift,lock){
 if(!activeTarget)return renderer;
 return new Proxy(renderer,{get(t,k){if(k==='drawImage')return (image,...args)=>{if(lock)window.BlazingTargetConfirmationLab.outlineSprite(ctx,image,args,lock);recordEnemy(ctx,base,lift,image,...args);return t.drawImage(image,...args)};const v=Reflect.get(t,k,t);return typeof v==='function'?v.bind(t):v},set(t,k,v){return Reflect.set(t,k,v,t)}});
}
function engulfGeometry(target,primary=true){
 const rendered=enemyGeometry.get(target),scale=scaleAt(target);
 if(!rendered)return {measured:false,x:target.x,y:target.y+12*scale,height:(primary?174:148)*scale,width:(primary?174:148)*scale};
 const height=rendered.height*1.48;
 return {measured:true,x:rendered.x,y:rendered.y,height,width:Math.max(height,rendered.width*1.4)};
}
function drawCast(ctx,fx,now,reduced){
 const age=fx.elapsed??(now-fx.start),t=fx.timing;
 if(age<0||age>=fx.total)return;
 drawBlown(ctx,fx,age);
 for(const [i,e] of fx.targets.entries()){
  const local=age-t.arrival-t.stagger(i);
  if(local<0||local>=t.engulf)continue;
  const g=engulfGeometry(e,i===0);
  drawFrame(ctx,g.x,g.y,g.height,local,1-clamp((local-t.engulf+t.dissipation)/t.dissipation),g.width);
 }
}
function camera(fx,now,view,reduced){
 return window.BlazingArenaCinematic.sample('PRECISION',{age:fx.elapsed??now-fx.start,
  total:fx.total,caster:fx.actor,targets:fx.targets},view,reduced);
}
function drawBurn(ctx,target,x,y,now,reduced,castActive=false){
 const status=window.BlazingCombatRuntime.getStatus(target,'burn');if(!status)return;
 // One authored hold pose for the persistent status, independent of the cinematic.
 if(!castActive)drawFrame(ctx,x,y,70*scaleAt(target),1550,reduced?.68:.62+.08*Math.sin(now/380));
 ctx.save();ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillStyle='#deacff';ctx.strokeStyle='#210b35';ctx.lineWidth=2.4;const label='BURN '+status.turns;ctx.strokeText(label,x,y-63);ctx.fillText(label,x,y-63);ctx.restore();
}
window.BlazingUltimate=Object.freeze({ability,available,targets,cascadeTargets,impact,tickBurn,drawCast,drawBurn,camera,timing,frameAt,bodyFrameAt,blownFrameAt,drawBody,mouthAnchor,recordMouth,withTarget,recordEnemy,captureEnemy,engulfGeometry,preload});
})();

