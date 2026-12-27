/* Native landscape encounter planning. Pure, bounded, seeded; no save or reward side effects. */
(()=>{
'use strict';
const TYPES=Object.freeze({
 road_rookie:{name:'Road Rookie',hp:63,attack:27,defense:29,speed:49},
 blond_rookie:{name:'Blond Rookie',hp:56,attack:29,defense:24,speed:57},
 masked_scout:{name:'Masked Scout',hp:46,attack:31,defense:18,speed:67},
 rogue_kunoichi:{name:'Rogue Kunoichi',hp:52,attack:34,defense:19,speed:59},
 purple_scarf_kunoichi:{name:'Purple Scarf Kunoichi',hp:49,attack:28,defense:21,speed:66},
 ashbound:{name:'Ashbound Foot Soldier',hp:58,attack:29,defense:24,speed:65},
 cinder_brute:{name:'Cinder Brute',hp:85,attack:36,defense:38,speed:38},
 mist_rogue:{name:'Mist Rogue',hp:45,attack:32,defense:17,speed:72}
});
const MAP_POOLS=Object.freeze({
 ironveil:['road_rookie','blond_rookie','masked_scout','mist_rogue','rogue_kunoichi'],
 moonveil:['masked_scout','mist_rogue','purple_scarf_kunoichi','rogue_kunoichi','blond_rookie'],
 ashline:['ashbound','cinder_brute','road_rookie','blond_rookie','rogue_kunoichi','masked_scout','purple_scarf_kunoichi'],
 'crimson-beast-domain':['ashbound','cinder_brute','road_rookie','rogue_kunoichi','masked_scout','blond_rookie','mist_rogue'],
 'valley-of-the-titans':['blond_rookie','masked_scout','purple_scarf_kunoichi','mist_rogue','road_rookie'],
 devastation:['ashbound','cinder_brute','mist_rogue','rogue_kunoichi','road_rookie','purple_scarf_kunoichi','masked_scout'],
 'iron-court':['ashbound','cinder_brute','road_rookie','blond_rookie','masked_scout','rogue_kunoichi','purple_scarf_kunoichi'],
 'eclipse-of-the-dunes':['mist_rogue','masked_scout','purple_scarf_kunoichi','rogue_kunoichi','blond_rookie']
});
const PLAYER_FORMATIONS=[
 [[.13,.17],[.35,.48],[.16,.84]],
 [[.32,.12],[.12,.49],[.33,.87]],
 [[.12,.12],[.22,.50],[.38,.88]],
 [[.36,.18],[.10,.38],[.24,.86]]
];
const FORMATIONS=Object.freeze({
 2:[{id:'pincer',slots:[[.61,.16],[.85,.83]]},{id:'tandem',slots:[[.63,.34],[.78,.60]]},{id:'split',slots:[[.71,.13],[.71,.87]]}],
 3:[{id:'wedge',slots:[[.60,.49],[.79,.12],[.79,.86]]},{id:'stagger',slots:[[.64,.12],[.82,.43],[.69,.85]]},{id:'line',slots:[[.75,.12],[.75,.50],[.75,.88]]}],
 4:[{id:'diamond',slots:[[.59,.50],[.75,.12],[.89,.50],[.75,.86]]},{id:'screen',slots:[[.63,.15],[.63,.82],[.85,.28],[.85,.70]]},{id:'echelon',slots:[[.58,.12],[.70,.38],[.82,.64],[.92,.87]]}]
});
function rng(seed){
 let n=2166136261;for(const c of String(seed)){n=Math.imul(n^c.charCodeAt(0),16777619)>>>0}
 return ()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const shuffled=(a,r)=>{const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
function generate({seed,mapId='ironveil',forceWaves}={}){
 const random=rng(String(seed)+':'+mapId);
 const harder=['crimson-beast-domain','devastation','eclipse-of-the-dunes'].includes(mapId);
 const roll=random(),waveCount=[1,2,3].includes(forceWaves)?forceWaves:roll<(harder ? .20 : .42)?1:roll<(harder ? .67 : .88)?2:3;
 // At most four different sprite pairs per encounter; preload only the chosen pool.
 const pool=shuffled(MAP_POOLS[mapId]||Object.keys(TYPES),random).slice(0,4);
 const waves=[];let lastCount=0,lastFormation='';
 for(let i=0;i<waveCount;i++){
  const counts=waveCount===3?(i===0?[2,3]:i===1?[2,3]:[3,4]):[2,3,4];
  const count=pick(counts.filter(n=>n!==lastCount),random);
  const formation=pick(FORMATIONS[count].filter(f=>f.id!==lastFormation),random);
  const ids=shuffled(pool,random).slice(0,count);
  // Heavy frontline, with mobile units occupying flank slots.
  const brute=ids.indexOf('cinder_brute');
  if(brute>=0){const front=formation.slots.reduce((best,p,i)=>p[0]<formation.slots[best][0]?i:best,0);[ids[front],ids[brute]]=[ids[brute],ids[front]];}
  waves.push({formation:formation.id,slots:formation.slots.map(p=>[...p]),ids});
  lastCount=count;lastFormation=formation.id;
 }
 return {seed:String(seed),mapId,waves,playerSlots:pick(PLAYER_FORMATIONS,random).map(p=>[...p])};
}
function positions(wave,blocked=[],bounds={left:30,right:930,top:275,bottom:512}){
 const margin=25,minGap=66;
 const left=bounds.left+margin,right=bounds.right-margin,top=bounds.top+margin,bottom=bounds.bottom-margin;
 const usable=blocked.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).map(p=>({x:p.x,y:p.y}));
 const result=[];
 const legal=p=>p.x>=left&&p.x<=right&&p.y>=top&&p.y<=bottom&&[...usable,...result].every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=minGap);
 for(const [nx,ny] of wave.slots){
  const desired={x:left+nx*(right-left),y:top+ny*(bottom-top)};
  const options=[desired];
  for(let y=top;y<=bottom;y+=30)for(let x=left;x<=right;x+=30)options.push({x,y});
  const found=options.filter(legal).sort((a,b)=>Math.hypot(a.x-desired.x,a.y-desired.y)-Math.hypot(b.x-desired.x,b.y-desired.y))[0];
  if(!found)throw Error('Arena formation cannot fit available space');
  result.push(found);
 }
 return result;
}
function spawn(plan,index,blocked,bounds){
 const wave=plan.waves[index];if(!wave)throw Error('Invalid arena wave');
 // Reinforcements approach the opposite side of the surviving team, not
 // permanently from the same fixed right-hand formation.
 const living=blocked.filter(p=>!p.units||p.units.some(u=>u.hp>0));
 const center=living.length?living.reduce((sum,p)=>sum+p.x,0)/living.length:(bounds?.left??30);
 const mid=((bounds?.left??30)+(bounds?.right??930))/2;
 const mirror=index>0&&center>mid;
 const arrival=index>0?{...wave,slots:wave.slots.map(([x,y])=>[mirror?1-x:x,index%2?1-y:y])}:wave;
 const coords=positions(arrival,living,bounds);
 return wave.ids.map((id,i)=>{
  const type=TYPES[id],name=type.name+' '+(index*4+i+1);
  // Role stats remain bounded; wave difficulty comes primarily from attrition/formation.
  const hp=type.hp+index*4;
  return {name,spriteKey:name,bbBasicEnemyId:id,bbArenaStage:Math.min(6,3+index),bbArenaWave:index+1,mark:String(i+1),...coords[i],
    r:19,hp,maxHp:hp,speed:type.speed,attack:type.attack,defense:type.defense,gauge:0,shape:{type:'circle',r:43},archetype:'enemy_basic'};
 });
}
const hasNext=s=>!!(s?.bbArenaEncounter&&s.bbArenaEncounter.index+1<s.bbArenaEncounter.plan.waves.length);
function begin(state,plan,bounds){
 if(plan.playerSlots){
  const coords=positions({slots:plan.playerSlots},[],bounds);
  state.pairs.forEach((p,i)=>{if(coords[i])Object.assign(p,coords[i])});
 }
 const enemies=spawn(plan,0,state.pairs,bounds);state.bbArenaEncounter={plan,index:0};state.enemies=enemies;return enemies;
}
function advance(state,bounds){
 if(!hasNext(state)||state.enemies.some(e=>e.hp>0)||!state.pairs.some(p=>p.units?.some(u=>u.hp>0)))return false;
 const entry=state.bbArenaEncounter,index=entry.index+1;
 const enemies=spawn(entry.plan,index,state.pairs,bounds);entry.index=index;state.enemies=enemies;return true;
}
window.BlazingArenaEncounters=Object.freeze({TYPES,MAP_POOLS,FORMATIONS,rng,generate,positions,spawn,hasNext,begin,advance});
})();
