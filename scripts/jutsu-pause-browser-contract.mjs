import assert from 'node:assert/strict';

// Run real resolvePlayer + actual chakra ledger, not an isolated VFX callback.
// Stage two living targets regardless of encounter RNG; only the first is in range.
export async function assertPausedJutsu(page,name,{viaPortrait=false,charge=null}={}){
 const result=await page.evaluate(async ({name,viaPortrait,charge})=>{
  const s=globalThis.eval('S'),front=globalThis.eval('front'),bounds=globalThis.eval('BATTLE_BOUNDS');
  const pair=s.pairs.find(p=>front(p)?.name===name);
  const template=s.enemies.find(e=>e.hp>0);
  if(!pair||!template)throw Error('Missing actor or encounter: '+name);
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const oldPairs=s.pairs,oldEnemies=s.enemies;
  const oldPositions=oldPairs.map(p=>[p,p.x,p.y]);
  const u=front(pair),cost=window.BlazingChakra.cost(u);
  const ability=globalThis.eval('canonicalUnit')(name).abilities.jutsu;
  const initial=charge??u.maxChakra;
  const makeEnemy=(x,y)=>({...template,x,y,hp:50000,maxHp:50000,gauge:-100000,defense:0,statusEffects:{}});
  const primary=makeEnemy(bounds.left+(bounds.right-bounds.left)*.36+65,(bounds.top+bounds.bottom)/2);
  const secondary=makeEnemy(bounds.right-25,bounds.bottom-15);
  try{
   s.pairs=[pair];s.enemies=[primary,secondary];
   pair.x=primary.x-65;pair.y=primary.y;pair.gauge=-100000;
   u.chakra=initial;u.rotation=0;
   s.phase='player';s.ready={kind:'pair',ref:pair};s.action=viaPortrait?'normal':'jutsu';s.anim=null;
   if(viaPortrait){
    // Exercise the actual arena portrait's click handler, not a forced Jutsu mode.
    globalThis.eval('updateUI')();
    window.BlazingBattleDock.sync();
    document.getElementById('normal').click();
    window.BlazingBattleDock.sync();
    const seat=[...document.querySelectorAll('#bbBattleDock .bb-dock-unit')].find(el=>el._bbPair===pair);
    if(!seat||seat.disabled)throw Error('Itachi portrait unavailable at '+initial+' Chakra');
    seat.click();
    if(s.action!=='jutsu')throw Error('Itachi portrait did not arm Fireball at '+initial+' Chakra');
   }
   const proxy=globalThis.eval('attackProxy')(u);
   const eligible=s.enemies.filter(e=>globalThis.eval('hits')(pair,proxy,e));
   if(!eligible.includes(primary))throw Error('Fixture primary outside attack field: '+name);
   if(name==='Itachi'&&eligible.includes(secondary))throw Error('Fixture secondary inside attack field');
   const expected=window.BlazingCombatRuntime.mitigatedDamage(u.jutsuDamage,primary.defense).damage;
   globalThis.eval('resolvePlayer')();
   const token=globalThis.eval('ACTIVE_ACTION_TOKEN');
   const committed=u.chakra;
   // Pause before the first impact, beyond the old watchdog deadline.
   if(!window.BlazingBattlePause.pause())throw Error('Failed to pause');
   await sleep(5000);
   const paused={hp:primary.hp,secondary:secondary.hp,chakra:u.chakra,phase:s.phase,token:globalThis.eval('ACTIVE_ACTION_TOKEN')};
   window.BlazingBattlePause.resume();
   const until=performance.now()+9000;
   while(s.bbChakraTurn||globalThis.eval('ACTIVE_ACTION_TOKEN')===token||s.anim){
    if(performance.now()>until)throw Error('Cast did not settle: '+name);
    await sleep(40);
   }
   const settled={hp:primary.hp,secondary:secondary.hp,chakra:u.chakra,phase:s.phase};
   await sleep(650);
   return {ability:ability.id,expected,initial,capacity:u.maxChakra,cost,committed,paused,settled,token,
    later:{hp:primary.hp,secondary:secondary.hp,chakra:u.chakra},closed:!s.bbChakraTurn&&!s.anim};
  }finally{
   window.BlazingBattlePause.resume();
   globalThis.eval('invalidateActions')();
   s.pairs=oldPairs;s.enemies=oldEnemies;
   for(const [p,x,y] of oldPositions){p.x=x;p.y=y;p.gauge=-100000}
   for(const e of oldEnemies)e.gauge=-100000;
   s.anim=null;s.ready=null;s.bbChakraTurn=null;s.phase='charge';s.action='normal';
  }
 },{name,viaPortrait,charge});
 if(name==='Itachi')assert.equal(result.ability,'fireball_jutsu','current Itachi Jutsu');
 assert.equal(result.committed,result.initial-result.cost,name+' exact chakra spend');
 assert.deepEqual(result.paused,{hp:50000,secondary:50000,chakra:result.committed,phase:'resolve',token:result.token},name+' five-second pause must freeze action');
 assert.deepEqual(result.settled,{hp:50000-result.expected,secondary:50000,chakra:Math.min(result.capacity,result.committed+1),phase:'charge'},name+' exact damage, one chakra gain, completed turn');
 assert.deepEqual(result.later,{hp:result.settled.hp,secondary:50000,chakra:result.settled.chakra},name+' no late or duplicate damage');
 assert.ok(result.closed,name+' turn retired');
 console.log('Jutsu pause PASS:',name,JSON.stringify(result));
}
