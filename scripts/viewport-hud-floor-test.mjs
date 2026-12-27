import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync('runtime/rendering/experiments/ironveil-layered.js','utf8');
const floor=src.slice(src.indexOf('  function floorForSpan('),src.indexOf('  function encounterBounds()'));
assert.ok(floor.includes('const hudTop='));
const context={width:960,height:540,preferFullWidth:true,nativePanorama:()=>false,flatMaster:null,
  wideArt:()=>true,cinematic:null,selectedMap:{id:'ironveil'},masterURL:'present',
  walkBounds:{left:30,right:930,top:235,bottom:516},floatingCamera:true,
  previousScale:0,fieldHeight:0,previousVisibleTop:-1,window:{BlazingViewport:{safeBottom:0}}};
vm.createContext(context);vm.runInContext(floor,context);
const f=(scale,h,anchor=true)=>context.floorForSpan(960,scale,h,anchor);
for(const [w,h,safe] of [[844,390,0],[932,430,21],[1200,540,8],[750,320,10]]){
 context.window.BlazingViewport.safeBottom=safe;
 const scale=Math.max(w/960,h/540),bounds=f(scale,h);
 assert.ok(bounds.bottom<=540-(69+Math.max(6,safe))/scale+1e-6,'HUD strip remains outside playable floor');
 assert.ok(bounds.bottom-bounds.top>=52);
 vm.runInContext(fs.readFileSync('runtime/combat/arena-encounters.js','utf8'),context);
 for(let seed=1;seed<=50;seed++){
  const director=context.window.BlazingArenaEncounters,plan=director.generate({seed,mapId:'ironveil'});
  const state={pairs:[{},{},{}]};director.begin(state,plan,bounds);
  for(const p of [...state.pairs,...state.enemies])assert.ok(p.y<=bounds.bottom&&p.y>=bounds.top);
 }
}
context.floatingCamera=false;assert.equal(f(.8,400).bottom,516,'legacy unchanged');
console.log('HUD floor PASS: four viewport/inset profiles, 200 encounter plans, legacy unaffected.');
