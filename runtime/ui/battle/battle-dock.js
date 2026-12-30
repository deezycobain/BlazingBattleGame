(()=>{
'use strict';
const read=name=>{try{return globalThis.eval(name)}catch{return null}};
const move=(el,parent)=>{if(el&&el.parentElement!==parent)parent.appendChild(el)};
function portrait(unit){
 if(!unit)return '';
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const data=Object.values(window.BLAZING_UNIT_DATA||{}).find(d=>norm(d.display_name)===norm(unit.name)),asset=data?.assets?.art;
 if(asset)return asset.startsWith('assets/')?asset:`assets/characters/${data.id}/${asset}`;
 return window.BLAZING_ASSETS?.cards?.[unit.name]||window.BLAZING_ASSETS?.sprites?.[unit.name]||'';
}
function unitData(unit){
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 return Object.values(window.BLAZING_UNIT_DATA||{}).find(data=>norm(data?.display_name)===norm(unit?.name))||null;
}
function elementInfo(unit){
 const element=String(unit?.element||unitData(unit)?.element||'').trim();
 const marks={Fire:'F',Water:'W',Wind:'N',Earth:'E',Lightning:'L',Light:'I',Dark:'D',Nature:'R',Spirit:'S'};
 return element?{element,mark:marks[element]||element.slice(0,1).toUpperCase()}:null;
}
function phaseFallback(s){const ready=s?.ready?.kind;if(s?.phase==='player'||ready==='pair')return {label:'YOUR TURN',tone:'player'};if(s?.phase==='cpu'||ready==='enemy')return {label:'ENEMY TURN',tone:'enemy'};if(s?.phase==='resolve')return {label:'RESOLVING',tone:'resolve'};return {label:'TURN ORDER',tone:'charge'}}
function control(kind){const id=kind==='normal'?'normal':kind==='jutsu'?'jutsu':'swap';return document.getElementById(id)||read(kind==='normal'?'normalBtn':kind==='jutsu'?'jutsuBtn':'swapBtn')}
function isJutsuArmed(){const btn=control('jutsu');return !!(btn&&(btn.classList.contains('selected')||btn.getAttribute('aria-pressed')==='true'))}
function blockingJutsuStatus(unit){
 const bag=unit?.statusEffects&&typeof unit.statusEffects==='object'?unit.statusEffects:{};
 return Object.values(bag).some(status=>String(status?.id||'').toLowerCase()==='silence'&&Number(status?.turns)>0);
}
function roadJutsuEligibility(s,pair){
 const unit=pair?read('front')?.(pair):null,data=unitData(unit),tier=s?.bbUltimateArmed&&window.BlazingUltimate?.ability(unit)?'ultimate':'jutsu',ability=data?.abilities?.[tier];
 const rawCost=Number(unit?.jutsuCost??ability?.cost),cost=window.BlazingChakra?.cost(unit,tier)??(Number.isFinite(rawCost)?Math.max(0,rawCost):Infinity);
 const chakra=Math.max(0,Number(unit?.chakra)||0),ready=data?.readiness?.jutsu!==false&&!!ability;
 const ownsTurn=!!(s&&pair&&s.phase==='player'&&s.ready?.kind==='pair'&&s.ready.ref===pair);
 const unlocked=!window.BlazingRoadCamera?.isCombatLocked?.()&&!window.BlazingBattlePause?.isPaused?.()&&!s?.bbPaused&&!s?.anim&&!s?.drag;
 return {unit,data,ability,tier,cost,chakra,enabled:ownsTurn&&unlocked&&ready&&!blockingJutsuStatus(unit)&&chakra>=cost};
}
function syncRoadJutsuControl(s,pair=s?.ready?.kind==='pair'?s.ready.ref:null){
 if(!s||!pair)return null;
 const jutsu=control('jutsu'),eligibility=roadJutsuEligibility(s,pair);if(!jutsu)return eligibility;
 jutsu.disabled=!eligibility.enabled;
 jutsu.dataset.bbCanonicalJutsu=eligibility.enabled?'ready':'blocked';
 jutsu.dataset.bbJutsuCost=Number.isFinite(eligibility.cost)?String(eligibility.cost):'';
 return eligibility;
}
function setBackdrop(field){const canvas=document.getElementById('game'),bg=canvas?.style?.backgroundImage||'';if(bg&&bg!=='none')field.style.setProperty('--bb-road-backdrop',bg)}
function sizeField(field){const r=field?.getBoundingClientRect?.();if(!r||!(r.width>0&&r.height>0))return;const width=Math.max(r.width,r.height*(2/3)),height=width*1.5;field.style.setProperty('--bb-field-width',`${width}px`);field.style.setProperty('--bb-field-height',`${height}px`)}
function toggleJutsu(pair){
 const s=read('S');if(!s||s.ready?.ref!==pair||window.BlazingRoadCamera?.isCombatLocked?.())return;
 const normal=control('normal'),jutsu=control('jutsu');if(!normal||!jutsu)return;
 const eligibility=syncRoadJutsuControl(s,pair);
 if(isJutsuArmed()){
  if(!s.bbUltimateArmed&&eligibility?.enabled&&window.BlazingUltimate?.available(eligibility.unit)){
   s.bbUltimateArmed=true;
   s.log='Amaterasu selected — release to ignite the nearest target and spread to nearby enemies.';
   read('updateUI')?.();sync();return;
  }
  normal.click();return;
 }
 if(!jutsu.disabled)jutsu.click();
}
const arenaSwapTimes=new WeakMap();
function drawArenaSwapPulse(ctx,pair,pos,now=performance.now()){
 const started=arenaSwapTimes.get(pair);
 if(started===undefined||!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
 const elapsed=now-started;if(elapsed<0||elapsed>=650||reducedMotion.matches)return;
 const t=elapsed/650,ease=1-(1-t)*(1-t);
 ctx.save();
 try{
  ctx.globalAlpha=(1-t)*.85;ctx.strokeStyle="#f6d69a";ctx.shadowColor="#ffc46a";ctx.shadowBlur=9;ctx.lineWidth=1.8;
  ctx.beginPath();ctx.ellipse(pos.x,pos.y+3,12+ease*20,5+ease*8,0,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=(1-t)*.38;ctx.shadowBlur=3;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(pos.x,pos.y+3,8+ease*15,3+ease*6,0,0,Math.PI*2);ctx.stroke();
 }finally{ctx.restore()}
}
function swapPair(pair){
 const s=read('S'),swap=control('swap');
 if(!s||!swap||s.ready?.ref!==pair||window.BlazingRoadCamera?.isCombatLocked?.()||swap.disabled)return;
 const previous=read('front')?.(pair);
 swap.click();
 if(previous===read('front')?.(pair)||!landscape?.matches)return;
 const seat=[...document.querySelectorAll('#bbBattleDock .bb-dock-unit')].find(el=>el._bbPair===pair);
 if(seat){
  seat.dataset.bbSwapConfirmed='true';
  clearTimeout(seat._bbSwapTimeout);
  seat._bbSwapTimeout=setTimeout(()=>{delete seat.dataset.bbSwapConfirmed},650);
 }
 // Record only a confirmed swap. The arena renderer draws the effect at
 // the current actorPos, inside the same camera transform as the body.
 if(!document.documentElement.hasAttribute('data-bb-ironveil')||reducedMotion.matches)return;
 arenaSwapTimes.set(pair,performance.now());
}
function reserve(pair,frontUnit){if(!pair)return null;const candidates=[];if(Array.isArray(pair.units))candidates.push(...pair.units);if(Array.isArray(pair.members))candidates.push(...pair.members);for(const key of ['back','reserve','sub','rear','unit2','b'])if(pair[key])candidates.push(pair[key]);return candidates.find(u=>u&&u!==frontUnit&&u.name&&u.name!=='—')||null}
function chakraGradient(value,maxValue){
 const max=Math.max(1,Math.round(Number(maxValue)||1)),filled=Math.max(0,Math.min(max,Math.round(Number(value)||0))),step=360/max,gap=Math.min(4,step*.14),parts=[];
 for(let i=0;i<max;i++){const start=i*step,end=(i+1)*step,fillEnd=Math.max(start,end-gap),color=i<filled?'#43c7ea':'#263640';parts.push(`${color} ${start}deg ${fillEnd}deg`,`#111920 ${fillEnd}deg ${end}deg`)}
 return `conic-gradient(from -90deg,${parts.join(',')})`;
}
// Official four-slot art uses the same full transparent square for every layer.
function chakraSlotLevel(value,rank){return value>=5+rank?2:value>=1+rank?1:0}
function syncChakra(el,unit,sub,spendCost=0){
 let ring=el.querySelector('.bb-chakra-ring');
 if(!ring){ring=document.createElementNS('http://www.w3.org/2000/svg','svg');ring.setAttribute('viewBox','0 0 62 62');ring.classList.add('bb-chakra-ring');ring.setAttribute('aria-hidden','true');el.querySelector('.bb-dock-portrait').appendChild(ring)}
 const max=Math.max(0,Math.trunc(unit.maxChakra||0)),value=Math.max(0,Math.min(max,Math.trunc(unit.chakra||0)));
 const art=window.BB_CHAKRA_ART;
 const orbs=!!art&&document.documentElement.hasAttribute('data-bb-floating-tactical')&&landscape?.matches;
 const orbSlots=orbs?Math.min(4,max):max;
 if(ring.querySelectorAll('circle').length!==orbSlots||ring.dataset.style!==(orbs?'orbs':'segments')){
  ring.dataset.style=orbs?'orbs':'segments';ring.replaceChildren();
  if(orbs&&art.ultimateHalo){
   const halo=document.createElementNS(ring.namespaceURI,'image');
   halo.classList.add('bb-chakra-ready-halo');
   for(const [key,val] of Object.entries({x:-13,y:38,width:88,height:39,href:art.ultimateHalo}))halo.setAttribute(key,val);
   ring.appendChild(halo);
  }
  // Stable per-seat rhythms: no per-frame randomization or animation restarts.
  const seatIndex=Math.max(0,Array.prototype.indexOf.call(el.parentElement?.children||[],el))%3;
  const rhythms=[
   [1.46,1.73,1.58,1.89],[1.68,1.51,1.94,1.62],[1.82,1.56,1.71,1.49]
  ][seatIndex];
  // The internal art stays independent; breathing travels left to right.
  const breath=2.2;
  for(let i=0;i<orbSlots;i++){
   const seg=document.createElementNS(ring.namespaceURI,'circle');
   // Tighter lower portrait arc; smaller capacity arcs remain centered.
   const angle=(orbSlots===1?0:(i/(orbSlots-1)-.5)*116)*Math.PI/180;
   const geometry=orbs?{cx:31+30.5*Math.sin(angle),cy:31+30.5*Math.cos(angle),r:6.3}:
    {cx:31,cy:31,r:27,fill:'none','stroke-width':3,'stroke-dasharray':`${Math.max(0,169.65/max-2)} 169.65`,'stroke-dashoffset':-i*169.65/max,transform:'rotate(-90 31 31)'};
   for(const [key,val] of Object.entries(geometry))seg.setAttribute(key,val);
   if(!orbs){ring.appendChild(seg);continue}
   const group=document.createElementNS(ring.namespaceURI,'g');
   group.classList.add('bb-chakra-art-slot');
   const phase=(i+seatIndex*1.37)*.37;
   group.style.setProperty('--bb-chakra-phase',(-phase).toFixed(3)+'s');
   group.style.setProperty('--bb-chakra-loop',rhythms[i]+'s');
   group.style.setProperty('--bb-chakra-breath',breath+'s');
   group.style.setProperty('--bb-chakra-breath-phase',(i*.19+seatIndex*.08).toFixed(3)+'s');
   group.style.setProperty('--bb-ultimate-spin-direction',(i+seatIndex)%2?'reverse':'normal');
   const turn=(i+seatIndex)%2===0?1:-1;
   group.style.setProperty('--bb-chakra-turn',(turn*(12+i*3))+'deg');
   group.style.setProperty('--bb-chakra-counterturn',(-turn*(8+i*2))+'deg');
   group.style.setProperty('--bb-orb-origin',geometry.cx+'px '+geometry.cy+'px');
   group.appendChild(seg); // geometry/state anchor; official images cover it
   const bezel=document.createElementNS(ring.namespaceURI,'path');
   bezel.classList.add('bb-chakra-bezel');
   const x=geometry.cx,y=geometry.cy,r=9.8;
   bezel.setAttribute('d','M '+(x-r)+' '+y+' a '+r+' '+r+' 0 1 0 '+(2*r)+' 0 a '+r+' '+r+' 0 1 0 '+(-2*r)+' 0');
   group.appendChild(bezel);
   const size=25.5;
   const placement={x:geometry.cx-size/2,y:geometry.cy-size/2,width:size,height:size};
   for(const layer of ['socket','orb','preview','flash']){
    const image=document.createElementNS(ring.namespaceURI,layer==='orb'?'svg':'image');
    image.classList.add('bb-chakra-art-'+layer);
    const layerPlacement=layer==='orb'?{x:geometry.cx-9.75,y:geometry.cy-9.75,width:19.5,height:19.5}:placement;
    for(const [k,v] of Object.entries(layerPlacement))image.setAttribute(k,v);
    if(layer==='orb'){
     // One clipped cell of the 6×4 atlas; the socket and cell share exact geometry.
     image.setAttribute('viewBox','0 0 128 128');image.setAttribute('overflow','hidden');
     const atlas=document.createElementNS(ring.namespaceURI,'image');
     atlas.classList.add('bb-chakra-live-atlas');
     atlas.setAttribute('width','768');atlas.setAttribute('height','512');
     image.appendChild(atlas);
    }
    if(layer==='orb'){
     const motion=document.createElementNS(ring.namespaceURI,'g');
     motion.classList.add('bb-chakra-live-motion');
     const spin=document.createElementNS(ring.namespaceURI,'g');
     spin.classList.add('bb-chakra-ultimate-spin');spin.appendChild(image);motion.appendChild(spin);group.appendChild(motion);
    }else group.appendChild(image);
   }
   const rim=document.createElementNS(ring.namespaceURI,'path');rim.classList.add('bb-chakra-bezel-rim');rim.setAttribute('d',bezel.getAttribute('d'));group.appendChild(rim);
   ring.appendChild(group);
  }
 }
 const halo=ring.querySelector('.bb-chakra-ready-halo');
 if(halo)halo.toggleAttribute('data-visible',value>=8&&max>=8);
 const previous=el._bbChakra,now=performance.now();
 const future=spendCost>0&&spendCost<=value?value-spendCost:value;
 // Both blue (1–4) and crimson (5–8) fill in visual left-to-right order.
 [...ring.querySelectorAll('circle')].forEach((seg,i)=>{
  if(!orbs){seg.classList.toggle('filled',i<value);seg.classList.toggle('crimson',false);return}
  const rank=i,level=chakraSlotLevel(value,rank),next=chakraSlotLevel(future,rank);
  const group=seg.parentNode,preview=next<level,ready=value>=8&&max>=8;
  seg.classList.toggle('filled',level>0);seg.classList.toggle('crimson',level===2);
  const tier=level===2?'crimson':level===1?'blue':'empty';
  if(group.dataset.tier!==tier)group.dataset.tier=tier;
  group.toggleAttribute('data-spend',preview);
  group.toggleAttribute('data-ultimate-ready',ready);
  const setLayer=(layer,name)=>{
   const image=group.querySelector('.bb-chakra-art-'+layer),href=name?art[name]:'';
   if(href){if(image.getAttribute('href')!==href)image.setAttribute('href',href);}
   else if(image.getAttribute('href')!==null)image.removeAttribute('href');
   image.toggleAttribute('data-visible',!!href);
   return image;
  };
  // Feedback belongs to the actual slot transition, never to Jutsu selection.
  const oldLevel=previous?.unit===unit?chakraSlotLevel(previous.value,rank):level;
  if(previous?.unit!==unit||group._bbFeedback?.until<=now){
   group._bbFlash?.cancel();group._bbFeedback=null;group.removeAttribute('data-feedback');
  }
  const changed=oldLevel!==level;
  if(changed){
   group._bbFlash?.cancel();
   const kind=level>oldLevel?'gain':'spend';
   group._bbFeedback={kind,until:now+(kind==='gain'?1050:1200)};
   group.setAttribute('data-feedback',kind);
  }
  const feedback=group._bbFeedback;
  setLayer('socket',ready?'readySocket':'socket');
  const orb=group.querySelector('.bb-chakra-art-orb'),atlas=orb.querySelector('.bb-chakra-live-atlas');
  const atlasHref=level===2?art.ultimateLive:level===1?art.regularLive:null;
  if(atlasHref){if(atlas.getAttribute('href')!==atlasHref)atlas.setAttribute('href',atlasHref);}
  else if(atlas.getAttribute('href')!==null)atlas.removeAttribute('href');
  orb.toggleAttribute('data-visible',!!atlasHref);
  atlas.toggleAttribute('data-visible',!!atlasHref);
  // Preview dims the live art but never stops the frame sequence or spends chakra.
  setLayer('preview',preview?'spendOutline':null);
  const flash=setLayer('flash',feedback?.kind==='gain'?'flash':feedback?.kind==='spend'?'spendOutline':null);
  // The independent flash layer never overrides the live atlas animation.
  // Reduced motion gets a static, timed highlight instead.
  if(changed&&!reducedMotion?.matches&&typeof flash.animate==='function'){
   const gain=feedback.kind==='gain';
   group._bbFlash=flash.animate(gain?[
    {opacity:1,transform:'scale(.85)'},{opacity:.92,transform:'scale(1.24)',offset:.18},
    {opacity:.58,transform:'scale(1.1)',offset:.56},{opacity:0,transform:'scale(1.38)'}
   ]:[
    {opacity:1,transform:'scale(1)'},{opacity:.9,transform:'scale(1.16)',offset:.22},
    {opacity:.6,transform:'scale(1.12)',offset:.64},{opacity:0,transform:'scale(1.42)'}
   ],{duration:feedback.until-now,easing:'ease-out',fill:'forwards'});
  }
 });
 let count=el.querySelector('.bb-chakra-count');if(!count){count=document.createElement('span');count.className='bb-chakra-count';el.appendChild(count)}count.textContent=value+'/'+max;count.toggleAttribute('data-extra-capacity',orbs&&max>8);
 if(landscape?.matches&&previous&&previous.unit!==unit){
  el._bbChakraPulse?.cancel();
  el.querySelector('.bb-chakra-float')?.getAnimations().forEach(animation=>animation.cancel());
  delete el.dataset.chakraChange;
 }
 if(previous?.unit===unit&&previous.value!==value){
  const delta=value-previous.value;
  el.dataset.chakraChange=delta>0?'gain':'spend';
  el._bbChakraUntil=now+(orbs?1250:850);
  const worn=landscape?.matches;
  if(!worn||!reducedMotion.matches){
   if(worn&&!orbs&&delta>0){
    el._bbChakraPulse?.cancel();
    el._bbChakraPulse=ring.animate([
     {opacity:1,transform:'scale(1)'},
     {opacity:.7,transform:'scale(1.09)'},
     {opacity:1,transform:'scale(1)'}
    ],{duration:205,easing:'ease-out'});
   }
   let float=el.querySelector('.bb-chakra-float');
   if(!float){
    float=document.createElement('span');
    float.className='bb-chakra-float';
    el.appendChild(float);
   }
   float.textContent=(delta>0?'+':'')+delta;
   float.getAnimations().forEach(animation=>animation.cancel());
   float.animate(orbs?[{opacity:1,transform:'translateY(0)'},{opacity:1,transform:'translateY(-5px)',offset:.55},{opacity:0,transform:'translateY(-14px)'}]:[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-16px)'}],{duration:orbs?1150:worn?420:850,fill:'forwards'});
  }
 }
 if(now>el._bbChakraUntil)delete el.dataset.chakraChange;
 el._bbChakra={unit,value};el.classList.toggle('jutsu-ready',!!window.BlazingChakra?.available(unit));
 const reserveEl=el.querySelector('.bb-reserve-portrait');let reserveCount=reserveEl.querySelector('.bb-reserve-chakra');if(!reserveCount){reserveCount=document.createElement('span');reserveCount.className='bb-reserve-chakra';reserveEl.appendChild(reserveCount)}reserveCount.textContent=sub?`${sub.chakra}/${sub.maxChakra}`:'';reserveEl.style.backgroundImage=sub?chakraGradient(sub.chakra,sub.maxChakra):'';reserveEl.setAttribute('aria-label',sub?`Swap to ${sub.name}, chakra ${sub.chakra} of ${sub.maxChakra}`:'No reserve unit');
}
function statusLabel(effect){
 const labels={stun:'STUN',bind:'BIND',poison:'POISON',immobilize:'LOCK',immobilized:'LOCK',silence:'SEAL'};
 return labels[String(effect||'').toLowerCase()]||String(effect||'STATUS').slice(0,6).toUpperCase();
}
function statusMarkup(unit){
 const bag=unit?.statusEffects&&typeof unit.statusEffects==='object'?unit.statusEffects:{};
 return Object.values(bag).filter(status=>Number(status?.turns)>0).slice(0,2).map(status=>{
  const effect=String(status.id||'status').toLowerCase(),turns=Math.max(1,Math.round(Number(status.turns)||1)),label=statusLabel(effect);
  return `<span class="bb-status-badge ${effect}" aria-label="${label}, ${turns} turn${turns===1?'':'s'} remaining"><b>${label}</b><em>${turns}</em></span>`;
 }).join('');
}
function syncTurnStrip(dock,s){
 const strip=dock.querySelector('.bb-dock-turns'),label=strip?.querySelector('.bb-turn-label'),queue=strip?.querySelector('.bb-turn-queue');if(!strip||!label||!queue)return;
 const roadSnap=s?.bbRunMode==='road'?window.BlazingRoadTurns?.snapshot?.({limit:5}):null;
 const snap=roadSnap?.active?roadSnap:(window.BlazingCombatLoop?.snapshot?.(s,{limit:5})||null),phase=snap?.phase||phaseFallback(s),roundMode=snap?.mode==='round';
 label.textContent=phase.label;label.dataset.tone=phase.tone||phase.key||'charge';strip.dataset.mode=roundMode?'round':'meter';
 const items=snap?.queue||[];
 const markup=items.map((item,index)=>{const cls=['bb-turn-chip',item.kind,item.current?'current':'',index===1?'next':''].filter(Boolean).join(' '),pct=Math.max(0,Math.min(100,Number(item.gauge)||0)),tag=item.current?'NOW':index===1?'NEXT':`${index+1}`;return `<span class="${cls}" data-bb-turn-id="${item.id}" aria-label="${item.current?'Current turn':'Turn order'}: ${item.kind==='enemy'?'Enemy, ':''}${item.name}${roundMode?`, speed ${Math.round(item.speed||0)}`:` gauge ${Math.round(pct)} percent`}"><b>${tag}</b><em>${item.name}</em>${roundMode?'':`<i style="--bb-turn-gauge:${pct}%"></i>`}</span>`}).join('');
 if(queue._bbMarkup!==markup){queue.innerHTML=markup;queue._bbMarkup=markup}
 strip.dataset.phase=phase.key||phase.tone||'charge';strip.hidden=!items.length&&snap?.outcome==='ongoing';
}
const widescreen = document.documentElement.hasAttribute('data-bb-widescreen');
const landscape = widescreen ? matchMedia('(orientation: landscape)') : null;
const reducedMotion = widescreen ? matchMedia('(prefers-reduced-motion: reduce)') : null;
function syncWornJutsu(dock,s,eligibility){
 let button=dock.querySelector('.bb-worn-jutsu');
 if(!button){
  button=document.createElement('button');
  button.type='button';
  button.className='bb-worn-jutsu';
  button.textContent='Jutsu';
  button.addEventListener('click',()=>{
   const ready=read('S')?.ready;
   if(ready?.kind==='pair')toggleJutsu(ready.ref);
  });
  dock.appendChild(button);
 }
 button.disabled=!eligibility?.enabled;
 button.setAttribute('aria-pressed',String(s.ready?.kind==='pair'&&isJutsuArmed()));
}
function sync(){
 const root=document.getElementById('battleScreen'),wrap=root?.querySelector('.wrap');if(!wrap)return;let dock=document.getElementById('bbBattleDock');
 if(!dock){const field=document.createElement('div');field.id='bbBattleField';wrap.appendChild(field);move(document.getElementById('game'),field);dock=document.createElement('section');dock.id='bbBattleDock';dock.setAttribute('aria-label','Battle controls');dock.innerHTML='<div class="bb-team-health" role="progressbar" aria-label="Team health"><div id="bbTeamHealthFill"></div><span id="bbTeamHealthText"></span></div><div class="bb-dock-turns" aria-label="Turn order"><strong class="bb-turn-label">TURN ORDER</strong><div class="bb-turn-queue"></div></div><div class="bb-dock-timeline"></div><div class="bb-dock-team" aria-label="Team chakra"></div><div class="bb-dock-actions" aria-hidden="true"></div>';wrap.appendChild(dock);move(document.getElementById('meter'),dock.querySelector('.bb-dock-timeline'));move(document.getElementById('phase'),dock)}
 for(const id of ['normal','jutsu','swap'])move(document.getElementById(id),dock.querySelector('.bb-dock-actions'));move(document.getElementById('bbBattlePauseButton'),dock.querySelector('.bb-dock-timeline'));
 const s=read('S');if(!s||!root.classList.contains('active'))return;const field=document.getElementById('bbBattleField');setBackdrop(field);sizeField(field);syncTurnStrip(dock,s);const eligibility=syncRoadJutsuControl(s);
 if(widescreen)syncWornJutsu(dock,s,eligibility);
 const health=dock.querySelector('.bb-team-health');health.hidden=s.bbRunMode!=='road';const shared=window.BlazingRoadSharedHp?.snapshot?.();const units=(s.pairs||[]).map(pair=>read('front')?.(pair)).filter(unit=>unit&&unit.name&&unit.name!=='—'&&unit.maxHp>0);const fallbackHp=units.reduce((sum,u)=>sum+Math.max(0,u.hp),0),fallbackMax=units.reduce((sum,u)=>sum+u.maxHp,0);const hp=s.bbRunMode==='road'&&shared?.active?shared.hp:fallbackHp,max=s.bbRunMode==='road'&&shared?.active?shared.maxHp:fallbackMax;
 health.setAttribute('aria-valuenow',hp);health.setAttribute('aria-valuemax',max);health.setAttribute('aria-valuemin','0');const fill=document.getElementById('bbTeamHealthFill'),fillPercent=max?hp/max*100:0;
 fill.style.width=`${fillPercent}%`;
 if(widescreen)fill.style.setProperty('--bb-hp-missing',`${100-fillPercent}%`);
 document.getElementById('bbTeamHealthText').textContent=`TEAM HP  ${Math.ceil(hp)} / ${Math.ceil(max)}`;
 const team=dock.querySelector('.bb-dock-team'),armed=isJutsuArmed();(s.pairs||[]).forEach((pair,i)=>{const unit=read('front')?.(pair);if(!unit)return;let el=team.children[i];if(!el){el=document.createElement('button');el.type='button';el.className='bb-dock-unit';el.innerHTML='<span class="bb-dock-portrait"><img class="bb-active-art" alt=""><span class="bb-reserve-portrait"><img alt=""></span><span class="bb-dock-element" hidden></span></span><span class="bb-dock-statuses" aria-live="polite"></span><small></small><em></em>';el.addEventListener('click',event=>{if(event.target.closest('.bb-reserve-portrait'))swapPair(el._bbPair);else toggleJutsu(el._bbPair)});if(widescreen)el.addEventListener('keydown',event=>{
   if(landscape.matches&&event.key==='ArrowRight'&&!el.querySelector('.bb-reserve-portrait').hidden){
    event.preventDefault();
    swapPair(el._bbPair);
   }
  });// Arena reserve gets its own grid cell, rather than an overlay on the active portrait.
    if(document.documentElement.hasAttribute('data-bb-ironveil')){
      const reserve=el.querySelector('.bb-reserve-portrait');
      const mark=document.createElement('span');mark.className='bb-reserve-switch-mark';mark.textContent='⇄';mark.setAttribute('aria-hidden','true');reserve.appendChild(mark);el.appendChild(reserve);
    }
    team.appendChild(el)}el._bbPair=pair;
  const img=el.querySelector('.bb-active-art'),src=portrait(unit);if(src&&img.getAttribute('src')!==src)img.src=src;const sub=reserve(pair,unit),subWrap=el.querySelector('.bb-reserve-portrait'),subImg=subWrap.querySelector('img'),subSrc=portrait(sub);subWrap.hidden=!sub;if(subSrc&&subImg.getAttribute('src')!==subSrc)subImg.src=subSrc;subWrap.setAttribute('aria-label',sub?`Swap to ${sub.name}`:'No reserve unit');
  if(landscape?.matches&&!reducedMotion.matches&&el._bbChakra?.unit&&el._bbChakra.unit!==unit){
   for(const art of [img,subImg])art.animate([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});
  }
  if(widescreen){
   el.toggleAttribute('data-has-chakra',unit.chakra>0);
   if(sub&&landscape.matches)el.setAttribute('aria-keyshortcuts','ArrowRight');else el.removeAttribute('aria-keyshortcuts');
   el.toggleAttribute('data-bb-can-swap',!!sub&&sub.hp>0&&s.phase==='player'&&s.ready?.ref===pair&&!s.drag&&!s.anim?.settle&&!control('swap')?.disabled);
  }
  const active=s.ready?.ref===pair,roadAlive=s.bbRunMode==='road'?(shared?.alive??hp>0):unit.hp>0,portraitRing=el.querySelector('.bb-dock-portrait'),statuses=statusMarkup(unit),statusRoot=el.querySelector('.bb-dock-statuses'),element=elementInfo(unit),elementRoot=el.querySelector('.bb-dock-element');el.querySelector('small').textContent=unit.name;el.querySelector('em').textContent='';statusRoot.innerHTML=statuses;statusRoot.hidden=!statuses;elementRoot.hidden=!element;if(element){elementRoot.textContent=element.mark;elementRoot.className='bb-dock-element '+element.element.toLowerCase();elementRoot.setAttribute('aria-label',element.element+' element');}portraitRing.style.backgroundImage='none';syncChakra(el,unit,sub,active&&armed&&roadAlive?eligibility?.cost:0);el.classList.toggle('active',active&&roadAlive);el.classList.toggle('armed',active&&armed&&roadAlive);el.toggleAttribute('data-bb-ultimate-selected',active&&armed&&roadAlive&&eligibility?.tier==='ultimate');if(active&&armed&&roadAlive&&window.BlazingUltimate?.ability(unit))el.dataset.bbCastLabel=(eligibility?.tier==='ultimate'?'AMATERASU · ':'FIREBALL · ')+eligibility.cost;else delete el.dataset.bbCastLabel;el.classList.toggle('ko',!roadAlive);el.disabled=!active||!roadAlive||window.BlazingRoadCamera?.isCombatLocked?.();el.setAttribute('aria-pressed',active&&armed?'true':'false');el.setAttribute('aria-label',!roadAlive?`${unit.name}, team defeated`:`${unit.name}, chakra ${unit.chakra} of ${unit.maxChakra}${statuses?`, ${statusRoot.textContent.trim()}`:''}${active?((window.BlazingUltimate?.available(unit)?', tap portrait to cycle Basic, Fireball, Amaterasu':', tap main portrait to toggle jutsu')+(sub&&sub.hp>0?', tap reserve portrait to switch':'')):''}`)});while(team.children.length>(s.pairs||[]).length)team.lastChild.remove();
}
window.BlazingBattleDock=Object.freeze({sync,syncTurnStrip,roadJutsuEligibility,syncRoadJutsuControl,drawArenaSwapPulse});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();window.addEventListener('resize',sync,{passive:true});window.visualViewport?.addEventListener('resize',sync,{passive:true});setInterval(sync,80);
})();

