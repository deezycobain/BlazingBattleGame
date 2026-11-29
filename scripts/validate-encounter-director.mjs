import fs from 'node:fs/promises';import vm from 'node:vm';import assert from 'node:assert/strict';
const window={BLAZING_UNIT_DATA:{anubis:JSON.parse(await fs.readFile('assets/characters/anubis/data/unit.json','utf8'))}};
const box=vm.createContext({window});
for(const f of ['blazing-road-content','encounter-director'])vm.runInContext(await fs.readFile('runtime/modes/'+f+'.js','utf8'),box);
const C=window.BlazingRoadContent,D=window.BlazingEncounterDirector;
for(const map of C.MAPS)for(const composition of ['regular','boss','mixed'])for(let seed=0;seed<80;seed++){
 const count=2+seed%5,opts={map,composition,seed,stage:1+seed%10,count},a=D.generate(opts),b=D.generate(opts);
 assert.equal(JSON.stringify(a),JSON.stringify(b));assert.equal(a.enemies.filter(e=>e.boss).length,composition==='regular'?0:1);
 assert.equal(a.enemies.filter(e=>!e.boss).length,composition==='boss'?0:count);assert.ok(a.spent<=a.budget+1e-8);
 const cfg=C.stageConfig(opts.stage,{encounter:a});assert.equal(cfg.enemies.length,a.enemies.length);
 for(const e of a.enemies){assert.ok(C.isWalkablePoint(map,e,{padding:28}));for(const other of a.enemies)if(e!==other)assert.ok(Math.hypot(e.x-other.x,e.y-other.y)>=48)}
}
assert.throws(()=>D.generate({map:C.MAPS[0],seed:1,count:1}));assert.throws(()=>D.generate({map:C.MAPS[0],seed:1,budget:.1}));assert.throws(()=>D.generate({map:C.MAPS[0],seed:1,composition:'mixed',bossId:'missing'}));
assert.throws(()=>D.generate({map:C.MAPS[0],seed:1,composition:'regular',pool:[{id:'road_rookie',weight:1,threat:1,maps:['elsewhere']}]}));
const restrict=D.generate({map:C.MAPS[0],seed:1,composition:'regular',pool:[{id:'road_rookie',weight:1,threat:1,maps:[C.MAPS[0].key]}]});assert.ok(restrict.enemies.every(e=>e.id==='road_rookie'));
console.log('Encounter Director PASS: 1200 seeded map/composition cases, budgets, map pools, counts, one boss, terrain clearance, spawn separation, invalid configurations.');

const store=new Map();window.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
vm.runInContext(await fs.readFile('runtime/modes/blazing-road-run.js','utf8'),box);
const R=window.BlazingRoadRun;const run=R.createRun([{name:'Itachi',maxHp:80,hp:40,maxChakra:8,chakra:3}],{runId:'attempt-test'});
run.encounters={1:D.generate({map:C.MAPS[0],seed:'attempt-test:1'})};R.saveRun(run);
const saved=JSON.stringify(run.encounters);assert.equal(JSON.stringify(R.loadRun().encounters),saved);
assert.equal(JSON.stringify(R.advanceStage(R.loadRun()).encounters),saved);
assert.equal(R.loadRun().fighters[0].hp,40);assert.equal(R.loadRun().fighters[0].chakra,3);
console.log('Encounter persistence PASS: refresh/advance retain exact config and existing fighter resources.');

const config=JSON.parse(await fs.readFile('config/encounter-director.json','utf8')).road.defaults;
assert.deepEqual(config.compositionWeights,{regular:65,mixed:25,boss:10});
const counts={regular:0,mixed:0,boss:0};
for(let i=0;i<10000;i++){
 const opts={...config,seed:'normal-attempt-'+i+':1',stage:1,map:C.MAPS[0]},e=D.generate(opts);counts[e.composition]++;
 assert.equal(JSON.stringify(e),JSON.stringify(D.generate(opts)));
 if(e.composition==='mixed'){assert.equal(e.enemies.length,3);assert.ok(e.enemies.find(u=>u.boss).stats.hp<=55);assert.ok(e.spent<7)}
 if(e.composition==='boss')assert.equal(e.enemies.length,1);
 assert.ok(e.enemies.every(u=>Object.values(u.stats).every(v=>v>=1&&v<=100)));
}
for(const [type,expected] of Object.entries({regular:.65,mixed:.25,boss:.10}))assert.ok(Math.abs(counts[type]/10000-expected)<.025,JSON.stringify(counts));
assert.throws(()=>D.generate({seed:1,map:C.MAPS[0],compositionWeights:{regular:0,boss:0}}));
console.log('Normal weighted gameplay PASS: '+JSON.stringify(counts)+' / 10000 new attempts; deterministic 65/25/10 distribution and early-stage caps.');
