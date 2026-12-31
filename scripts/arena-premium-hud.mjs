import { replaceOne } from './widescreen-preview-entry.mjs';

// Only the arena build receives these visual affordances. The canonical
// eligibility code and button callbacks remain the single source of truth.
export function withArenaPremiumHud(source) {
  source=replaceOne(source,"button.textContent='Jutsu';",`button.innerHTML='<span class="bb-jutsu-title">JUTSU</span><span class="bb-jutsu-cost"></span>';
  button.setAttribute('aria-label','Jutsu');`);
  source=replaceOne(source,"button.disabled=!eligibility?.enabled;",`button.disabled=!eligibility?.enabled;
 const cost=eligibility?.cost;
 const label=!eligibility?.unit?'WAIT':eligibility.ability&&Number.isFinite(cost)?cost+' CHAKRA':'UNAVAILABLE';
 const detail=button.querySelector('.bb-jutsu-cost');
 if(detail.textContent!==label)detail.textContent=label;
 button.title='Jutsu · '+label+(button.disabled?' · unavailable':'');`);
  // Build the compact queue from the very same turn snapshot; portraits are
  // existing approved card assets, and enemies without art get an initial.
  source=replaceOne(source,'function syncTurnStrip(dock,s){',`const enemyPortraitCrops={
 'Road Rookie':['road_rookie','idle',198,50],
 'Rogue Kunoichi':['rogue_kunoichi','idle',188,43],
 'Mist Rogue':['mist_rogue','idle',204,43],
 'Masked Scout':['masked_scout','idle',185,55],
 'Blond Rookie':['blond_rookie','idle',210,55],
 'Purple Scarf Kunoichi':['purple_scarf_kunoichi','attack',1928,51]
};
function floatingTurnFace(item){
 const name=String(item.name||'?'),initial=name.replace(/\\d+$/,'').trim().split(/\\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()||'').join('')||'?';
 if(!document.documentElement.hasAttribute('data-bb-floating-tactical'))return '';
 const portraitName=item.kind==='enemy'?name.replace(/\\s+\\d+$/, '').trim():name;
 const art=portrait({name:portraitName});
 const crop=item.kind==='enemy'?enemyPortraitCrops[portraitName]:null;
 const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 let face=art?'<img alt="" src="'+safe(art)+'">':safe(initial);
 if(!art&&crop){
  const [id,action,x,y]=crop;
  const path='assets/sprites/enemies/'+id+'/'+id+'_'+action+'.png';
  face='<svg aria-hidden="true" viewBox="'+x+' '+y+' 225 225"><image href="'+path+'" width="2172" height="724"/></svg>';
 }
 return '<span aria-hidden="true" class="bb-turn-face">'+face+'</span>';
}
function syncTurnStrip(dock,s){`);
  source=replaceOne(source,'<b>${tag}</b><em>${item.name}</em>','${floatingTurnFace(item)}<b>${tag}</b><em>${item.name}</em>');
  return source;
}
