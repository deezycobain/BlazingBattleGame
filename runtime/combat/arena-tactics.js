/* Tactical landscape movement. World-space decisions only; engine owns attacks,
   turn tokens and damage. No ranged damage until an authored ranged attack exists. */
(()=>{
'use strict';
const GAP=54, REACH=61;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(p,b)=>({x:Math.max(b.left,Math.min(b.right,p.x)),y:Math.max(b.top,Math.min(b.bottom,p.y))});
const ROLES={
 ashbound:{name:'mobile melee',move:218,spacing:106,weak:55,cluster:6,flank:34,combo:12},
 cinder_brute:{name:'heavy bruiser',move:116,spacing:95,weak:10,cluster:24,flank:0,combo:25},
 road_rookie:{name:'vanguard',move:178,spacing:88,weak:14,cluster:4,flank:0,combo:18},
 blond_rookie:{name:'formation fighter',move:190,spacing:78,weak:22,cluster:5,flank:10,combo:38},
 masked_scout:{name:'scout',move:220,spacing:116,weak:70,cluster:-14,flank:36,combo:0},
 rogue_kunoichi:{name:'sweeper',move:195,spacing:98,weak:24,cluster:28,flank:12,combo:12},
 purple_scarf_kunoichi:{name:'skirmisher',move:210,spacing:132,weak:55,cluster:-18,flank:30,combo:0,evade:true},
 mist_rogue:{name:'flanker',move:225,spacing:125,weak:80,cluster:-20,flank:48,combo:0,evade:true}
};
function clear(p,blockers,gap=GAP){return blockers.every(b=>dist(p,b)>=gap-1e-7)}
function settle(desired,blockers,bounds){
 const start=clamp(desired,bounds), options=[start];
 if(clear(start,blockers))return start;
 for(let r=6;r<=180;r+=6)for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  options.push(clamp({x:start.x+Math.cos(a)*r,y:start.y+Math.sin(a)*r},bounds));
 }
 // Dense corner cases: exhaustive coarse grid; never shove another unit.
 for(let y=bounds.top;y<=bounds.bottom;y+=18)for(let x=bounds.left;x<=bounds.right;x+=18)options.push({x,y});
 return options.filter(p=>clear(p,blockers)).sort((a,b)=>dist(a,start)-dist(b,start))[0]||start;
}
function hpRatio(p){
 const u=p.units?.[p.active]||p;
 return u.maxHp>0?u.hp/u.maxHp:1;
}
function segmentGap(from,to,b){
 const dx=to.x-from.x,dy=to.y-from.y,len=dx*dx+dy*dy;
 const t=len?Math.max(0,Math.min(1,((b.x-from.x)*dx+(b.y-from.y)*dy)/len)):0;
 return Math.hypot(b.x-from.x-t*dx,b.y-from.y-t*dy);
}
function plan(enemy,players,allies,bounds,random=()=>.5){
 const role=ROLES[enemy.bbBasicEnemyId]||ROLES.road_rookie;
 const wave=Math.max(1,Math.min(3,enemy.bbArenaWave||1));
 // Full legal floor is reachable; role mobility is a preference, not a hard wall.
 const preferred=role.move+12*(wave-1);
 const limit=Math.hypot(bounds.right-bounds.left,bounds.bottom-bounds.top);
 const blockers=[...players,...allies];
 const nearest=p=>Math.min(...players.map(t=>dist(p,t)));
 const ranked=players.map((p,i)=>{
  const cluster=players.filter(t=>t!==p&&dist(p,t)<120).length;
  const pressure=allies.filter(a=>dist(a,p)<125).length;
  const chakra=p.units?.[p.active]?.chakra||0;
  return {p,i,score:dist(enemy,p)*.64+hpRatio(p)*role.weak-cluster*role.cluster+pressure*45-chakra*2+random()*7};
 }).sort((a,b)=>a.score-b.score||a.i-b.i);
 if(!ranked.length)return null;
 const points=[{x:enemy.x,y:enemy.y}];
 // Sample reachable positions across the field, including exact melee arcs.
 const radii=new Set([...Array.from({length:Math.floor(preferred/36)},(_,i)=>(i+1)*36),preferred,limit*.25,limit*.5,limit*.75,limit]);
 for(const r of radii)for(let i=0;i<20;i++){
  const a=i*Math.PI/10;points.push(clamp({x:enemy.x+Math.cos(a)*r,y:enemy.y+Math.sin(a)*r},bounds));
 }
 for(const {p} of ranked)for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  for(const r of [55,59])points.push(clamp({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r},bounds));
 }
 const legal=points.filter(p=>dist(enemy,p)<=limit+1e-7&&clear(p,blockers));
 // Prefer routes that don't run through other bodies; if boxed in, a legal
 // landing is more important than remaining trapped forever.
 const routes=legal.filter(p=>blockers.every(b=>segmentGap(enemy,p,b)>=Math.min(30,dist(enemy,b))));
 const options=routes.length?routes:legal;
 if(!options.length)return {pos:{x:enemy.x,y:enemy.y},target:ranked[0].p,attack:false,mode:'hold',limit};
 const spacing=p=>allies.reduce((sum,a)=>sum+Math.max(0,role.spacing-dist(p,a)),0);
 const retreat=role.evade&&enemy.hp/enemy.maxHp<.40&&nearest(enemy)<90&&!enemy.bbArenaLastEvade;
 if(retreat){
  const p=options.map(pos=>({pos,score:nearest(pos)-spacing(pos)*.6-dist(enemy,pos)*.14})).sort((a,b)=>b.score-a.score)[0].pos;
  if(nearest(p)>nearest(enemy)+45)return {pos:p,target:ranked[0].p,attack:false,mode:'evade',limit};
 }
 let best=null;
 for(const {p:target,score:targetScore} of ranked){
  for(const pos of options){
   const distance=dist(pos,target),attack=distance<=REACH;
   const contacts=players.filter(t=>dist(pos,t)<=REACH).length;
   const links=allies.filter(a=>dist(pos,a)<=62).length;
   // Prefer opposite-side approaches, not a conga line behind allies.
   const flank=allies.length?allies.reduce((sum,a)=>{
    const ax=a.x-target.x,ay=a.y-target.y,bx=pos.x-target.x,by=pos.y-target.y;
    return sum-(ax*bx+ay*by)/Math.max(1,Math.hypot(ax,ay)*Math.hypot(bx,by));
   },0)/allies.length:0;
   const score=(attack?245:0)-Math.max(0,distance-REACH)*1.25-targetScore*.35
     -spacing(pos)*1.55-dist(enemy,pos)*.12-Math.max(0,dist(enemy,pos)-preferred)*.06+flank*role.flank
     +(attack?Math.max(0,contacts-1)*role.cluster+links*role.combo:0);
   if(!best||score>best.score)best={pos,target,attack,score,limit,mode:attack?role.name:'advance'};
  }
 }
 return best;
}
window.BlazingArenaTactics=Object.freeze({GAP,REACH,ROLES,settle,plan});
})();
