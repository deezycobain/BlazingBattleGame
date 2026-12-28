import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const {maps}=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v6-preview/manifest.json','utf8'));
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('runtime/combat/arena-encounters.js','utf8'),sandbox);
const director=sandbox.window.BlazingArenaEncounters;
for(const map of maps){
  const art=fs.readFileSync('assets/maps/experiments/'+map.file);
  assert.equal(art.readUInt16BE(0),0xffd8,map.id+' native JPEG signature');
  for(const b of [map.walkBounds,map.wide.walkBounds])for(let seed=0;seed<150;seed++){
    const state={pairs:Array.from({length:3},()=>({units:[{hp:1}]}))};
    director.begin(state,director.generate({seed,mapId:map.id,forceWaves:3}),b);
    for(let i=0;i<3;i++){
      const actors=[...state.pairs,...state.enemies];
      assert.ok(actors.every(a=>a.x>=b.left&&a.x<=b.right&&a.y>=b.top&&a.y<=b.bottom),map.id+' bounds');
      for(let j=0;j<actors.length;j++)for(let k=j+1;k<actors.length;k++)assert.ok(Math.hypot(actors[j].x-actors[k].x,actors[j].y-actors[k].y)>=65.99,map.id+' separation');
      state.enemies.forEach(e=>e.hp=0);
      if(i<2)assert.ok(director.advance(state,b));
    }
  }
}
console.log('Five provisional maps: 1,500 seeded encounter plans / 4,500 waves pass');
