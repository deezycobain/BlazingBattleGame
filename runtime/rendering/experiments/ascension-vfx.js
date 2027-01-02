// Ascension V2: pooled, presentation-only energy VFX. No combat state mutations.
(function(root){'use strict';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number.isFinite(+n)?+n:a));
const budgets=Object.freeze({low:48,balanced:96,high:160});
const defaults=Object.freeze({enabled:false,quality:'balanced',intensity:.75,size:.31,spread:.33,trails:.96,glow:.70,debris:.35,shockwave:.50,darken:.40,color:'#4ce8ff'});
const profiles=new Map();
const pool=Array.from({length:160},()=>({x:0,y:0,vx:0,vy:0,age:0,life:0,r:1,kind:0}));
let active=null,pausedAt=0,count=0,fps=0;
function config(id='nio:kamehameha'){return Object.freeze({...defaults,...profiles.get(id)})}
function configure(id,patch){const next={...config(id)};for(const key of ['intensity','size','spread','trails','glow','debris','shockwave','darken'])if(key in patch)next[key]=clamp(patch[key],0,1);if(['low','balanced','high'].includes(patch.quality))next.quality=patch.quality;if(typeof patch.enabled==='boolean')next.enabled=patch.enabled;if(/^#[0-9a-f]{6}$/i.test(patch.color||''))next.color=patch.color;profiles.set(id,next);return config(id)}
function end(){active=null;count=0;pausedAt=0}
function begin(id,fx,now=performance.now()){end();if(!config(id).enabled||!fx?.actor||!fx?.target)return false;active={id,fx,start:now,last:now,emission:0,impactAt:-1};return true}
function pause(now=performance.now()){if(active&&!pausedAt)pausedAt=now}
function resume(now=performance.now()){if(active&&pausedAt){const elapsed=Math.max(0,now-pausedAt);active.start+=elapsed;active.last+=elapsed;pausedAt=0}}
function emit(x,y,n,kind,cfg){const limit=budgets[cfg.quality];for(let i=0;i<n&&count<limit;i++){const p=pool[count++],angle=i*2.39996+count*.73,speed=(kind===1?90:35)*(.5+cfg.spread);p.x=x;p.y=y;p.vx=Math.cos(angle)*speed;p.vy=Math.sin(angle)*speed-(kind===0?30:0);p.age=0;p.life=.3+.65*cfg.intensity;p.r=1+cfg.size*5;p.kind=kind}}
function phaseAt(ms){return ms<700?'anticipation':ms<900?'release':ms<1600?'sustain':ms<2000?'aftermath':'done'}
function render(ctx,now=performance.now()){
 if(!active||pausedAt)return;
 const a=active,cfg=config(a.id);if(!cfg.enabled){end();return}
 // Cap large tab-throttling deltas; do not modify the combat clock.
 const dt=clamp((now-a.last)/1000,0,.05);a.last=now;if(dt>0)fps=fps?fps*.9+(1/dt)*.1:1/dt;
 const elapsed=now-a.start,fx=a.fx,actor=fx.actor,target=fx.target;
 if(elapsed<0||elapsed>=2000){end();return}
 const phase=phaseAt(elapsed);
 const progress=clamp((elapsed-700)/250,0,1);
 const origin=phase==='anticipation'?actor:phase==='aftermath'?target:{x:actor.x+(target.x-actor.x)*progress,y:actor.y+(target.y-actor.y)*progress};
 a.emission+=dt*(phase==='anticipation'?32:phase==='sustain'?55:15)*cfg.intensity;
 const amount=Math.min(12,Math.floor(a.emission));a.emission-=amount;
 emit(origin.x,origin.y,amount,0,cfg);
 const impactTime=Number(fx.lastImpactAt);
 if(Number.isFinite(impactTime)&&now-impactTime>=0&&now-impactTime<50&&a.impactAt!==impactTime){a.impactAt=impactTime;emit(target.x,target.y,Math.round(18*cfg.shockwave),1,cfg)}
 ctx.save();try{
  // Localized aura avoids a transformed full-screen fill and preserves battlefield UI.
  if(cfg.glow>0){const radius=22+cfg.glow*40;const g=ctx.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,radius);g.addColorStop(0,`rgba(64,226,255,${cfg.glow*.22})`);g.addColorStop(1,'rgba(64,226,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(origin.x,origin.y,radius,0,Math.PI*2);ctx.fill()}
  for(let i=0;i<count;){const p=pool[i];p.age+=dt;if(p.age>=p.life){if(i!==count-1)Object.assign(p,pool[count-1]);count--;continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=22*dt;ctx.globalAlpha=(1-p.age/p.life)*cfg.intensity;ctx.fillStyle=cfg.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1-p.age/p.life*.6),0,Math.PI*2);ctx.fill();i++}
  if(a.impactAt>=0){const age=(now-a.impactAt)/1000;if(age>=0&&age<.4){ctx.globalAlpha=(1-age/.4)*cfg.shockwave;ctx.strokeStyle=cfg.color;ctx.lineWidth=2+cfg.glow*4;ctx.beginPath();ctx.arc(target.x,target.y,8+age*150,0,Math.PI*2);ctx.stroke()}}
 }finally{ctx.restore()}
}
function stats(){return Object.freeze({particles:count,capacity:active?budgets[config(active.id).quality]:budgets.balanced,fps:Math.round(fps),active:!!active,phase:active?phaseAt(performance.now()-active.start):'idle'})}
root.BlazingAscensionVfx=Object.freeze({config,configure,begin,end,pause,resume,render,stats,budgets,defaults,phaseAt});
})(typeof window==='object'?window:globalThis);
