(()=>{
'use strict';
const P=()=>window.BlazingUnitProgression;
const E=()=>window.BlazingEconomy;
const fighters=()=>window.BlazingUnitProgression?.fighters?.()||window.BlazingUnitProgression?.FIGHTERS||[];
let current='Tyler',fxTimer=0,forgeStatus={name:'',message:'',tone:''};

function esc(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function roman(n){return ['I','II','III','IV','V'][Math.max(0,Math.min(4,n-1))]||String(n)}
function selectedName(){
 const raw=document.getElementById('forgeName')?.textContent?.trim().toLowerCase();
 const found=fighters().find(name=>name.toLowerCase()===raw);
 return found||current;
}
function refreshCombat(){try{window.BlazingProgression?.applyCombatBonuses?.()}catch{}}
function clearForgeStatus(){forgeStatus={name:'',message:'',tone:''}}
function reopen(name,message='',tone=''){
 current=name;forgeStatus={name,message,tone};refreshCombat();try{window.BlazingProgression?.openForge?.(name)}catch{}
 renderLevelPanel(message,tone);renderExchange();
}

function ensureFx(){
 let root=document.getElementById('bbProgressionFx');
 if(root)return root;
 root=document.createElement('div');root.id='bbProgressionFx';root.className='bb-progression-fx';root.setAttribute('aria-live','polite');
 root.innerHTML='<div class="bb-progression-fx-flash"></div><div class="bb-progression-fx-particles" aria-hidden="true"></div><section class="bb-progression-fx-card"><div class="bb-progression-fx-ring"><i></i><i></i><i></i></div><div class="bb-progression-fx-kicker"></div><strong class="bb-progression-fx-title"></strong><b class="bb-progression-fx-value"></b><small class="bb-progression-fx-sub"></small></section>';
 const particles=root.querySelector('.bb-progression-fx-particles');
 for(let i=0;i<22;i++){const p=document.createElement('i');p.style.setProperty('--i',String(i));p.style.setProperty('--x',`${8+(i*37)%84}%`);p.style.setProperty('--d',`${(i%7)*55}ms`);particles.appendChild(p)}
 document.body.appendChild(root);return root;
}
function playFx(kind,{name=current,level,awakening}={}){
 const root=ensureFx(),kicker=root.querySelector('.bb-progression-fx-kicker'),title=root.querySelector('.bb-progression-fx-title'),value=root.querySelector('.bb-progression-fx-value'),sub=root.querySelector('.bb-progression-fx-sub');
 clearTimeout(fxTimer);root.classList.remove('active','level','awaken','shiny');void root.offsetWidth;
 root.classList.add(kind,'active');root.dataset.kind=kind;
 if(kind==='level'){
  kicker.textContent=name.toUpperCase();title.textContent='LEVEL UP';value.textContent=`LV. ${level}`;sub.textContent='COMBAT POTENTIAL INCREASED';
 }else if(kind==='shiny'){
  kicker.textContent='FINAL AWAKENING';title.textContent='SHINY AWAKENED';value.textContent=name.toUpperCase();sub.textContent='MAXIMUM AWAKENING REACHED';
 }else{
  kicker.textContent=name.toUpperCase();title.textContent='AWAKENING COMPLETE';value.textContent=`AWAKENING ${roman(awakening)}`;sub.textContent=`LEVEL CAP UNLOCKED • LV.${Math.min(50,(Number(awakening)||1)*10+10)}`;
 }
 const duration=kind==='shiny'?2350:kind==='awaken'?1650:1150;
 fxTimer=setTimeout(()=>{root.classList.remove('active')},duration);
 return {kind,duration};
}

function ensureLevelPanel(){
 const panel=document.querySelector('#resonanceScreen .forgePanel');if(!panel)return null;
 let box=document.getElementById('bbLevelProgression');
 if(!box){
  box=document.createElement('section');box.id='bbLevelProgression';box.className='bb-level-progression';
  panel.prepend(box);
  box.addEventListener('click',event=>{
   const button=event.target.closest('button[data-action]');if(!button)return;
   const name=selectedName(),api=P();if(!api)return;
   if(button.dataset.action==='level'){
    const result=api.buyLevel(name);
    if(result.reason==='INSUFFICIENT_MARKS'){
     const balance=E()?.balance?.()??0,shortfall=Math.max(0,(Number(result.cost)||0)-balance);
     reopen(name,`Need ${shortfall.toLocaleString()} more Blazing Coins to finish this level.`,'coins');return;
    }
    const msg=result.ok?`${name} reached Lv.${result.level}.`:result.reason==='AWAKENING_REQUIRED'?'Awaken this unit before the next ten levels.':'Level upgrade unavailable.';
    reopen(name,msg);if(result.ok)setTimeout(()=>playFx('level',{name,level:result.level}),60);
   }
   if(button.dataset.action==='max-level'){
    const result=api.buyToGate(name);
    if(result.reason==='INSUFFICIENT_MARKS'){
     const balance=E()?.balance?.()??0,shortfall=Math.max(0,(Number(result.cost)||0)-balance);
     reopen(name,`Need ${shortfall.toLocaleString()} more Blazing Coins to reach the next Awakening gate.`,'coins');return;
    }
    const msg=result.ok?`${name} reached the Awakening gate at Lv.${result.level}.`:result.reason==='AWAKENING_REQUIRED'?'This unit is already at its Awakening gate.':'Max level upgrade unavailable.';
    reopen(name,msg);if(result.ok)setTimeout(()=>playFx('level',{name,level:result.level}),60);
   }
   if(button.dataset.action==='awaken'){
    const result=api.awaken(name);
    let msg='Awakening unavailable.';
    if(result.ok)msg=result.shiny?`${name} awakened into the Shiny version.`:`Awakening ${roman(result.awakening)} complete. Level cap raised to ${result.newCap}.`;
    else if(result.reason==='LEVEL_REQUIRED')msg=`Reach Lv.${result.requiredLevel} first.`;
    else if(result.reason==='COPIES_REQUIRED')msg=`Need ${result.requiredCopies} duplicate cop${result.requiredCopies===1?'y':'ies'}.`;
    reopen(name,msg);if(result.ok)setTimeout(()=>playFx(result.shiny?'shiny':'awaken',{name,awakening:result.awakening}),80);
   }
  });
 }
 return box;
}
function renderLevelPanel(message='',tone=''){
 const box=ensureLevelPanel(),api=P();if(!box||!api)return;
 current=selectedName();
 if(message)forgeStatus={name:current,message,tone};
 else if(forgeStatus.name===current){message=forgeStatus.message;tone=forgeStatus.tone}
 const u=api.unit(current),cap=api.capForAwakening(u.awakening),xpNeed=u.level>=cap||u.level>=50?0:api.xpForNextLevel(u.level);
 const xpPct=xpNeed?Math.max(0,Math.min(100,(u.xp/xpNeed)*100)):100;
 const gate=api.canAwaken(current),markCost=api.markCostToFinish(current),gateCost=api.markCostToGate(current),atGate=api.isAtGate(u),balance=E()?.balance?.()??0;
 const nextAwakening=Math.min(5,u.awakening+1),copyLabel=gate.cost===1?'COPY':'COPIES',levelsToGate=Math.max(0,cap-u.level);
 const levelButton=u.level>=50?'<button type="button" data-action="level" disabled>MAX LEVEL</button>':atGate?'<button type="button" data-action="level" disabled>AWAKEN TO CONTINUE</button>':`<button type="button" data-action="level">FINISH LEVEL <b>${markCost} ◈</b></button>`;
 const maxButton=!atGate&&u.level<50&&levelsToGate>1&&gateCost>0&&balance>=gateCost?`<button type="button" data-action="max-level" class="bb-progression-max">MAX TO AWAKENING · LV.${cap} <b>${gateCost} ◈</b></button>`:'';
 const awakenButton=u.shiny?'<button type="button" data-action="awaken" class="awaken" disabled>SHINY COMPLETE</button>':`<button type="button" data-action="awaken" class="awaken" ${gate.ok?'':'disabled'}>${nextAwakening===5?'SHINY AWAKEN':`AWAKEN ${roman(nextAwakening)}`} <b>${gate.cost} ${copyLabel}</b></button>`;
 const alert=tone==='coins'&&message?`<div class="bb-progression-alert bb-progression-alert--coins" role="status" aria-live="polite"><strong>NOT ENOUGH BLAZING COINS</strong><span>${esc(message)}</span></div>`:'';
 const noteMessage=message&&tone!=='coins'?` <strong>${esc(message)}</strong>`:'';
 box.innerHTML=`<div class="bb-level-head"><div><span>UNIT PROGRESSION</span><strong>LV. ${u.level}<small>/ ${cap}</small></strong></div><div class="bb-awaken-rank">${u.shiny?'SHINY':`AWAKENING ${u.awakening} / 5`}</div></div><div class="bb-xp-row"><div><span>XP</span><b>${xpNeed?`${u.xp} / ${xpNeed}`:'LEVEL CAP'}</b></div><div class="bb-xp-track"><i style="width:${xpPct}%"></i></div></div><div class="bb-progression-meta"><span>DUPLICATES <b>${u.copies}</b></span><span>NEXT GATE <b>${u.shiny?'COMPLETE':`LV.${cap}`}</b></span><span>CORE GROWTH <b>+${Math.round(api.statMultipliers(u).coreGrowth*1000)/10}%</b></span></div><div class="bb-progression-actions">${levelButton}${maxButton}${awakenButton}</div>${alert}<p class="bb-progression-note">Battle XP levels units naturally. Blazing Coins finish the current level. If your balance covers the full band, MAX TO AWAKENING pays the exact remaining cost and stops at the next gate. Each 10-level band requires Awakening before the next band opens.${noteMessage}</p>`;
}

function ensureExchange(){
 const lobby=document.querySelector('#summonScreen .bb-summon-lobby');if(!lobby)return null;
 let box=document.getElementById('bbEmberExchange');
 if(!box){
  box=document.createElement('section');box.id='bbEmberExchange';box.className='bb-ember-exchange';
  const secondary=lobby.querySelector('.bb-summon-secondary');(secondary||lobby).before?.(box);
  box.addEventListener('click',event=>{
   const button=event.target.closest('#bbBuyEmber');if(!button)return;
   const result=E()?.purchaseEmber?.();
   box.dataset.message=result?.ok?'Ember purchased.':result?.reason==='WEEKLY_CAP'?'Weekly Ember limit reached.':'Not enough Blazing Coins.';
   renderExchange();
  });
 }
 return box;
}
function renderExchange(){
 const box=ensureExchange(),economy=E();if(!box||!economy)return;
 const s=economy.emberExchangeStatus(),message=box.dataset.message||'';
 box.innerHTML=`<div><span>EMBER EXCHANGE</span><strong>1 EMBER</strong><small>Expensive summon conversion • weekly limited</small></div><div class="bb-ember-price"><b>${s.cost} ◈</b><span>${s.battleMarks} Blazing Coins</span></div><button id="bbBuyEmber" type="button" ${s.remaining<=0||s.battleMarks<s.cost?'disabled':''}>BUY 1 EMBER</button><div class="bb-ember-status"><span>EMBER BANK <b>${s.embers}</b></span><span>WEEKLY <b>${s.bought}/${s.weeklyCap}</b></span>${message?`<em>${esc(message)}</em>`:''}</div><p>Development pulls remain free for testing. Purchased Embers are still banked and persisted for the real economy.</p>`;
 if(document.documentElement.hasAttribute('data-bb-v09-shell'))box.querySelector('p').textContent=window.BlazingPreview?.qa?'QA pulls do not spend Embers. Exchange purchases stay in this QA bank.':'Purchased Embers are added to your bank for summons.';
}
function rewriteSummonCopy(){
 const lobby=document.querySelector('#summonScreen .bb-summon-lobby');if(!lobby)return;
 const p=lobby.querySelector('.bb-banner-copy p');if(p)p.textContent='Duplicates are banked as copies. Level a fighter to each 10-level cap, then spend the required copy in the Awakening Forge to unlock the next band.';
 const path=lobby.querySelector('.bb-resonance-path');if(path)path.innerHTML='<span><b>LEVEL</b> EARN XP OR SPEND COINS</span><i>›</i><span><b>AWAKEN</b> SPEND DUPLICATES AT CAPS</span><i>›</i><span><b>LV.50</b> FINAL SHINY AWAKENING</span>';
 const details=lobby.querySelector('.bb-banner-details p');
 const wide=document.documentElement.hasAttribute('data-bb-v09-shell'),qa=window.BlazingPreview?.qa;
 if(details)details.textContent=wide
   ? (qa?'QA pulls do not spend Embers.':'Summons spend the displayed Ember cost.')+' Fighter names are selected evenly from the event pool below. Duplicates are banked for Awakening.'
   : 'Five playable fighters • equal 20% development odds • free dev pulls • duplicates are stored until an Awakening gate is ready.';
 if(wide){
  const label=lobby.querySelector('.bb-legacy-pool-head span');if(label)label.textContent='EQUAL FIGHTER ODDS';
  const treasury=lobby.querySelector('.bb-treasury-actions span');if(treasury)treasury.textContent=qa?'COLLECTION I • QA PULLS FREE':'COLLECTION I • 1 / 10 EMBERS';
 }
}
function sync(){renderLevelPanel();renderExchange();rewriteSummonCopy();ensureFx()}

window.addEventListener('bb:unit-progression',()=>{renderLevelPanel();refreshCombat()});
window.addEventListener('bb:economy',()=>{renderLevelPanel();renderExchange()});
document.getElementById('forgeRoster')?.addEventListener('click',event=>{const b=event.target.closest('[data-fighter]');if(b){clearForgeStatus();current=b.dataset.fighter;setTimeout(()=>renderLevelPanel(),0)}});
document.getElementById('forgeBack')?.addEventListener('click',clearForgeStatus);
const nameEl=document.getElementById('forgeName');if(nameEl)new MutationObserver(()=>renderLevelPanel()).observe(nameEl,{childList:true,subtree:true,characterData:true});
window.BlazingProgressionEconomyUI=Object.freeze({sync,renderLevelPanel,renderExchange,playFx});
if(document.readyState==='loading')addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();
