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
// Original flame shapes, black cores, lavender edges and sparse drifting embers.
// Deterministic phase by index: no random allocation per frame or new image assets.
function flame(ctx,x,y,scale,time,alpha=1,seed=0,reduced=false){
 if(alpha<=0||scale<=0)return;
 const t=reduced?0:time/130;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha*=alpha;
 const aura=ctx.createRadialGradient(0,-21,2,0,-21,62);
 aura.addColorStop(0,'rgba(115,32,230,.42)');aura.addColorStop(.48,'rgba(91,17,150,.22)');aura.addColorStop(1,'rgba(21,0,50,0)');
 ctx.fillStyle=aura;ctx.fillRect(-62,-83,124,124);
 ctx.fillStyle='rgba(9,2,18,.75)';ctx.beginPath();ctx.ellipse(0,0,30,9,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<7;i++){
  const phase=seed*1.3+i*2.21+t*.72,w=13+(i%3)*4,dx=(i-3)*8;
  const h=32+(i%3)*13+Math.sin(phase)*7,lean=Math.sin(phase*.7)*14;
  ctx.beginPath();ctx.moveTo(dx-w,1);
  ctx.bezierCurveTo(dx-w*1.25,-h*.3,dx+w*.25,-h*.6,dx+lean,-h);
  ctx.bezierCurveTo(dx+lean+w*.5,-h*.55,dx+w*1.15,-h*.38,dx+w,0);
  ctx.quadraticCurveTo(dx,-8,dx-w,1);ctx.closePath();
  ctx.fillStyle=i%2?'#10051c':'#08030f';ctx.shadowColor='#8c32ff';ctx.shadowBlur=5;ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle=i%3?'rgba(146,65,245,.74)':'rgba(219,163,255,.85)';ctx.lineWidth=1.1;ctx.stroke();
 }
 if(!reduced){ctx.shadowColor='#b46aff';ctx.shadowBlur=5;ctx.fillStyle='#d4a0ff';
  for(let i=0;i<8;i++){const p=(t*.16+i*.137+seed*.09)%1,dx=Math.sin(i*2.7+t*.22)*(12+20*p);ctx.globalAlpha=alpha*(1-p)*.8;ctx.beginPath();ctx.ellipse(dx,-12-p*76,1.3,2.8,0,0,Math.PI*2);ctx.fill()}
 }
 ctx.restore();
}
function drawCast(ctx,fx,now,reduced){
 const age=now-fx.start;if(age<0||age>fx.total)return;
 const wind=clamp(age/fx.impactAt),after=clamp((age-fx.impactAt)/(fx.total-fx.impactAt));
 if(age<fx.impactAt){
  flame(ctx,fx.actor.x,fx.actor.y+3,.65+.85*wind,age,.75*wind,3,reduced);
  ctx.save();ctx.globalAlpha=.72*wind;ctx.strokeStyle='#c282ff';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(fx.primary.x,fx.primary.y,12+32*wind,5+10*wind,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }else{
  const fade=1-Math.pow(after,2);
  for(const [i,e] of fx.targets.entries()){
   const spread=clamp((age-fx.impactAt-i*70)/260);
   if(spread<=0)continue;
   const size=(i===0?1.95:1.45)*(.62+.38*spread);
   flame(ctx,e.x,e.y+5,size,age,fade,i+1,reduced);
  }
  ctx.save();ctx.globalAlpha=.58*fade;ctx.strokeStyle='#b76cff';ctx.lineWidth=2.4;
  ctx.beginPath();ctx.ellipse(fx.primary.x,fx.primary.y,18+fx.radius*after,7+fx.radius*.38*after,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
}
function camera(fx,now,view,reduced){
 if(reduced)return null;
 const age=now-fx.start;if(age<0||age>=fx.total)return null;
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
function drawBurn(ctx,target,x,y,now,reduced){
 const status=window.BlazingCombatRuntime.getStatus(target,'burn');if(!status)return;
 flame(ctx,x,y+3,.64,now,.58,2,reduced);
 ctx.save();ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillStyle='#deacff';ctx.strokeStyle='#210b35';ctx.lineWidth=2.4;const label='BURN '+status.turns;ctx.strokeText(label,x,y-63);ctx.fillText(label,x,y-63);ctx.restore();
}
window.BlazingUltimate=Object.freeze({ability,available,targets,impact,tickBurn,drawCast,drawBurn,camera});
})();
