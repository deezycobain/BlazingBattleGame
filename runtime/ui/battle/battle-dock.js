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
// Four authored sockets; charges 5–8 upgrade the blue orb's own rim.
function chakraSlotLevel(value,rank){return value>=5+rank?2:value>=1+rank?1:0}
// One low-frequency clock for the mounted HUD; SVG presentation attributes work
// in WebKit without relying on compositor animation of an SVG image transform.
const bbChakraLiveGroups=new Set();
let bbChakraClock=null;
function bbChakraFrame(now,rank){return (Math.floor(now*12/1000)+rank*6)%24}
function bbChakraTick(){
 bbChakraClock=null;
 const now=performance.now();
 for(const group of bbChakraLiveGroups){
  if(!group.isConnected||!group.closest('#battleScreen')?.classList.contains('active')){bbChakraLiveGroups.delete(group);continue;}
  if(reducedMotion?.matches||document.hidden||group.dataset.tier==='empty')continue;
  const image=group.querySelector('.bb-chakra-live-atlas'),frame=bbChakraFrame(now,Number(group.dataset.rank));
  if(image.dataset.frame!==String(frame)){image.dataset.frame=String(frame);image.setAttribute('transform','translate('+(-128*(frame%6))+' '+(-128*Math.floor(frame/6))+')');}
 }
 if(bbChakraLiveGroups.size)bbChakraClock=setTimeout(bbChakraTick,1000/12);
}
function bbChakraRegister(group){
 if(typeof setTimeout!=='function'||reducedMotion?.matches)return;
 bbChakraLiveGroups.add(group);
 if(bbChakraClock===null)bbChakraTick();
}
function syncChakra(el,unit,sub,spendCost=0){
 const portrait=el.querySelector('.bb-dock-portrait'),art=window.BB_CHAKRA_ART;
 const max=Math.max(0,Math.trunc(unit.maxChakra||0)),value=Math.max(0,Math.min(max,Math.trunc(unit.chakra||0))),slots=Math.min(4,max);
 const svg=(tag,cls,attrs={})=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);n.classList.add(cls);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n};
 let ring=el.querySelector('.bb-chakra-ring'),back=el.querySelector('.bb-chakra-back');
 if(!ring){back=svg('svg','bb-chakra-back',{viewBox:'0 0 62 62','aria-hidden':'true'});portrait.appendChild(back);ring=svg('svg','bb-chakra-ring',{viewBox:'0 0 62 62','aria-hidden':'true'});portrait.appendChild(ring)}
 if(art&&(ring.dataset.style!=='orbs'||ring.querySelectorAll('.bb-chakra-art-slot').length!==slots)){
  ring.dataset.style='orbs';ring.replaceChildren();back.replaceChildren();
  const haloPlacement={x:31-48,y:40,width:96,height:54};
  back.appendChild(svg('image','bb-chakra-shadow',{x:-9,y:56,width:80,height:30,href:art.shadow}));
  back.appendChild(svg('image','bb-chakra-ready-halo',{...haloPlacement,href:art.ultimateHalo}));
  ring.appendChild(svg('image','bb-chakra-icon-frame',{x:-2.1,y:-2.1,width:66.2,height:66.2,href:art.frame}));
  // Painter order matches the supplied reference; data-rank remains left-to-right.
  for(const rank of (slots===4?[0,3,1,2]:Array.from({length:slots},(_,i)=>i))){
   const angle=(slots===4?[-54,-18,18,54][rank]:slots===1?0:(rank/(slots-1)-.5)*108)*Math.PI/180;
   const cx=31+36.5*Math.sin(angle),cy=31+36.5*Math.cos(angle),size=26.5;
   const placement={x:cx-size/2,y:cy-size/2,width:size,height:size};
   const group=svg('g','bb-chakra-art-slot');group.dataset.rank=String(rank);
   group.style.setProperty('--bb-chakra-phase',(-rank*.5)+'s');
   group.appendChild(svg('circle','bb-chakra-state',{cx,cy,r:1}));
   group.appendChild(svg('image','bb-chakra-art-socket',{...placement,href:art.socket}));
   const orb=svg('svg','bb-chakra-art-orb',{...placement,viewBox:'-16 -16 160 160',overflow:'hidden'});
   const viewport=svg('svg','bb-chakra-energy-window',{x:0,y:0,width:128,height:128,viewBox:'0 0 128 128',overflow:'hidden'});
   viewport.appendChild(svg('image','bb-chakra-live-atlas',{width:768,height:512,href:art.blueAtlas}));
   viewport.appendChild(svg('image','bb-chakra-still',{width:128,height:128,href:art.blueStill}));orb.appendChild(viewport);
   group.appendChild(orb);
   for(const [cls,href] of [['ultimate',art.ultimateRim],['next',art.nextRim],['preview',art.costRim]])group.appendChild(svg('image','bb-chakra-art-'+cls,{...placement,href}));
   group.appendChild(svg('path','bb-chakra-gain-spark',{d:`M ${cx} ${cy-2} l 1 2 -1 2 -1 -2 z`,fill:'#c6f7ff'}));
   ring.appendChild(group);
  }
  ring.appendChild(svg('path','bb-chakra-ignite-sweep',{d:'M4.5 53.3 Q31 79 57.5 53.3',fill:'none',stroke:'#ffeb9c','stroke-width':1.5,'stroke-linecap':'round',pathLength:100}));
 }
 const ready=value>=8&&max>=8,previous=el._bbChakra,now=performance.now(),same=previous?.unit===unit;
 const halo=back.querySelector('.bb-chakra-ready-halo');
 if(halo){halo.toggleAttribute('data-visible',ready);if(same&&ready!== (previous.value>=8)){halo.dataset.transition=ready?'ignite':'collapse';halo._bbUntil=now+350;}if(!same||now>halo._bbUntil)delete halo.dataset.transition;ring.toggleAttribute('data-ignition',halo.dataset.transition==='ignite');}
 const future=spendCost>0&&spendCost<=value?value-spendCost:value;
 for(const group of ring.querySelectorAll('.bb-chakra-art-slot')){
  const rank=Number(group.dataset.rank),level=chakraSlotLevel(value,rank),next=chakraSlotLevel(future,rank),old=same?chakraSlotLevel(previous.value,rank):level;
  group.dataset.tier=level===2?'charged':level===1?'blue':'empty';
  bbChakraRegister(group);
  const seg=group.querySelector('circle');seg.classList.toggle('filled',level>0);seg.classList.toggle('charged',level===2);
  group.toggleAttribute('data-spend',next<level);group.toggleAttribute('data-dim',future!==value&&level>0&&next===level);
  group.querySelector('.bb-chakra-art-orb').toggleAttribute('data-visible',level>0);
  group.querySelector('.bb-chakra-live-atlas').toggleAttribute('data-visible',level>0);
  group.querySelector('.bb-chakra-art-ultimate').toggleAttribute('data-visible',level===2);
  group.querySelector('.bb-chakra-art-next').toggleAttribute('data-visible',future===value&&value<max&&value<8&&rank===value%4);
  group.querySelector('.bb-chakra-art-preview').toggleAttribute('data-visible',next<level);
  if(!same||now>group._bbUntil)group.removeAttribute('data-feedback');
  if(old!==level){group.setAttribute('data-feedback',level>old?'gain':'spend');group._bbUntil=now+180;
   if(!reducedMotion?.matches){
    const orb=group.querySelector('.bb-chakra-art-orb');group._bbAnim?.cancel();
    group._bbAnim=orb.animate?.(level>old?[{transform:'scale(1.12)',opacity:.85},{transform:'scale(1)',opacity:1}]:[{transform:'scale(1)',opacity:1},{transform:'scale(.84)',opacity:.35}],{duration:160,easing:'ease-out'});
    if(level===0){orb.setAttribute('data-draining','');group._bbAnim?.finished.then(()=>orb.removeAttribute('data-draining')).catch(()=>{});}
   }
  }
  if(level>0||!same||now>group._bbUntil)group.querySelector('.bb-chakra-art-orb').removeAttribute('data-draining');
 }
 let count=el.querySelector('.bb-chakra-count');if(!count){count=document.createElement('span');count.className='bb-chakra-count';el.appendChild(count)}count.textContent=value+'/'+max;count.toggleAttribute('data-extra-capacity',max>8);
 if(!same){delete el.dataset.chakraChange;el.querySelector('.bb-chakra-float')?.getAnimations?.().forEach(a=>a.cancel());}
 if(same&&previous.value!==value){
  const delta=value-previous.value;el.dataset.chakraChange=delta>0?'gain':'spend';el._bbChakraUntil=now+650;
  if(!reducedMotion?.matches){let f=el.querySelector('.bb-chakra-float');if(!f){f=document.createElement('span');f.className='bb-chakra-float';el.appendChild(f)}f.textContent=(delta>0?'+':'')+delta;f.getAnimations?.().forEach(a=>a.cancel());f.animate?.([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-12px)'}],{duration:650,fill:'forwards'});}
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


