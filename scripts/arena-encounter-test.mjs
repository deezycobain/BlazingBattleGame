import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const sandbox={window:{}};vm.createContext(sandbox);
for(const path of ['runtime/combat/arena-encounters.js','runtime/combat/enemy-tactics.js','runtime/combat/combat-loop-runtime.js'])vm.runInContext(await fs.readFile(path,'utf8'),sandbox);
const A=sandbox.window.BlazingArenaEncounters,T=sandbox.window.BlazingEnemyTactics,L=sandbox.window.BlazingCombatLoop;
const counts=new Set(),waveCounts=new Set(),types=new Set(),formations=new Set();
let plans=0;
for(const mapId of Object.keys(A.MAP_POOLS))for(let seed=0;seed<150;seed++){
 const plan=A.generate({seed,mapId});assert.equal(JSON.stringify(plan),JSON.stringify(A.generate({seed,mapId})));
 plans++;waveCounts.add(plan.waves.length);assert.ok(new Set(plan.waves.flatMap(w=>w.ids)).size<=4);
 const occupied=[{x:640+seed%180,y:320},{x:680,y:440},{x:810,y:390}];
 let previousCount=0;const names=new Set();
 plan.waves.forEach((wave,i)=>{
  counts.add(wave.ids.length);formations.add(wave.formation);assert.notEqual(wave.ids.length,previousCount);previousCount=wave.ids.length;
  const spawned=A.spawn(plan,i,occupied);
  for(const e of spawned){
   assert.ok(e.x>=55&&e.x<=905&&e.y>=300&&e.y<=487);assert.ok(e.hp>0&&e.hp<=100&&e.gauge===0);
   assert.ok(!names.has(e.name));names.add(e.name);types.add(e.bbBasicEnemyId);
   assert.ok(T.profile(e),'all native enemies have a tactical profile');
   assert.ok([...occupied,...spawned.filter(other=>other!==e)].every(p=>Math.hypot(e.x-p.x,e.y-p.y)>=66-1e-8),'avoid player/enemy spawn overlaps');
  }
 });
}
assert.deepEqual([...counts].sort(),[2,3,4]);assert.deepEqual([...waveCounts].sort(),[1,2,3]);assert.equal(types.size,6);assert.equal(formations.size,9);
const plan=A.generate({seed:'wave lifecycle',mapId:'crimson-beast-domain',forceWaves:3});
const state={bbRunMode:'landscape',pairs:[{x:260,y:350,gauge:48,active:0,units:[{name:'Hero',hp:45,maxHp:100,chakra:4}]}],phase:'resolve'};
A.begin(state,plan);
const team=JSON.stringify(state.pairs);assert.equal(A.advance(state),false,'living enemies cannot be skipped');
for(let i=0;i<3;i++){
 state.enemies.forEach(e=>e.hp=0);
 assert.equal(A.hasNext(state),i<2);assert.equal(L.outcome(state),i<2?'ongoing':'victory');
 if(i<2)assert.equal(L.phase(state).label,'WAVE CLEAR');
 assert.equal(A.advance(state),i<2);
 assert.equal(JSON.stringify(state.pairs),team,'HP/chakra/positions/initiative carry forward');
 assert.equal(state.bbArenaEncounter.index,Math.min(i+1,2));
 if(i<2)assert.ok(state.enemies.every(e=>e.hp>0&&e.gauge===0));
}
A.begin(state,plan);assert.equal(state.bbArenaEncounter.index,0);state.enemies.forEach(e=>e.hp=0);state.pairs[0].units[0].hp=0;assert.equal(A.advance(state),false,'defeat cannot spawn reinforcements');
assert.equal(L.outcome(state),'defeat');
const entry=await fs.readFile('scripts/arena-encounter-entry.mjs','utf8');
assert.ok(entry.includes('await bbArenaPrepare(S)')&&entry.includes('if(window.BlazingArenaEncounters.hasNext(S)||')&&entry.includes('if(!aliveEnemies().length&&bbArenaAdvanceWave())return'));
console.log('Arena encounters PASS: '+plans+' seeded map plans; 2–4 enemies, 1–3 waves, 6 types, 9 formations; collision-safe placement, wave-only outcome, carryover, reset, defeat and role profiles.');
