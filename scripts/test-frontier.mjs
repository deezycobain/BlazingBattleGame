import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('frontier-lab/world.js','utf8'),ctx);
const {maps,free,route,canOccupy,cameraAxis}=ctx,all=maps();
for(const m of Object.values(all)){
 for(const e of m.exits){assert(all[e.to]);assert(canOccupy(all[e.to],...e.spawn));assert(!all[e.to].exits.some(p=>p.x===Math.floor(e.spawn[0])&&p.y===Math.floor(e.spawn[1])))}
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
  assert.equal(canOccupy(m,x+.5,y+.5),free(m,x+.5,y+.5));
  if(!free(m,x+.5,y+.5))continue;
  const p=route(m,12.5,12.5,x+.5,y+.5);let prev=[12.5,12.5];
  for(const point of p){assert(canOccupy(m,...point));assert.equal(Math.abs(point[0]-prev[0])+Math.abs(point[1]-prev[1]),1);prev=point}
 }
}
for(const bad of [NaN,Infinity,undefined,null,'12'])assert(!canOccupy(all.sanctuary,bad,12));
assert.equal(route(all.sanctuary,12.5,21.5,12.5,.5).length,21);
assert.equal(route(all.sanctuary,12.5,12.5,4.5,4.5).length,0);
assert.equal(cameraAxis(100,200,400),0);
console.log('Frontier logic PASS: all tile centers, paths, reciprocal spawns, radius and invalid save coordinates.');
