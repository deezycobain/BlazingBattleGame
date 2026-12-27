/* Road targeting roles. Pure scoring; no DOM, saves, damage, or turn changes.
   Road uses shared HP, so don't pretend one front unit is near death. */
(()=>{
'use strict';
const ROLES=Object.freeze({
 ashbound:{name:'mobile melee',distance:.7,cluster:12,hits:90,support:40},
 cinder_brute:{name:'heavy bruiser',distance:1.4,cluster:36,hits:110,support:35},
 road_rookie:{name:'vanguard',distance:1.28,cluster:0,hits:92,support:30},
 blond_rookie:{name:'formation fighter',distance:.85,cluster:12,hits:85,support:60},
 masked_scout:{name:'formation scout',distance:.6,cluster:18,hits:75,support:76},
 rogue_kunoichi:{name:'sweeper',distance:.46,cluster:58,hits:125,support:32},
 purple_scarf_kunoichi:{name:'skirmisher',distance:.65,cluster:-30,hits:85,support:20},
 mist_rogue:{name:'flanker',distance:.55,cluster:-38,hits:72,support:25}
});
const blend=(a,b,t)=>a+(b-a)*t;
function profile(enemy){
 const role=ROLES[enemy?.bbBasicEnemyId];
 const stage=enemy?.bbArenaStage??enemy?.bbRoadStage;
 if(!role||enemy.boss||!Number.isFinite(stage))return null;
 // Stage 1 favors nearby opponents; stages 2-6 gradually unlock tactics.
 const t=Math.min(1,Math.max(0,(stage-1)/5));
 return {name:role.name,distance:blend(1.35,role.distance,t),cluster:blend(0,role.cluster,t),
   hits:blend(92,role.hits,t),support:blend(38,role.support,t),jitter:blend(12,4,t)};
}
function targetScore(p,distance,cluster,jitter){
 return distance*p.distance-cluster*p.cluster+jitter*p.jitter;
}
function approachScore(p,{hitCount,comboSupport,movement,targetDistance,isolateCount=0,targetHit=false,jitter=0}){
 // Do not prefer a formation or cluster that fails to hit the intended target.
 return hitCount*p.hits+comboSupport*p.support-movement*.12-targetDistance*.16+
   (targetHit?48:0)+(p.cluster<0?-Math.max(0,isolateCount)*Math.abs(p.cluster)*.35:0)+jitter*p.jitter;
}
function rank(candidates,score){
 // One evaluation per candidate, with a stable tie-breaker.
 return candidates.map((target,index)=>({target,index,score:score(target)}))
   .sort((a,b)=>a.score-b.score||a.index-b.index).map(entry=>entry.target);
}
window.BlazingEnemyTactics=Object.freeze({profile,targetScore,approachScore,rank});
})();
