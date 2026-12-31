import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
let clock=0;
class Image {
  complete=true;naturalWidth=512;naturalHeight=512;
  async decode(){}
}
const box={window:{},Image,performance:{now:()=>clock}};
vm.createContext(box);
for(const path of ['runtime/modes/basic-enemy-sprites.js','runtime/combat/arena-encounters.js','runtime/combat/arena-tactics.js'])vm.runInContext(fs.readFileSync(path,'utf8'),box);
const sprites=box.window.BlazingBasicEnemySprites,encounters=box.window.BlazingArenaEncounters,tactics=box.window.BlazingArenaTactics;
for(const [id,counts,ms,scale] of [['ashbound',[4,6,6,3],[145,90,85,100],1],['cinder_brute',[4,4,6,4],[250,200,130,100],1.18]]){
 const root='assets/characters/'+id;
 const data=JSON.parse(fs.readFileSync(root+'/data/unit.json'));
 assert.equal(data.element,'Fire');assert.equal(data.rarity,'Common');assert.equal(data.role,'playable');
 assert.equal(data.animation_standard.canvas.anchor_y,461);
 const numbered=data.display_name+' 7';
 assert.equal(sprites.resolve(numbered).id,id);
 await sprites.prepareMany([id]);
 for(const [i,action] of ['idle','run','attack','recoil'].entries()){
  const frames=sprites.fixedFrames(id,action);assert.equal(frames.length,counts[i]);
  for(const [j,img] of frames.entries()){
   assert.ok(fs.existsSync(img.src),img.src);
   clock=j*ms[i];
   const draws=[],ctx={drawImage(...args){draws.push(args)}};
   const options=action==='run'?{moving:true}:action==='attack'?{attackState:{start:0,frameMs:ms[i]}}:action==='recoil'?{hitState:{kind:'hit',start:0,duration:counts[i]*ms[i]}}:{};
   assert.equal(sprites.draw(ctx,numbered,options),true);
   assert.equal(draws[0][0],img);
   const [,x,y,w,h]=draws[0];assert.equal(w,h);assert.equal(x,-h/2);assert.ok(Math.abs(y+h*461/512-12)<1e-9);assert.ok(Math.abs(h-62*1.12*scale)<1e-9);
  }
 }
 const koFrames=[];
 for(const elapsed of [0,180,420]){
  clock=ms[0]+elapsed;
  assert.equal(sprites.draw({drawImage(frame){koFrames.push(frame)}},numbered,{
   moving:true,attackState:{start:0},hitState:{kind:'ko',start:ms[0],duration:600}
  }),true);
 }
 assert.ok(koFrames.every(frame=>frame===sprites.fixedFrames(id,'idle')[1]),'hold one registered KO pose');
 assert.ok(fs.existsSync(root+'/card-art.webp'));
}
assert.ok(tactics.ROLES.cinder_brute.move<tactics.ROLES.ashbound.move);
let mixed=0;
for(let seed=0;seed<200;seed++)for(const wave of encounters.generate({mapId:'ashline',seed}).waves){
 if(wave.ids.includes('cinder_brute')){
  const slot=wave.slots[wave.ids.indexOf('cinder_brute')];assert.equal(slot[0],Math.min(...wave.slots.map(p=>p[0])));
  if(wave.ids.includes('ashbound'))mixed++;
 }
}
assert.ok(mixed>0);
console.log('Common Fire PASS: exact frame paths, authored idle/move/attack/recoil cadence, fixed feet pivots, both mixed enemy types, slower Brute and frontline placement.');
