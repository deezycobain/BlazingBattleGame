(()=>{
'use strict';
const read=name=>{try{return globalThis.eval(name)}catch{return null}};
const landscape = document.documentElement.hasAttribute('data-bb-landscape');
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
 const unit=pair?read('front')?.(pair):null,data=unitData(unit),ability=data?.abilities?.jutsu;
 const rawCost=Number(unit?.jutsuCost??ability?.cost),cost=window.BlazingChakra?.cost(unit)??(Number.isFinite(rawCost)?Math.max(0,rawCost):Infinity);
 const chakra=Math.max(0,Number(unit?.chakra)||0),ready=data?.readiness?.jutsu!==false&&!!ability;
 const ownsTurn=!!(s&&pair&&s.phase==='player'&&s.ready?.kind==='pair'&&s.ready.ref===pair);
 const unlocked=!window.BlazingRoadCamera?.isCombatLocked?.()&&!window.BlazingBattlePause?.isPaused?.()&&!s?.bbPaused&&!s?.anim&&!s?.drag;
 return {unit,data,ability,cost,chakra,enabled:ownsTurn&&unlocked&&ready&&!blockingJutsuStatus(unit)&&chakra>=cost};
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
function toggleJutsu(pair){const s=read('S');if(!s||s.ready?.ref!==pair||window.BlazingRoadCamera?.isCombatLocked?.())return;const normal=control('normal'),jutsu=control('jutsu');if(!normal||!jutsu)return;syncRoadJutsuControl(s,pair);if(isJutsuArmed()){normal.click();return}if(!jutsu.disabled)jutsu.click()}
function swapPair(pair){const s=read('S'),swap=control('swap');if(!s||!swap||s.ready?.ref!==pair||window.BlazingRoadCamera?.isCombatLocked?.()||swap.disabled)return;swap.click()}
function reserve(pair,frontUnit){if(!pair)return null;const candidates=[];if(Array.isArray(pair.units))candidates.push(...pair.units);if(Array.isArray(pair.members))candidates.push(...pair.members);for(const key of ['back','reserve','sub','rear','unit2','b'])if(pair[key])candidates.push(pair[key]);return candidates.find(u=>u&&u!==frontUnit&&u.name&&u.name!=='—')||null}
function chakraGradient(value,maxValue){
 const max=Math.max(1,Math.round(Number(maxValue)||1)),filled=Math.max(0,Math.min(max,Math.round(Number(value)||0))),step=360/max,gap=Math.min(4,step*.14),parts=[];
 for(let i=0;i<max;i++){const start=i*step,end=(i+1)*step,fillEnd=Math.max(start,end-gap),color=i<filled?'#43c7ea':'#263640';parts.push(`${color} ${start}deg ${fillEnd}deg`,`#111920 ${fillEnd}deg ${end}deg`)}
 return `conic-gradient(from -90deg,${parts.join(',')})`;
}
function syncChakra(el,unit,sub,reserveEl){
 let ring=el.querySelector('.bb-chakra-ring');
 if(!ring){ring=document.createElementNS('http://www.w3.org/2000/svg','svg');ring.setAttribute('viewBox','0 0 62 62');ring.classList.add('bb-chakra-ring');ring.setAttribute('aria-hidden','true');el.querySelector('.bb-dock-portrait').appendChild(ring)}
 const max=Math.max(0,Math.trunc(unit.maxChakra||0)),value=Math.max(0,Math.min(max,Math.trunc(unit.chakra||0)));
 if(ring.children.length!==max){ring.replaceChildren();for(let i=0;i<max;i++){const seg=document.createElementNS(ring.namespaceURI,'circle');for(const [key,val] of Object.entries({cx:31,cy:31,r:27,fill:'none','stroke-width':3,'stroke-dasharray':`${Math.max(0,169.65/max-2)} 169.65`,'stroke-dashoffset':-i*169.65/max,transform:'rotate(-90 31 31)'}))seg.setAttribute(key,val);ring.appendChild(seg)}}
 [...ring.children].forEach((seg,i)=>seg.classList.toggle('filled',i<value));
 let count=el.querySelector('.bb-chakra-count');if(!count){count=document.createElement('span');count.className='bb-chakra-count';el.appendChild(count)}count.textContent=value+'/'+max;
 const previous=el._bbChakra;
 if(previous?.unit===unit&&previous.value!==value){const delta=value-previous.value;el.dataset.chakraChange=delta>0?'gain':'spend';el._bbChakraUntil=performance.now()+850;let float=el.querySelector('.bb-chakra-float');if(!float){float=document.createElement('span');float.className='bb-chakra-float';el.appendChild(float)}float.textContent=(delta>0?'+':'')+delta;float.getAnimations().forEach(a=>a.cancel());float.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-16px)'}],{duration:850,fill:'forwards'});}
 if(performance.now()>el._bbChakraUntil)delete el.dataset.chakraChange;
 el._bbChakra={unit,value};el.classList.toggle('jutsu-ready',!!window.BlazingChakra?.available(unit));
 let reserveCount=reserveEl.querySelector('.bb-reserve-chakra');if(!reserveCount){reserveCount=document.createElement('span');reserveCount.className='bb-reserve-chakra';reserveEl.appendChild(reserveCount)}reserveCount.textContent=sub?`${sub.chakra}/${sub.maxChakra}`:'';reserveEl.style.backgroundImage=sub?chakraGradient(sub.chakra,sub.maxChakra):'';reserveEl.setAttribute('aria-label',sub?`Swap to ${sub.name}, chakra ${sub.chakra} of ${sub.maxChakra}`:'No reserve unit');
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
 const items=landscape?(snap?.queue||[]).slice(0,3):(snap?.queue||[]);
 queue.innerHTML=items.map((item,index)=>{const cls=['bb-turn-chip',item.kind,item.current?'current':'',index===1?'next':''].filter(Boolean).join(' '),pct=Math.max(0,Math.min(100,Number(item.gauge)||0)),tag=item.current?'NOW':index===(landscape&&!snap?.current?0:1)?'NEXT':`${index+1}`;return `<span class="${cls}" data-bb-turn-id="${item.id}" aria-label="${item.current?'Current turn':'Turn order'}: ${item.name}${roundMode?`, speed ${Math.round(item.speed||0)}`:` gauge ${Math.round(pct)} percent`}"><b>${tag}</b><em>${item.name}</em>${roundMode?'':`<i style="--bb-turn-gauge:${pct}%"></i>`}</span>`}).join('');
 strip.dataset.phase=phase.key||phase.tone||'charge';strip.hidden=!items.length&&snap?.outcome==='ongoing';
}
function createTeamSlot(team){
 const unit=document.createElement('button');
 unit.type='button';
 unit.className='bb-dock-unit';
 unit.innerHTML='<span class="bb-dock-portrait"><img class="bb-active-art" alt=""><span class="bb-dock-element" hidden></span></span><span class="bb-dock-statuses" aria-live="polite"></span><small></small><em></em>';
 const reserve=document.createElement(landscape?'button':'span');
 reserve.className='bb-reserve-portrait';
 reserve.innerHTML='<img alt="">';
 if(landscape){
  reserve.type='button';
  reserve.addEventListener('click',()=>swapPair(reserve._bbPair));
  unit.addEventListener('click',()=>toggleJutsu(unit._bbPair));
  const row=document.createElement('div');
  row.className='bb-hud-slot';
  const state=document.createElement('span');
  state.className='bb-hud-action';
  state.id='bb-hud-action-'+team.children.length;
  unit.setAttribute('aria-describedby',state.id);
  unit.appendChild(state);
  row.append(unit,reserve);
  team.appendChild(row);
  return row;
 }
 const portrait=unit.querySelector('.bb-dock-portrait');
 portrait.insertBefore(reserve,portrait.querySelector('.bb-dock-element'));
 unit.addEventListener('click',event=>{
  if(event.target.closest('.bb-reserve-portrait'))swapPair(unit._bbPair);
  else toggleJutsu(unit._bbPair);
 });
 team.appendChild(unit);
 return unit;
}
function syncLandscapeSlot(row,unit,reserve,s,pair,alive,active,armed){
 const canAct=alive&&active&&s.phase==='player'&&!s.anim&&!s.drag&&
  !window.BlazingBattlePause?.isPaused?.()&&!window.BlazingRoadCamera?.isCombatLocked?.();
 const cast=canAct&&roadJutsuEligibility(s,pair).enabled;
 const selected=active&&armed&&alive;
 unit.disabled=!(cast||(canAct&&selected));
 reserve.disabled=!canAct||!!control('swap')?.disabled;
 row.classList.toggle('active',active&&alive);
 const state=unit.querySelector('.bb-hud-action');
 state.textContent=!alive?'KO':selected?'Jutsu armed':cast?'Arm jutsu':active?'Basic':'';
}
function sync(){
 const root=document.getElementById('battleScreen'),wrap=root?.querySelector('.wrap');if(!wrap)return;let dock=document.getElementById('bbBattleDock');
 if(!dock){const field=document.createElement('div');field.id='bbBattleField';wrap.appendChild(field);move(document.getElementById('game'),field);dock=document.createElement('section');dock.id='bbBattleDock';dock.setAttribute('aria-label','Battle controls');dock.innerHTML='<div class="bb-team-health" role="progressbar" aria-label="Team health"><div id="bbTeamHealthFill"></div><span id="bbTeamHealthText"></span></div><div class="bb-dock-turns" aria-label="Turn order"><strong class="bb-turn-label">TURN ORDER</strong><div class="bb-turn-queue"></div></div><div class="bb-dock-timeline"></div><div class="bb-dock-team" aria-label="Team chakra"></div><div class="bb-dock-actions" aria-hidden="true"></div>';wrap.appendChild(dock);move(document.getElementById('meter'),dock.querySelector('.bb-dock-timeline'));move(document.getElementById('phase'),dock)}
 for(const id of ['normal','jutsu','swap'])move(document.getElementById(id),dock.querySelector('.bb-dock-actions'));move(document.getElementById('bbBattlePauseButton'),dock.querySelector('.bb-dock-timeline'));
 const s=read('S');if(!s||!root.classList.contains('active'))return;const field=document.getElementById('bbBattleField');setBackdrop(field);sizeField(field);syncTurnStrip(dock,s);syncRoadJutsuControl(s);
 const health=dock.querySelector('.bb-team-health');health.hidden=s.bbRunMode!=='road';const shared=window.BlazingRoadSharedHp?.snapshot?.();const units=(s.pairs||[]).map(pair=>read('front')?.(pair)).filter(unit=>unit&&unit.name&&unit.name!=='—'&&unit.maxHp>0);const fallbackHp=units.reduce((sum,u)=>sum+Math.max(0,u.hp),0),fallbackMax=units.reduce((sum,u)=>sum+u.maxHp,0);const hp=s.bbRunMode==='road'&&shared?.active?shared.hp:fallbackHp,max=s.bbRunMode==='road'&&shared?.active?shared.maxHp:fallbackMax;
 health.setAttribute('aria-valuenow',hp);health.setAttribute('aria-valuemax',max);health.setAttribute('aria-valuemin','0');document.getElementById('bbTeamHealthFill').style.width=`${max?hp/max*100:0}%`;document.getElementById('bbTeamHealthText').textContent=`TEAM HP  ${Math.ceil(hp)} / ${Math.ceil(max)}`;
 const team=dock.querySelector('.bb-dock-team'),armed=isJutsuArmed();(s.pairs||[]).forEach((pair,i)=>{const unit=read('front')?.(pair);if(!unit)return;let row=team.children[i];
  if(!row){row=createTeamSlot(team)}
  const el=landscape?row.querySelector('.bb-dock-unit'):row;
  const subWrap=row.querySelector('.bb-reserve-portrait');
  el._bbPair=pair;
  subWrap._bbPair=pair;
  const img=el.querySelector('.bb-active-art'),src=portrait(unit);if(src&&img.getAttribute('src')!==src)img.src=src;const sub=reserve(pair,unit),subImg=subWrap.querySelector('img'),subSrc=portrait(sub);subWrap.hidden=!sub;if(subSrc&&subImg.getAttribute('src')!==subSrc)subImg.src=subSrc;subWrap.setAttribute('aria-label',sub?`Swap to ${sub.name}`:'No reserve unit');
  const active=s.ready?.ref===pair,roadAlive=s.bbRunMode==='road'?(shared?.alive??hp>0):unit.hp>0,portraitRing=el.querySelector('.bb-dock-portrait'),statuses=statusMarkup(unit),statusRoot=el.querySelector('.bb-dock-statuses'),element=elementInfo(unit),elementRoot=el.querySelector('.bb-dock-element');el.querySelector('small').textContent=unit.name;el.querySelector('em').textContent='';statusRoot.innerHTML=statuses;statusRoot.hidden=!statuses;elementRoot.hidden=!element;if(element){elementRoot.textContent=element.mark;elementRoot.className='bb-dock-element '+element.element.toLowerCase();elementRoot.setAttribute('aria-label',element.element+' element');}portraitRing.style.backgroundImage='none';syncChakra(el,unit,sub,subWrap);el.classList.toggle('active',active&&roadAlive);el.classList.toggle('armed',active&&armed&&roadAlive);el.classList.toggle('ko',!roadAlive);el.disabled=!active||!roadAlive||window.BlazingRoadCamera?.isCombatLocked?.();if(landscape)syncLandscapeSlot(row, el, subWrap, s, pair, roadAlive, active, armed);
  el.setAttribute('aria-pressed',active&&armed?'true':'false');el.setAttribute('aria-label',!roadAlive?`${unit.name}, team defeated`:`${unit.name}, chakra ${unit.chakra} of ${unit.maxChakra}${statuses?`, ${statusRoot.textContent.trim()}`:''}${active&&!landscape?', tap portrait to toggle jutsu':''}`)});while(team.children.length>(s.pairs||[]).length)team.lastChild.remove();
}
window.BlazingBattleDock=Object.freeze({sync,syncTurnStrip,roadJutsuEligibility,syncRoadJutsuControl});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();window.addEventListener('resize',sync,{passive:true});window.visualViewport?.addEventListener('resize',sync,{passive:true});setInterval(sync,80);
})();
