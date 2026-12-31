import assert from 'node:assert/strict';

export async function assertCombatDepth(page){
 const result=await page.evaluate(()=>{
  const s=globalThis.eval('S'),front=globalThis.eval('front');
  const bounds=globalThis.eval('BATTLE_BOUNDS');
  const center={x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2};
  const [held,ally]=s.pairs;
  const template=s.enemies.find(e=>e.hp>0);
  const copy=(id,name,dy)=>({...template,bbBasicEnemyId:id,name,spriteKey:name,
   x:center.x+10,y:center.y+dy,hp:1000,maxHp:1000});
  const rookie=copy('road_rookie','Road Rookie',-17);
  const brute=copy('cinder_brute','Cinder Brute',18);
  const names=[rookie.name,front(held).name,front(ally).name,brute.name];
  const saved={phase:s.phase,ready:s.ready,action:s.action,pairs:s.pairs,enemies:s.enemies,
   drag:s.drag,dragOrigin:s.dragOrigin,dragUnitName:s.dragUnitName,dragVisual:s.dragVisual,anim:s.anim};
  const positions=[held,ally].map(p=>[p,p.x,p.y]);
  const draw=window.drawUnit,ghost=window.drawPickupGhost;
  if(!ghost)throw Error('Pickup ghost must have its own ground pass');
  let paints=[];
  window.drawUnit=(...args)=>{
   paints.push([args[10]?'shadow':'body',args[6],args[1]]);
   return draw(...args);
  };
  window.drawPickupGhost=(...args)=>{paints.push(['ghost',args[0]]);return ghost(...args)};
  try{
   Object.assign(held,{x:center.x,y:center.y-8});
   Object.assign(ally,{x:center.x+12,y:center.y+8});
   Object.assign(s,{phase:'player',ready:{kind:'pair',ref:held},action:'normal',pairs:[held,ally],
    enemies:[brute,rookie],drag:true,dragOrigin:{x:center.x-75,y:center.y+22},
    dragVisual:{scale:1.06,lift:18,rot:.06},dragUnitName:front(held).name,anim:null});
   globalThis.eval('render')();
   const groundOrder=paints;
   paints=[];
   // Travel crosses the foreground unit. Recoil moves the enemy horizontally.
   s.anim={positions:{[front(held).name]:{x:center.x,y:center.y+28},[brute.name]:{x:brute.x+18,y:brute.y}}};
   globalThis.eval('render')();
   return {names,groundOrder,crossing:paints};
  }finally{
   Object.assign(s,saved);
   for(const [pair,x,y] of positions)Object.assign(pair,{x,y});
   window.drawUnit=draw;
   window.drawPickupGhost=ghost;
  }
 });
 const order=(rows,type)=>rows.filter(row=>row[0]===type).map(row=>row[1]);
 const [rookie,held,ally,brute]=result.names;
 assert.deepEqual(order(result.groundOrder,'body'),[rookie,held,ally,brute]);
 assert.deepEqual(order(result.groundOrder,'shadow'),[rookie,held,ally,brute]);
 const ghostAt=result.groundOrder.findIndex(row=>row[0]==='ghost');
 assert.ok(ghostAt>0&&result.groundOrder.slice(0,ghostAt).every(row=>row[0]==='shadow'));
 assert.ok(result.groundOrder.slice(ghostAt+1).every(row=>row[0]==='body'));
 assert.deepEqual(order(result.crossing,'body'),[rookie,ally,brute,held]);
 assert.deepEqual(order(result.crossing,'shadow'),[rookie,ally,brute,held]);
 return result;
}
