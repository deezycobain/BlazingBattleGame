import assert from 'node:assert/strict';
export async function assertItachiUltimate(page){
 const result=await page.evaluate(async()=>{
  const s=globalThis.eval('S'),front=globalThis.eval('front'),bounds=globalThis.eval('BATTLE_BOUNDS');
  const pair=s.pairs.find(p=>front(p)?.name==='Itachi'),template=s.enemies.find(e=>e.hp>0);
  if(!pair||!template)throw Error('Missing Itachi encounter');
  const u=front(pair),oldPairs=s.pairs,oldEnemies=s.enemies,oldPositions=oldPairs.map(p=>[p,p.x,p.y]);
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const make=(x,y)=>({...template,x,y,hp:1000,maxHp:1000,defense:0,gauge:-100000,statusEffects:{}});
  const x=bounds.left+65,y=(bounds.top+bounds.bottom)/2;
  const primary=make(x+60,y),splash=make(x+140,y),far=make(x+245,y);
  const impacts=[];
  for(const [name,enemy] of [['primary',primary],['splash',splash],['outside',far]]){
   let hp=enemy.hp;
   Object.defineProperty(enemy,'hp',{enumerable:true,get:()=>hp,set(value){
    if(value!==hp)impacts.push(name);
    hp=value;
   }});
  }
  const C=window.BlazingChakra,R=window.BlazingCombatRuntime,spec=C.ability(u,'ultimate');
  const waitSettled=async token=>{
   const until=performance.now()+9500;
   while(s.bbChakraTurn||globalThis.eval('ACTIVE_ACTION_TOKEN')===token||s.anim){if(performance.now()>until)throw Error('Ultimate did not settle');await sleep(40)}
  };
  try{
   s.pairs=[pair];s.enemies=[primary,splash,far];pair.x=x;pair.y=y;pair.gauge=-100000;
   u.chakra=8;u.rotation=0;s.phase='player';s.ready={kind:'pair',ref:pair};s.action='normal';s.anim=null;s.bbUltimateArmed=false;
   globalThis.eval('updateUI')();window.BlazingBattleDock.sync();document.getElementById('normal').click();window.BlazingBattleDock.sync();
   const seat=[...document.querySelectorAll('#bbBattleDock .bb-dock-unit')].find(el=>el._bbPair===pair);
   if(!seat||seat.disabled)throw Error('Itachi portrait unavailable');
   seat.click();const regular={action:s.action,ultimate:!!s.bbUltimateArmed,chakra:u.chakra};
   seat.click();window.BlazingBattleDock.sync();const armed={action:s.action,ultimate:!!s.bbUltimateArmed,chakra:u.chakra,preview:[...seat.querySelectorAll('.bb-chakra-art-slot[data-spend]')].length,selected:seat.hasAttribute('data-bb-ultimate-selected')};
   seat.click();const deselected={action:s.action,ultimate:!!s.bbUltimateArmed,chakra:u.chakra};
   seat.click();seat.click();window.BlazingBattleDock.sync();
   const proxy=globalThis.eval('attackProxy')(u);
   const marks=[primary,splash,far].map(e=>globalThis.eval('previewHits')(pair,proxy,e));
   const paths=[...Array.from({length:6},(_,i)=>'vfx/ultimate/amaterasu/atlas-'+i+'.webp'),...Array.from({length:3},(_,i)=>'sprites/runtime/ultimate/amaterasu/atlas-'+i+'.webp'),...Array.from({length:3},(_,i)=>'vfx/ultimate/amaterasu-blown/atlas-'+i+'.webp')];
   const images=await Promise.all(paths.map(async path=>{const im=new Image();im.src='assets/characters/itachi/'+path;await im.decode();return [im.naturalWidth,im.naturalHeight]}));
   globalThis.eval('resolvePlayer')();const token=globalThis.eval('ACTIVE_ACTION_TOKEN'),committed=u.chakra;
   const pose=s.anim?.attackPose?.[u.name],body={kind:pose?.kind,duration:pose?.duration,frameMs:pose?.frameMs};
   const fx=s.floaters.find(f=>f.kind==='bbItachiUltimate');
   if(!fx)throw Error('Missing authored cast');

   if(!window.BlazingBattlePause.pause())throw Error('Failed to pause ultimate');
   await sleep(5000);
   const paused={hp:[primary.hp,splash.hp,far.hp],chakra:u.chakra,token:globalThis.eval('ACTIVE_ACTION_TOKEN'),impacts:impacts.length};
   window.BlazingBattlePause.resume();
   // A delayed browser frame can cover both thresholds. Record HP writes in
   // the fixtures to verify their actual order, even when they share a frame.
   await new Promise((resolve,reject)=>{
    const deadline=performance.now()+4000;
    const probe=()=>{if(primary.hp<1000)return resolve();if(performance.now()>deadline)return reject(Error('Primary failed to ignite'));requestAnimationFrame(probe)};
    requestAnimationFrame(probe);
   });
   const geometry=[primary,splash].map(e=>window.BlazingUltimate.engulfGeometry(e));
   await waitSettled(token);
   const settled={hp:[primary.hp,splash.hp,far.hp],burn:[primary,splash,far].map(e=>R.getStatus(e,'burn')?.turns||0),chakra:u.chakra,phase:s.phase,armed:!!s.bbUltimateArmed};
   const damage=[R.computeScaledDamage(u.attack,spec.damage_multiplier),R.computeScaledDamage(u.attack,spec.splash_multiplier)];
   await sleep(500);
   const later=[primary.hp,splash.hp,far.hp],impactOrder=impacts.slice();
   // Exercise the real enemy turn driver with a lethal burn, not just the isolated status helper.
   splash.hp=1;s.phase='cpu';s.ready={kind:'enemy',ref:splash};globalThis.eval('cpuTurn')();
   const lethal={hp:splash.hp,burn:R.getStatus(splash,'burn')?.turns||0};
   await waitSettled(globalThis.eval('ACTIVE_ACTION_TOKEN'));
   return {regular,armed,deselected,marks,token,committed,paused,settled,damage,later,lethal,body,images,impactOrder,stagger:fx.timing.stagger(1),geometry};
  }finally{
   window.BlazingBattlePause.resume();globalThis.eval('invalidateActions')();
   s.pairs=oldPairs;s.enemies=oldEnemies;for(const [p,x,y] of oldPositions){p.x=x;p.y=y;p.gauge=-100000}
   for(const e of oldEnemies)e.gauge=-100000;
   s.anim=null;s.ready=null;s.bbChakraTurn=null;s.phase='charge';s.action='normal';s.bbUltimateArmed=false;
  }
 });
 assert.deepEqual(result.regular,{action:'jutsu',ultimate:false,chakra:8});
 assert.deepEqual(result.armed,{action:'jutsu',ultimate:true,chakra:8,preview:4,selected:true});
 assert.deepEqual(result.deselected,{action:'normal',ultimate:false,chakra:8});
 assert.deepEqual(result.marks,[true,true,false]);
 assert.equal(result.committed,0);
 assert.deepEqual(result.body,{kind:'amaterasu_cast',duration:2200,frameMs:1000/30});
 assert.deepEqual(result.images,[...Array.from({length:6},()=>[1280,1024]),...Array.from({length:3},()=>[2560,512]),[2304,288],[2304,288],[2304,144]]);
 assert.equal(result.stagger,130,'authored gap between primary and splash');
 assert.deepEqual(result.impactOrder,['primary','splash'],'commit primary damage before splash, once per target');
 assert.ok(result.geometry.every(g=>g.measured&&g.height>0&&g.width>0),'actual enemy body geometry must feed engulf');
 assert.deepEqual(result.paused,{hp:[1000,1000,1000],chakra:0,token:result.token,impacts:0});
 assert.deepEqual(result.settled,{hp:[1000-result.damage[0],1000-result.damage[1],1000],burn:[3,3,0],chakra:1,phase:'charge',armed:false});
 assert.deepEqual(result.later,result.settled.hp);
 assert.equal(result.lethal.hp,0);
 console.log('Itachi ultimate browser PASS: real portrait cycling, matching target preview, 8 cost, pause-resume, exact primary/splash, three-turn burn and lethal enemy tick.');
}

