// Project Ascension V1: opt-in presentation-only camera for Nio's existing beam.
(function(root){
'use strict';
const beam=root.BlazingNioBeam;
if(!beam||typeof beam.camera!=='function')return;
const original=beam.camera;
const defaults=Object.freeze({enabled:false,zoom:1.55,transition:1,shake:1,darken:.28,restore:1});
let settings={...defaults};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const ranges={zoom:[1,1.9],transition:[.5,2],shake:[0,2],darken:[0,.55],restore:[.5,2]};
function snapshot(){return Object.freeze({...settings})}
function update(key,value){if(key==='enabled')settings.enabled=!!value;else if(ranges[key]){const n=Number(value);if(Number.isFinite(n))settings[key]=clamp(n,...ranges[key])}return snapshot()}
function reset(){settings={...defaults};return snapshot()}
function camera(fx,now,view,reduced=false){
 if(!fx)return null;
 const baseline=original(fx,now,view,reduced);
 if(!settings.enabled||reduced||!view||!fx.actor||!fx.target)return baseline;
 const timing=beam.timing,t=now-fx.start;
 if(!Number.isFinite(t)||t<0||t>=timing.total)return null;
 const W=Number(view.width),H=Number(view.height),L=Number(view.left),a=fx.actor,b=fx.target;
 if(![W,H,L,a.x,a.y,b.x,b.y].every(Number.isFinite)||W<=0||H<=0)return baseline;
 const charge=smooth(t/(440/settings.transition));
 const handoff=smooth((t-timing.charge+85)/(260/settings.transition));
 const recoveryStart=timing.charge+timing.travel+timing.hold;
 const out=1-Math.pow(smooth((t-recoveryStart)/timing.fade),1/settings.restore);
 const blend=charge*out;
 const focusX=mix(a.x,b.x,handoff),focusY=mix(a.y-54,b.y-46,handoff);
 const maxZoom=clamp(Math.min(settings.zoom,W/(Math.abs(a.x-b.x)+156),H/(Math.abs(a.y-b.y)+162)),1,1.9);
 const zoom=1+(maxZoom-1)*blend,halfW=W/(2*zoom),halfH=H/(2*zoom);
 const age='hitCount' in fx?(Number.isFinite(fx.lastImpactAt)?now-fx.lastImpactAt:Infinity):beam.sample(t).hitAge;
 const impulse=age>=0&&age<125?Math.sin(age*.11)*settings.shake*3.4*(1-age/125)*blend:0;
 const cx=mix(L+W/2,focusX,blend)+impulse,cy=mix(H/2,focusY,blend)+impulse*.38;
 return {zoom,x:clamp(cx,L+halfW,L+W-halfW),y:clamp(cy,halfH,H-halfH),darken:settings.darken*blend};
}
root.BlazingNioBeam=Object.freeze({...beam,camera});
root.BlazingCinematicDirector=Object.freeze({snapshot,update,reset,defaults});
function mount(){
 const pause=document.getElementById('bbBattlePause');if(!pause||pause.querySelector('#bbCinematicLab'))return;
 const card=pause.querySelector('.bb-pause-card');if(!card)return;
 const panel=document.createElement('details');panel.id='bbCinematicLab';
 panel.style.cssText='margin:12px 0;padding:10px;border:1px solid #6ca4bc;border-radius:9px;color:#eaf7ff;max-height:35vh;overflow:auto';
 const title=document.createElement('summary');title.textContent='CINEMATIC DESIGN LAB (NIO)';title.style.cursor='pointer';panel.append(title);
 const add=(key,label,min,max,step)=>{
  const row=document.createElement('label');row.style.cssText='display:flex;align-items:center;gap:8px;justify-content:space-between;margin:8px 0;font:12px system-ui';
  const text=document.createElement('span');text.textContent=label;const input=document.createElement('input');input.type=key==='enabled'?'checkbox':'range';input.setAttribute('aria-label',label);
  if(key!=='enabled'){input.min=min;input.max=max;input.step=step;input.style.width='46%';input.value=settings[key]}else input.checked=settings.enabled;
  input.dataset.cinematicSetting=key;input.addEventListener('input',()=>update(key,key==='enabled'?input.checked:input.value));row.append(text,input);panel.append(row);
 };
 add('enabled','Experimental cinematics',0,1,1);add('zoom','Zoom',1,1.9,.05);add('transition','Transition speed',.5,2,.1);add('shake','Impact shake',0,2,.1);add('darken','Darkening',0,.55,.025);add('restore','Restoration speed',.5,2,.1);
 const restore=document.createElement('button');restore.type='button';restore.textContent='RESTORE DEFAULTS';restore.addEventListener('click',()=>{reset();panel.querySelectorAll('[data-cinematic-setting]').forEach(input=>{const key=input.dataset.cinematicSetting;if(key==='enabled')input.checked=false;else input.value=settings[key]})});panel.append(restore);
 card.insertBefore(panel,card.querySelector('.bb-pause-actions'));
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 const observer=new MutationObserver(()=>{mount()});
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
})(typeof window==='object'?window:globalThis);
