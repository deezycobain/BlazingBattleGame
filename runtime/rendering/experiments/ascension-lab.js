// Ascension QA studio. Controls are presentation-only; preview never calls combat.
(function(root){'use strict';
const vfx=root.BlazingAscensionVfx,cam=root.BlazingCinematicDirector;
if(!vfx||!cam||typeof document==='undefined')return;
const ability='nio:kamehameha',storageKey='bb-ascension-v2:'+ability;
const specs=[
 ['camera','zoom','Zoom','x',1,1.9,.05,'Maximum framing zoom',true],
 ['camera','transition','Transition','x',.5,2,.1,'Camera travel speed',true],
 ['camera','shake','Impact shake','x',0,2,.1,'Directional impact impulse',true],
 ['camera','restore','Recovery','x',.5,2,.1,'Return to tactical framing',true],
 ['particles','intensity','Particle intensity','%',0,1,.01,'Emission density',true],
 ['particles','size','Particle size','%',0,1,.01,'Energy mote radius',true],
 ['particles','spread','Particle spread','%',0,1,.01,'Particle velocity spread',true],
 ['particles','trails','Energy trails','%',0,1,.01,'Trail visibility (deferred)',false],
 ['particles','debris','Ground debris','%',0,1,.01,'Debris intensity (deferred)',false],
 ['lighting','glow','Energy glow','%',0,1,.01,'Impact outline glow',true],
 ['lighting','darken','Battlefield darkening','%',0,1,.01,'Atmospheric dimming',true],
 ['impact','shockwave','Shockwave intensity','%',0,1,.01,'Impact rings and emission',true]
];
const presets={
 'Original / Classic':{enabled:false},
 'Anime Director':{enabled:true,intensity:.65,size:.48,spread:.48,shockwave:.7,darken:.3,zoom:1.6},
 'Dynamic Energy Tracking':{enabled:true,intensity:.8,size:.34,spread:.7,shockwave:.5,zoom:1.7},
 'Manga Impact':{enabled:true,intensity:.45,size:.45,shockwave:1,darken:.5,shake:1.8},
 'Ultimate Showcase':{enabled:true,intensity:1,size:.7,spread:.75,shockwave:1,darken:.5,zoom:1.85},
 'Focused Energy':{enabled:true,intensity:.75,size:.31,spread:.33,trails:.96,glow:.70,debris:.35,shockwave:.50,darken:.40},
 'Dense Energy':{enabled:true,intensity:.60,size:.71,spread:.26,trails:.57,glow:.70,debris:.35,shockwave:.50,darken:.40},
 'Custom':{enabled:true}
};
let activeTab='camera',advanced=false,selected='Original / Classic',raf=0,previewStart=0,previewFx=null;
function combined(){return {...vfx.config(ability),...cam.snapshot()}}
function set(key,value){if(['zoom','transition','shake','restore'].includes(key))cam.update(key,value);else if(key==='enabled'){cam.update('enabled',value);vfx.configure(ability,{enabled:!!value})}else vfx.configure(ability,{[key]:value});refresh()}
function apply(p){for(const [key,value] of Object.entries(p))set(key,value);refresh()}
function resetAll(){cam.reset();vfx.configure(ability,{...vfx.defaults});selected='Original / Classic';refresh()}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({schema:2,ability,settings:combined()}));status('Saved locally')}catch{status('Local saving unavailable')}}
function load(){try{const item=JSON.parse(localStorage.getItem(storageKey)||'null');if(item?.schema===2&&item.ability===ability&&item.settings&&typeof item.settings==='object')apply(item.settings)}catch{}}
function status(text){const el=document.getElementById('ascStatus');if(el)el.textContent=text}
function css(){if(document.getElementById('ascStyle'))return;const s=document.createElement('style');s.id='ascStyle';s.textContent=`#ascStudio{color:#e9f7ff;background:#101923;border:1px solid #4c879b;border-radius:12px;padding:10px;margin:10px 0;font:12px system-ui;max-height:min(62vh,420px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;box-shadow:0 2px 0 #947c44}#ascStudio button,#ascStudio select{background:#23323e;color:#e9f7ff;border:1px solid #4c879b;border-radius:7px;min-height:36px;padding:5px 9px}#ascStudio button:focus-visible,#ascStudio input:focus-visible{outline:2px solid #66e8ff}#ascStudio .ascRow{border-bottom:1px solid #30414b;padding:8px 0}#ascStudio input[type=range]{width:100%;height:28px;accent-color:#52d9ee}#ascStudio .ascBar{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0}#ascStudio .ascBar>*{flex:1 1 auto}#ascStudio .ascRowTop{display:flex;align-items:center;justify-content:space-between;gap:8px}#ascStudio .ascSteps{display:flex;align-items:center;gap:7px}#ascStudio .ascSteps button{min-width:40px}#ascStudio .ascLabel{color:#b9d9e6}#ascStudio .ascMuted{color:#8daab5;font-size:11px}#ascStudio canvas{display:block;width:100%;max-height:120px;background:#091522;border:1px solid #32546a;border-radius:6px}#ascStudio [aria-selected=true]{background:#126277;color:white}#ascStudio summary{cursor:pointer;color:#f3d18b;font-weight:700}#ascStudio .ascMetric{color:#7de6ed}`;document.head.append(s)}
function fmt(key,n){return ['zoom','transition','shake','restore'].includes(key)?Number(n).toFixed(2)+'x':Math.round(Number(n)*100)+'%'}
function refresh(){const rootEl=document.getElementById('ascStudio');if(!rootEl)return;const cfg=combined();rootEl.querySelectorAll('[data-asc-key]').forEach(input=>{const key=input.dataset.ascKey;if(input.type==='checkbox')input.checked=!!cfg[key];else input.value=cfg[key]});rootEl.querySelectorAll('[data-asc-value]').forEach(el=>{const key=el.dataset.ascValue;el.textContent=fmt(key,cfg[key])});rootEl.querySelector('#ascMode').textContent=cfg.enabled?'EXPERIMENT ON':'ORIGINAL';rootEl.querySelector('#ascPreset').value=selected}
function mount(){const pause=document.getElementById('bbBattlePause');if(!pause||pause.querySelector('#ascStudio'))return;const card=pause.querySelector('.bb-pause-card');if(!card)return;css();
 // Replace only Ascension's V1 panel, never unrelated QA privileges.
 pause.querySelector('#bbCinematicLab')?.remove();
 const studio=document.createElement('details');studio.id='ascStudio';studio.innerHTML='<summary>✦ ASCENSION · CINEMATIC & VFX STUDIO</summary><div class="ascBar"><strong>NIO · KAMEHAMEHA</strong><span id="ascMode">ORIGINAL</span><span class="ascMetric" id="ascStats">0 FPS · 0 particles</span></div><canvas id="ascPreview" width="480" height="130" aria-label="Presentation-only energy preview"></canvas><div class="ascBar"><button type="button" id="ascReplay">▶ REPLAY VFX</button><button type="button" id="ascCompare">COMPARE ORIGINAL</button><label><input type="checkbox" id="ascEnable" data-asc-key="enabled"> Effects</label></div><div class="ascBar"><select id="ascPreset" aria-label="Cinematic preset"></select><select id="ascQuality" aria-label="Effect quality"><option value="low">Low</option><option value="balanced">Balanced</option><option value="high">High</option></select><button type="button" id="ascAdvanced">ADVANCED</button></div><div class="ascBar" id="ascTabs"></div><div id="ascControls"></div><div class="ascBar"><button type="button" id="ascResetCategory">Reset category</button><button type="button" id="ascResetAll">Reset all</button><button type="button" id="ascSave">Save</button><button type="button" id="ascExport">Export JSON</button></div><small id="ascStatus" aria-live="polite">Original presentation is the default. Unsupported controls are labeled.</small>';
 card.insertBefore(studio,card.querySelector('.bb-pause-actions'));
 const q=sel=>studio.querySelector(sel);
 for(const name of Object.keys(presets)){const opt=document.createElement('option');opt.value=name;opt.textContent=name;q('#ascPreset').append(opt)}
 q('#ascPreset').addEventListener('change',e=>{selected=e.target.value;if(selected==='Original / Classic')resetAll();else apply(presets[selected]);refresh()});
 q('#ascEnable').addEventListener('change',e=>set('enabled',e.target.checked));
 q('#ascQuality').addEventListener('change',e=>{vfx.configure(ability,{quality:e.target.value});refresh()});
 q('#ascAdvanced').addEventListener('click',()=>{advanced=!advanced;q('#ascAdvanced').textContent=advanced?'BASIC':'ADVANCED';drawControls()});
 q('#ascCompare').addEventListener('click',()=>set('enabled',!combined().enabled));
 q('#ascReplay').addEventListener('click',replay);
 q('#ascResetAll').addEventListener('click',resetAll);
 q('#ascResetCategory').addEventListener('click',()=>{const p={};for(const spec of specs)if(spec[0]===activeTab)p[spec[1]]=spec[0]==='camera'?cam.defaults[spec[1]]:vfx.defaults[spec[1]];apply(p)});
 q('#ascSave').addEventListener('click',save);
 q('#ascExport').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({schema:2,ability,settings:combined()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='ascension-nio-preset.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 function drawControls(){const tabs=q('#ascTabs');tabs.replaceChildren();for(const [id,icon] of [['camera','◎ Camera'],['particles','✧ Particles'],['lighting','☼ Lighting'],['impact','✹ Impact']]){const b=document.createElement('button');b.type='button';b.textContent=icon;b.setAttribute('aria-selected',String(activeTab===id));b.addEventListener('click',()=>{activeTab=id;drawControls()});tabs.append(b)}const controls=q('#ascControls');controls.replaceChildren();for(const [category,key,label,unit,min,max,step,desc,supported] of specs){if(category!==activeTab)continue;if(!supported&&!advanced)continue;const row=document.createElement('div');row.className='ascRow';const top=document.createElement('div');top.className='ascRowTop';const name=document.createElement('strong');name.textContent=label+(supported?'':' · DEFERRED');const value=document.createElement('output');value.dataset.ascValue=key;top.append(name,value);const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.ascKey=key;input.disabled=!supported;input.addEventListener('input',()=>{selected='Custom';set(key,input.value)});const steps=document.createElement('div');steps.className='ascSteps';for(const [text,direction] of [['−',-1],['+',1]]){const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=!supported;b.addEventListener('click',()=>{selected='Custom';set(key,Number(combined()[key])+step*direction)});steps.append(b)}const help=document.createElement('div');help.className='ascMuted';help.textContent=`${desc} · ${fmt(key,min)} to ${fmt(key,max)}`;row.append(top,input,steps,help);controls.append(row)}refresh()}
 load();drawControls();q('#ascQuality').value=vfx.config(ability).quality;refresh();
}
function replay(){const canvas=document.getElementById('ascPreview');if(!canvas)return;cancelAnimationFrame(raf);vfx.end();const ctx=canvas.getContext('2d');if(!ctx)return;const start=performance.now();previewStart=start;const actor={x:85,y:72},target={x:395,y:72};previewFx={actor,target,start,charge:actor,from:actor,to:target,thrust:actor,lastImpactAt:-Infinity,hitCount:0};const enabled=vfx.config(ability).enabled;if(enabled)vfx.begin(ability,previewFx,start);
 const frame=now=>{if(previewStart!==start)return;const t=now-start;ctx.clearRect(0,0,480,130);ctx.fillStyle='#091522';ctx.fillRect(0,0,480,130);ctx.fillStyle='#b6d8e8';ctx.beginPath();ctx.arc(actor.x,actor.y,13,0,Math.PI*2);ctx.arc(target.x,target.y,13,0,Math.PI*2);ctx.fill();if(t>700&&t<1700){ctx.strokeStyle='#2fe4ff';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(actor.x,actor.y);ctx.lineTo(target.x, target.y);ctx.stroke()}if(t>=900&&previewFx.hitCount===0){previewFx.hitCount=1;previewFx.lastImpactAt=now}if(enabled)vfx.render(ctx,now);if(t<2000)raf=requestAnimationFrame(frame);else{vfx.end();raf=0}};raf=requestAnimationFrame(frame);status('Presentation-only preview: no combat callbacks')}
const observer=new MutationObserver(()=>{if(document.getElementById('bbBattlePause')&&!document.getElementById('ascStudio'))mount()});observer.observe(document.documentElement,{childList:true,subtree:true});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
setInterval(()=>{const s=vfx.stats(),el=document.getElementById('ascStats');if(el)el.textContent=`${s.fps} FPS · ${s.particles}/${s.capacity} particles`},750);
root.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);vfx.end();observer.disconnect()});
})(typeof window==='object'?window:globalThis);
