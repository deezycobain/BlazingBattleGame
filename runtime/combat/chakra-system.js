(()=>{
'use strict';
const session=globalThis.crypto?.randomUUID?.()||String(Math.random());
const integer=v=>Number.isFinite(Number(v))?Math.max(0,Math.trunc(Number(v))):0;
const capabilities=Object.freeze(['starting_chakra','chakra_generation','chakra_capacity','jutsu_cost_reduction','partner_transfer','conditional_gain']);
// Intentionally empty: balance assignments require explicit approval.
let configuration={units:{},synergies:[]};
function configure(next={}){
 for(const perk of [...Object.values(next.units||{}).flat(),...(next.synergies||[]).flatMap(s=>s.effects||[])]){
  if(!capabilities.includes(perk.effect)||!Number.isInteger(perk.amount)||perk.amount<0||(perk.effect==='conditional_gain'&&!['below_half_hp','partner_defeated','first_completed_turn'].includes(perk.when)))throw Error('Invalid chakra passive');
 }
 for(const synergy of next.synergies||[])if(!synergy.id||synergy.unit_ids?.length!==2||synergy.unit_ids.some(id=>!window.BLAZING_UNIT_DATA?.[id]))throw Error('Synergy requires two canonical unit IDs');
 configuration=JSON.parse(JSON.stringify({units:next.units||{},synergies:next.synergies||[]}));
}
function data(unit){return window.BLAZING_UNIT_DATA?.[unit?.canonical_id||unit?.unit_id]||Object.values(window.BLAZING_UNIT_DATA||{}).find(d=>d.display_name===unit?.name)||null}
function perks(unit,partner=null){
 const d=data(unit),other=data(partner);if(!d)return [];
 return [...(configuration.units[d.id]||[]),...(d.passive_perks||[]),...configuration.synergies.filter(s=>other&&s.unit_ids.includes(d.id)&&s.unit_ids.includes(other.id)).flatMap(s=>(s.effects||[]).map(p=>({...p,synergy:s.id,label:s.name||s.id})))];
}
function sum(list,effect){return list.filter(p=>p.effect===effect).reduce((n,p)=>n+integer(p.amount),0)}
function normalize(unit){unit.maxChakra=integer(unit.maxChakra);unit.chakra=Math.min(unit.maxChakra,integer(unit.chakra));return unit.chakra}
function initialize(unit,partner=null){
 const d=data(unit);if(!d||unit.bbChakra)return unit;
 const effects=perks(unit,partner);unit.canonical_id=d.id;
 unit.bbChakra={initialized:true,completed:null,cast:null,once:[],effects};
 unit.maxChakra=integer(d.combat.chakra_max)+sum(effects,'chakra_capacity');
 unit.jutsuCost=Math.max(0,integer(d.abilities?.jutsu?.cost)-sum(effects,'jutsu_cost_reduction'));
 // Explicit stage fixtures may override the base start; never the canonical cap.
 unit.chakra=Math.min(unit.maxChakra,integer(unit.chakra)+sum(effects,'starting_chakra'));
 return unit;
}
function initializePair(unit,partner){
 initialize(unit);if(!unit.bbChakra||unit.bbChakra.synergiesApplied)return;
 unit.bbChakra.synergiesApplied=true;
 const extra=perks(unit,partner).filter(p=>p.synergy);unit.bbChakra.effects.push(...extra);
 unit.maxChakra+=sum(extra,'chakra_capacity');unit.jutsuCost=cost(unit);
 change(unit,sum(extra,'starting_chakra'));
}
function restore(unit,ledger){
 const d=data(unit);if(!d||!ledger)return;
 unit.bbChakra=JSON.parse(JSON.stringify(ledger));
 unit.maxChakra=integer(d.combat.chakra_max)+sum(unit.bbChakra.effects||[],'chakra_capacity');
 unit.jutsuCost=cost(unit);normalize(unit);
}
function ability(unit,tier='jutsu'){return (tier==='jutsu'||tier==='ultimate')?data(unit)?.abilities?.[tier]||null:null}
function cost(unit,tier='jutsu'){const a=ability(unit,tier);return a?Math.max(0,integer(a.cost)-sum(unit.bbChakra?.effects||perks(unit),'jutsu_cost_reduction')):Infinity}
function available(unit,tier='jutsu'){normalize(unit);return !!ability(unit,tier)&&data(unit)?.readiness?.jutsu!==false&&!window.BlazingCombatRuntime?.hasStatus(unit,'silence')&&unit.chakra>=cost(unit,tier)}
// Mounted HUDs observe canonical mutations, including capped gains and changes
// that would otherwise cancel each other between dock refreshes.
const observers=new WeakMap();
function observe(unit,listener){
 observers.set(unit,listener);
 return ()=>{if(observers.get(unit)===listener)observers.delete(unit)};
}
function change(unit,amount){
 const before=normalize(unit),delta=Math.trunc(amount);
 unit.chakra=Math.max(0,Math.min(unit.maxChakra,before+delta));
 const after=unit.chakra;
 try{observers.get(unit)?.(before,after,delta>after-before)}
 catch(error){console.warn('Chakra HUD update failed:',error)}
 return unit.chakra-before;
}
function commit(unit,token,tier='jutsu'){token=session+":"+token;initialize(unit);if(unit.bbChakra?.cast===token)return false;if(!available(unit,tier))return false;change(unit,-cost(unit,tier));unit.bbChakra.cast=token;return true}
function complete(unit,token,partner=null){
 token=session+":"+token;initialize(unit);
 if(!unit.bbChakra||unit.bbChakra.completed===token)return 0;
 unit.bbChakra.completed=token;
 const effects=unit.bbChakra.effects,before=normalize(unit);
 change(unit,1+sum(effects,'chakra_generation'));
 effects.forEach((perk,index)=>{
  if(perk.effect==='conditional_gain'){
   const key=perk.id||'conditional-'+index;
   const matches=perk.when==='below_half_hp'?unit.hp>0&&unit.hp<unit.maxHp/2:perk.when==='partner_defeated'?partner&&partner.hp<=0:perk.when==='first_completed_turn';
   if(matches&&!unit.bbChakra.once.includes(key)){unit.bbChakra.once.push(key);change(unit,integer(perk.amount));}
  }
  if(perk.effect==='partner_transfer'&&partner?.hp>0){
   initialize(partner);normalize(partner);
   const amount=Math.min(integer(perk.amount),unit.chakra,Math.max(0,partner.maxChakra-partner.chakra));
   change(unit,-amount);change(partner,amount);
  }
 });
 return unit.chakra-before;
}
function checkpoint(s){
 const R=window.BlazingRoadRun;if(s?.bbRunMode!=='road'||!s.bbRoadRun||s.bbRoadVictoryRecorded||!R)return;
 const fighters=(s.pairs||[]).flatMap(p=>p.units||[]).filter(u=>u.name&&u.name!=='—');
 const next=R.recordBattleResult(s.bbRoadRun,fighters);R.saveRun(next);s.bbRoadRun=next;
}
function labels(unit,partner){
 if(!partner){try{const team=globalThis.eval('getActiveTeam()'),d=data(unit),i=team.indexOf(d?.display_name);if(i>=0)partner={name:team[i%2?i-1:i+1]}}catch{}}
 return perks(unit,partner).map(p=>`${p.synergy?'Synergy · ':''}${p.label||p.effect.replaceAll('_',' ')} +${p.amount}`)}
window.BlazingChakra=Object.freeze({capabilities,configure,data,perks,initialize,initializePair,restore,normalize,ability,cost,available,observe,commit,complete,checkpoint,labels});
})();
