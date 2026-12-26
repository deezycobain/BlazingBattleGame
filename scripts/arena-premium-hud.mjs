import { replaceOne } from './widescreen-preview-entry.mjs';

// Only the arena build receives these visual affordances. The canonical
// eligibility code and button callbacks remain the single source of truth.
export function withArenaPremiumHud(source) {
  source=replaceOne(source,"count.textContent=value+'/'+max;",`let rail=count.querySelector('.bb-chakra-rail'),amount=count.querySelector('.bb-chakra-value');
 if(!rail||!amount){
  rail=document.createElement('span');rail.className='bb-chakra-rail';rail.setAttribute('aria-hidden','true');
  amount=document.createElement('span');amount.className='bb-chakra-value';count.replaceChildren(rail,amount);
 }
 const slots=Math.min(16,max),filled=max>0?Math.round(value/max*slots):0;
 if(rail.children.length!==slots){rail.replaceChildren();for(let i=0;i<slots;i++)rail.appendChild(document.createElement('span'))}
 rail.hidden=slots===0;
 for(let i=0;i<slots;i++)rail.children[i].classList.toggle('filled',i<filled);
 const amountText=value+'/'+max;if(amount.textContent!==amountText)amount.textContent=amountText;`);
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
  source=replaceOne(source,'function syncTurnStrip(dock,s){',`function floatingTurnFace(item){
 const name=String(item.name||'?'),initial=name.replace(/\\d+$/,'').trim().split(/\\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()||'').join('')||'?';
 if(!document.documentElement.hasAttribute('data-bb-floating-tactical'))return '';
 const art=portrait({name});
 const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return '<span aria-hidden="true" class="bb-turn-face">'+(art?'<img alt="" src="'+safe(art)+'">':safe(initial))+'</span>';
}
function syncTurnStrip(dock,s){`);
  source=replaceOne(source,'<b>${tag}</b><em>${item.name}</em>','${floatingTurnFace(item)}<b>${tag}</b><em>${item.name}</em>');
  return source;
}
