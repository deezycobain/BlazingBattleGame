import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const {maps}=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v6-preview/manifest.json','utf8'));
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('runtime/combat/arena-encounters.js','utf8'),sandbox);
const director=sandbox.window.BlazingArenaEncounters;
for(const map of maps){
  const art=fs.readFileSync('assets/maps/experiments/'+map.file);
  assert.equal(art.toString('ascii',0,4),'RIFF',map.id+' RIFF signature');
  assert.equal(art.toString('ascii',8,12),'WEBP',map.id+' WebP signature');
  assert.equal(art.toString('ascii',12,16),'VP8L',map.id+' lossless WebP');
  assert.equal(art[20],0x2f,map.id+' VP8L magic');
  const size=art.readUInt32LE(21);
  assert.equal((size&0x3fff)+1,map.width,map.id+' decoded header width');
  assert.equal(((size>>>14)&0x3fff)+1,map.height,map.id+' decoded header height');
  assert.ok(map.width>=1850&&map.height>=790&&map.width/map.height>=2.27&&map.width/map.height<=2.37,map.id+' native preview size');
  assert.equal(map.wide.file,map.file);
  assert.ok(map.walkBounds.bottom-map.walkBounds.top>=150);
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
console.log('Five revised native lossless maps: 1,500 seeded encounter plans / 4,500 waves pass');

