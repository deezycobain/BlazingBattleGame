import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const art=JSON.parse(fs.readFileSync('assets/ui/combat/chakra-exact-v5/manifest.json','utf8'));
for(const path of Object.values(art)){
 const data=fs.readFileSync(path);
 assert.equal(data.subarray(0,4).toString(),'RIFF');
 assert.equal(data.subarray(8,12).toString(),'WEBP');
}
const window={BLAZING_UNIT_DATA:{}};
const context=vm.createContext({window,matchMedia:()=>({matches:true})});
for(const path of ['runtime/combat/chakra-system.js','runtime/ui/battle/chakra-hud.js']){
 vm.runInContext(fs.readFileSync(path,'utf8'),context);
}
const {level,preview,frameAt}=window.BlazingChakraHud;
const C=window.BlazingChakra;
const expected=['0000','1000','1100','1110','1111','2111','2211','2221','2222'];
for(let value=0;value<=8;value++){
 assert.equal([0,1,2,3].map(index=>level(value,index)).join(''),expected[value]);
 for(let cost=0;cost<=9;cost++){
  const spend=preview(value,cost);
  assert.equal([...spend.values()].reduce((sum,entry)=>sum+entry.blue+entry.crimson,0),cost<=value?cost:0);
  if(cost>value)continue;
  for(let index=0;index<4;index++){
   const start=level(value,index),end=level(value-cost,index);
   assert.equal(spend.get(index)?.crimson||0,Number(start===2&&end<2));
   assert.equal(spend.get(index)?.blue||0,Number(start>0&&end===0));
  }
 }
}
assert.equal(preview(8,-1).size,0);
assert.equal(preview(8,2.5).size,0);
assert.equal(preview(8,Infinity).size,0);
for(let frame=0;frame<48;frame++)for(let rank=0;rank<4;rank++){
 assert.equal(frameAt((frame+.01)*1000/12,rank),(frame+rank*6)%24);
}
for(const cost of [5,6,7,8]){
 const id='cost'+cost;
 window.BLAZING_UNIT_DATA[id]={id,display_name:id,combat:{chakra_max:8},abilities:{jutsu:{cost:3},ultimate:{cost}}};
 for(let value=0;value<=8;value++){
  const actor={unit_id:id,chakra:value,maxChakra:8,hp:100,maxHp:100};
  C.initialize(actor);
  assert.equal(C.cost(actor,'ultimate'),cost);
  assert.equal(C.commit(actor,'invalid','unsupported'),false);
  assert.equal(actor.chakra,value);
  assert.equal(C.available(actor,'ultimate'),value>=cost);
  assert.equal(C.commit(actor,'cast','ultimate'),value>=cost);
  assert.equal(actor.chakra,value>=cost?value-cost:value);
  const events=[];
  const unsubscribe=C.observe(actor,(...change)=>events.push(change));
  const afterCast=actor.chakra;
  assert.equal(C.complete(actor,'turn'),Number(afterCast<8));
  assert.equal(C.complete(actor,'turn'),0);
  assert.deepEqual(events,[[afterCast,Math.min(afterCast+1,8),afterCast===8]]);
  unsubscribe();
 }
}
// Exercise every gain from 0 to 8 and capped overflow through the existing
// completed-turn modifier, including exact pre/post values sent to the HUD.
for(let gain=1;gain<=9;gain++){
 const id='gain'+gain;
 window.BLAZING_UNIT_DATA[id]={id,combat:{chakra_max:8},abilities:{jutsu:{cost:3}},
  passive_perks:[{effect:'chakra_generation',amount:gain-1}]};
 for(let start=0;start<=8;start++){
  const actor={unit_id:id,chakra:start,maxChakra:8};
  const events=[];
  const stop=C.observe(actor,(...change)=>events.push(change));
  assert.equal(C.complete(actor,'turn'),Math.min(8-start,gain));
  assert.deepEqual(events,[[start,Math.min(8,start+gain),start+gain>8]]);
  stop();
 }
}
const full=fs.readFileSync('runtime/ui/battle/battle-dock.js','utf8');
const generator=fs.readFileSync('scripts/arena-premium-hud.mjs','utf8')
 .replace(/^import[^\n]*\n/,'').replace('export function','function');
const arena=vm.createContext({replaceOne:(source,before,after)=>{
 assert.equal(source.split(before).length,2,'unique arena HUD anchor');
 return source.replace(before,()=>after);
}});
vm.runInContext(generator,arena);
new vm.Script(arena.withArenaPremiumHud(full));
console.log('V5 state and spending PASS: 0–8 × costs 5–8, every affordable spend, invalid casts, double-layer previews, frame phase, turn gain and overflow.');
