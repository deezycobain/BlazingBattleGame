import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const data=JSON.parse(fs.readFileSync('assets/characters/itachi/data/unit.json','utf8'));
const window={BLAZING_UNIT_DATA:{itachi:data}},context=vm.createContext({window,console,Math});
for(const path of ['runtime/rendering/experiments/arena-cinematic-camera.js','runtime/combat/combat-runtime.js','runtime/combat/chakra-system.js','runtime/combat/itachi-ultimate.js'])vm.runInContext(fs.readFileSync(path,'utf8'),context);
const C=window.BlazingChakra,U=window.BlazingUltimate,R=window.BlazingCombatRuntime;
const unit=C.initialize({name:'Itachi',attack:40,chakra:4,maxChakra:8,hp:74,maxHp:74});
assert.equal(C.ability(unit).id,'fireball_jutsu');assert.equal(C.cost(unit),4);assert.equal(C.cost(unit,'ultimate'),8);
assert.ok(C.available(unit));assert.equal(U.available(unit),false);assert.equal(C.commit(unit,'low','ultimate'),false);assert.equal(unit.chakra,4);
unit.chakra=8;assert.ok(U.available(unit));assert.ok(C.commit(unit,'cast','ultimate'));assert.equal(unit.chakra,0);assert.equal(C.commit(unit,'cast','jutsu'),false);assert.equal(C.complete(unit,'cast'),1);assert.equal(C.complete(unit,'cast'),0);
const spec=U.ability(unit),make=(x,y,hp=200)=>({x,y,hp,maxHp:hp,defense:0});
const primary=make(60,0),splash=make(140,0),far=make(185,0),dead=make(65,0,0),outside=make(0,220);
const selected=U.targets({x:0,y:0},[splash,primary,dead],[far,splash,primary,splash,dead,outside],spec);
assert.equal(selected.length,2);assert.equal(selected[0],primary);assert.equal(selected[1],splash);
assert.equal(U.targets({x:0,y:0},[],[primary],spec).length,0);
assert.equal(U.impact(unit,primary,true,spec).amount,106);assert.equal(U.impact(unit,splash,false,spec).amount,62);
assert.equal(far.hp,200);assert.equal(R.hasStatus(far,'burn'),false);
assert.equal(R.getStatus(primary,'burn').turns,3);
for(let i=0;i<3;i++){const ready={};assert.equal(U.tickBurn(primary,ready).amount,12);assert.equal(U.tickBurn(primary,ready),null);assert.equal(R.getStatus(primary,'burn')?.turns||0,2-i)}
assert.equal(U.tickBurn(primary,{}),null);assert.equal(primary.hp,58);
const survivor=make(0,0,1000);U.impact(unit,survivor,true,spec);const first=U.tickBurn(survivor,{});assert.equal(first.amount,18);U.impact(unit,survivor,false,spec);assert.equal(R.getStatus(survivor,'burn').turns,3,'refresh, not stack');
const last=make(0,0,1000);U.impact(unit,last,true,spec);last.hp=1;assert.ok(U.tickBurn(last,{}).defeated);assert.equal(U.tickBurn(last,{}),null);
const map=JSON.parse(fs.readFileSync('assets/characters/itachi/data/runtime-map.json','utf8'));
assert.equal(map.abilities.fireball_jutsu.slot,'jutsu');assert.equal(map.abilities.amaterasu.slot,'ultimate');
const shot=U.camera({start:0,total:2300,actor:{x:150,y:300},targets:[{x:240,y:310},{x:320,y:310}]},1000,{left:0,width:1000,height:600},false);
assert.ok(shot.zoom>1&&shot.zoom<=1.24);assert.ok(shot.x>=1000/(2*shot.zoom));assert.equal(U.camera({start:0,total:2300},1000,{left:0,width:1000,height:600},true),null);
console.log('Itachi ultimate PASS: distinct costs, one commit/gain, nearest + radius splash, 3 capped burn ticks, refresh, lethal burn, no duplicate turn tick.');

const t=U.timing(3);
assert.equal(t.release,700);assert.equal(t.arrival,1400);assert.equal(t.ignition,120);assert.equal(t.stagger(1),130);assert.equal(t.total,4160);
assert.equal(U.frameAt(-1),null);assert.equal(U.frameAt(2500),null);
for(let i=0;i<120;i++){const f=U.frameAt(i*t.engulf/120);assert.equal(f.index,i);assert.equal(f.page,Math.floor(i/20));assert.equal(f.sx,i%5*256);assert.equal(f.sy,Math.floor(i%20/5)*256)}
const atlas=JSON.parse(fs.readFileSync('assets/characters/itachi/vfx/ultimate/amaterasu/manifest.json'));
for(const p of atlas.paths){const b=fs.readFileSync('assets/characters/itachi/vfx/ultimate/amaterasu/'+p);assert.equal(b.subarray(8,12).toString(),'WEBP')}
console.log('Amaterasu Crossing PASS: 120 nonlooping cells, ground anchor metadata, release/ignition/stagger timing.');

// Test the real generated cast body driver with controlled timeline beats.
const entry=fs.readFileSync('scripts/itachi-ultimate-entry.mjs','utf8');
const castSource=entry.slice(entry.indexOf('function bbItachiAmaterasu(unit'),entry.indexOf('\nfunction bbArenaCrowCast(',entry.indexOf('function bbItachiAmaterasu(unit')));
const hits=[],actor={name:'Itachi'},enemies=[{x:20,y:40,hp:200},{x:50,y:40,hp:200}];
let tick,complete,watchdog,finished=0;
const state={floaters:[],anim:{attackPose:{}}};
const castContext=vm.createContext({window:{BlazingUltimate:{...U,impact:(u,e,p)=>{hits.push([e,p]);return {amount:1}}}},S:state,ACTIVE_ACTION_TOKEN:7,performance:{now:()=>0},armActionWatchdog:(reason,token,ms)=>watchdog=ms,bbArenaCastTimeline:(name,from,target,pose,fx,onTick,onDone)=>{state.anim.attackPose[name]=pose;tick=onTick;complete=onDone},addFloat(){},handleEnemyKO(){},recoil(){},checkVictoryKillshot(){},finishAction(){finished++},actor,enemies,spec});
vm.runInContext(castSource+'\nbbItachiAmaterasu(actor,{x:0,y:40},enemies,spec)',castContext);
assert.equal(state.anim.attackPose.Itachi.kind,'amaterasu_cast');
assert.equal(state.anim.attackPose.Itachi.duration,2200);
assert.equal(watchdog,U.timing(2).total+1800);
tick(1519);assert.equal(hits.length,0);tick(1520);assert.equal(hits.length,1);tick(1520);assert.equal(hits.length,1);tick(1649);assert.equal(hits.length,1);tick(1650);assert.equal(hits.length,2);tick(2200);assert.equal(state.anim.attackPose.Itachi,undefined);assert.equal(tick(4029),false);assert.equal(tick(4030),true);complete();assert.equal(finished,1);
console.log('Authored cast driver PASS: body recovery, staggered impact exactly once, complete 2.5-second engulf, scoped watchdog.');

for(let i=0;i<60;i++){const age=i*1000/30;const f=U.bodyFrameAt(age<700?age:700+(age-700)*1500/1300);assert.equal(f.index,i);assert.equal(f.page,Math.floor(i/20));assert.equal(f.sx,i%10*256);assert.equal(f.sy,Math.floor(i%20/10)*256)}
for(let i=0;i<45;i++){const f=U.blownFrameAt(i*1000/30);assert.equal(f.index,i);assert.equal(f.page,Math.floor(i/18));assert.equal(f.sx,i%9*256);assert.equal(f.sy,Math.floor(i%18/9)*144)}
assert.equal(U.bodyFrameAt(2200),null);assert.equal(U.blownFrameAt(1500),null);
for(const dir of ['assets/characters/itachi/sprites/runtime/ultimate/amaterasu','assets/characters/itachi/vfx/ultimate/amaterasu-blown']){const manifest=JSON.parse(fs.readFileSync(dir+'/manifest.json'));for(const page of manifest.pages){const bytes=fs.readFileSync(dir+'/'+page);assert.equal(bytes.subarray(8,12).toString(),'WEBP')}}
const lethalEnemy={x:80,y:20,hp:1},lethalState={floaters:[],anim:{attackPose:{}}};let lethalTick,lethalDone,lethalHits=0,koCount=0,recoilCount=0,lethalFinish=0;
const lethalContext=vm.createContext({window:{BlazingUltimate:{...U,impact:(u,e)=>{e.hp=0;lethalHits++;return {amount:1}}}},S:lethalState,ACTIVE_ACTION_TOKEN:8,performance:{now:()=>0},armActionWatchdog(){},bbArenaCastTimeline:(name,from,target,pose,fx,onTick,onDone)=>{lethalState.anim.attackPose[name]=pose;lethalTick=onTick;lethalDone=onDone},addFloat(){},handleEnemyKO(){koCount++},recoil(){recoilCount++},checkVictoryKillshot(){},finishAction(){lethalFinish++},actor,lethalEnemy,spec});
vm.runInContext(castSource+'\nbbItachiAmaterasu(actor,{x:0,y:20},[lethalEnemy],spec)',lethalContext);
lethalTick(1520);assert.equal(lethalHits,1);assert.equal(lethalEnemy.hp,0);assert.equal(koCount,0);assert.ok(lethalState.floaters[0].pendingKO.has(lethalEnemy));lethalTick(1820);lethalTick(2120);assert.equal(recoilCount,3);assert.equal(lethalHits,1);assert.equal(koCount,0);assert.equal(lethalTick(3899),false);assert.equal(lethalTick(3900),true);lethalDone();assert.equal(koCount,1);assert.equal(lethalFinish,1);
console.log('Dedicated cast / blown flame PASS: ordered authored atlas cells, exact one-shot damage, repeated recoil, deferred KO at full duration.');
