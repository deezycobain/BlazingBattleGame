(()=>{
'use strict';
const VERSION=1;
const DEFAULT_POOL=Object.freeze([
 {id:'road_rookie',weight:4,threat:1}, {id:'rogue_kunoichi',weight:3,threat:1.2},
 {id:'masked_scout',weight:2,threat:1.2}, {id:'blond_rookie',weight:3,threat:1},
 {id:'purple_scarf_kunoichi',weight:2,threat:1.5}, {id:'mist_rogue',weight:2,threat:1.5}
]);
function rng(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h+=0x6D2B79F5;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
function pick(pool,random){const total=pool.reduce((s,e)=>s+e.weight,0);let n=random()*total;return pool.find(e=>(n-=e.weight)<0)||pool.at(-1)}
const DEFAULT_COMPOSITIONS=Object.freeze({regular:65,mixed:25,boss:10});
function generate({seed,stage=1,map,composition='weighted',compositionWeights=DEFAULT_COMPOSITIONS,count,pool=DEFAULT_POOL,bossId='anubis',budget,difficulty=1}={}){
 const C=window.BlazingRoadContent;
 if(seed===undefined||!C||!map)throw Error('Encounter needs seed, content and map');
 stage=C.stageNumber(stage);
 if(composition==='weighted'){
  const types=Object.entries(compositionWeights).map(([id,weight])=>({id,weight}));
  if(!types.length||types.some(e=>!['regular','mixed','boss'].includes(e.id)||!Number.isFinite(e.weight)||e.weight<0)||!types.some(e=>e.weight>0))throw Error('Invalid composition weights');
  composition=pick(types.filter(e=>e.weight>0),rng(String(seed)+':composition')).id;
 }
 if(!['regular','boss','mixed'].includes(composition))throw Error('Unknown encounter composition');
 if(!Number.isFinite(difficulty)||difficulty<=0)throw Error('Invalid encounter difficulty');
 const random=rng(seed),maxRegular=stage<=3?(composition==='mixed'?2:4):stage<=5?4:6;
 const regular=composition==='boss'?0:count??(2+Math.floor(random()*(maxRegular-1)));
 // Road-only profiles: solo bosses grow toward canonical strength; mixed packs
 // share their pressure across the boss and adds. Castle does not call this path.
 const bossScale=.50+stage*.05,regularScale=composition==='mixed'?Math.min(1,.70+stage*.03):1;
 if(!Number.isInteger(regular)||regular<0||(composition!=='boss'&&(regular<2||regular>6)))throw Error('Regular count must be 2–6');
 const hasBoss=composition!=='regular';
 const unit=hasBoss?window.BLAZING_UNIT_DATA?.[bossId]:null;
 if(hasBoss&&(!unit||unit.role!=='boss'||unit.collection?.battle_ready!==true||!unit.animation_standard?.animations?.idle?.frames?.length))throw Error('Boss is not battle-ready');
 const candidates=pool.filter(e=>C.BASIC_ENEMIES[e.id]&&Number.isFinite(e.weight)&&e.weight>0&&Number.isFinite(e.threat)&&e.threat>0&&(!e.maps||e.maps.includes(map.key)));
 if(regular&&!candidates.length)throw Error('Empty enemy pool for map');
 const bossThreat=5*bossScale*difficulty,regularThreat=regularScale*difficulty;
 const threatBudget=budget??((hasBoss?bossThreat:0)+regular*(1.55+stage*.04)*regularThreat);
 if(!Number.isFinite(threatBudget)||threatBudget<=0)throw Error('Invalid threat budget');
 let remaining=threatBudget;const selected=[];
 if(hasBoss){if(remaining<bossThreat)throw Error('Budget cannot afford boss');remaining-=bossThreat;selected.push({id:bossId,boss:true,threat:bossThreat,stats:Object.fromEntries(['hp','attack','defense','speed'].map(k=>[k,Math.max(1,Math.min(100,Math.round((unit.stats[k]||1)*difficulty*bossScale)))])),name:unit.display_name,spriteId:unit.display_name})}
 const min=regular?Math.min(...candidates.map(e=>e.threat*regularThreat)):0;
 for(let i=0;i<regular;i++){
  const affordable=candidates.filter(e=>e.threat*regularThreat+min*(regular-i-1)<=remaining+1e-8);
  if(!affordable.length)throw Error('Budget cannot afford composition');
  const e=pick(affordable,random);remaining-=e.threat*regularThreat;selected.push({id:e.id,threat:e.threat*regularThreat,stats:Object.fromEntries(Object.entries(C.statsForEnemy(C.BASIC_ENEMIES[e.id].statId,stage,stage===5||stage===10)).map(([k,v])=>[k,Math.max(1,Math.min(100,Math.round(v*difficulty*regularScale)))]))});
 }
 const positions=[];
 const enemies=selected.map(e=>{
  let spawn=null;for(let attempt=0;attempt<2000;attempt++){
   const p={x:48+random()*384,y:Math.max(150,map.movement?.horizonY||150)+random()*(440-Math.max(150,map.movement?.horizonY||150))};
   if(C.isWalkablePoint(map,p,{padding:Math.max(28,C.ENEMY_TERRAIN_PADDING)})&&positions.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=48)){spawn=p;break}
  }
  if(!spawn)throw Error('Terrain cannot fit requested composition');positions.push(spawn);return {...e,...spawn};
 });
 return {version:VERSION,seed:String(seed),stage,mapKey:map.key,composition,difficulty,bossScale,regularScale,budget:threatBudget,spent:threatBudget-remaining,enemies};
}
window.BlazingEncounterDirector=Object.freeze({VERSION,DEFAULT_POOL,DEFAULT_COMPOSITIONS,rng,generate});
})();
