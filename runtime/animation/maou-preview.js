// Included inside the existing combat shell by the isolated candidate build pass.
const MAOU_RUNTIME=(()=>{
 const data=window.BLAZING_UNIT_DATA.sadao_maou_mgronald,cache={};
 if(data)for(const [kind,spec] of Object.entries({...data.animation_standard.animations,...data.animation_standard.vfx})){
  cache[kind]=window.BlazingFrameRuntime.loadFrames(spec.frames.map(rel=>'assets/characters/'+data.id+'/'+rel),{defer:true});
 }
 if(data)window.BlazingFrameRuntime.registerEncounterFrames('Sadao Maou',()=>Object.values(cache));
 return Object.freeze({frames:kind=>cache[kind]||[],all:()=>Object.values(cache).flat(),
  moving:()=>S?.drag&&S?.dragUnitName==='Sadao Maou',
  draw(ctx,fx){
   const age=performance.now()-fx.phaseStart,kind=fx.phase==='impact'?'impact':age<80?'launch':'travel';
   const frames=cache[kind]||[],img=window.BlazingFrameRuntime.frameAt(frames,{elapsedMs:age,frameMs:120});
   if(!img?.complete||!img.naturalWidth)return;
   const height=kind==='impact'?64:36,width=height*img.naturalWidth/img.naturalHeight;
   ctx.translate(fx.x,fx.y);ctx.scale(fx.dir,1);ctx.drawImage(img,-width/2,-height/2,width,height);
  }
 });
})();

function animateMaouDemonBurst(unitName,from,enemy,onImpact,onDone){
 const token=ACTIVE_ACTION_TOKEN,world=S,actor=(S.pairs||[]).flatMap(p=>p.units||[]).find(u=>u.name===unitName);
 const data=canonicalUnit(unitName),spec=data.animation_standard.animations.special,meta=data.abilities.jutsu.presentation;
 let started=performance.now();const releaseMs=(meta.release_frame-1)*spec.frame_ms,bodyMs=spec.frames.length*spec.frame_ms;
 const state=ensureAnimState();state.attackPose??={};
 const pose={kind:'special',start:started,duration:bodyMs,frameMs:spec.frame_ms};
 state.attackPose[unitName]=pose;
 window.BlazingAttackPresentation.lockFacing(state,unitName,from,enemy);
 const dir=enemy.x<from.x?-1:1;
 // Authored logical hand socket, mirrored with facing. No alpha-bound geometry.
 const socket={x:from.x+dir*meta.hand_socket.x,y:from.y+meta.hand_socket.y};
 let fx=null,previous=started,arrivedAt=null,finished=false;
 const clean=()=>{
  if(fx)world.floaters=world.floaters.filter(item=>item!==fx);
  if(state.attackPose?.[unitName]===pose)delete state.attackPose[unitName];
  window.BlazingAttackPresentation.clearFacing(state,unitName);
 };
 const done=()=>{if(finished)return;finished=true;clean();if(actionTokenAlive(token))try{onDone?.()}catch(error){recoverAction('Maou completion');throw error}};
 function step(now){
  if(!actionTokenAlive(token)||S!==world){clean();return}
  if(actor&&actor.hp<=0){done();return}
  if(window.BlazingBattlePause?.isPaused?.()){
   const paused=now-previous;started+=paused;
   if(state.attackPose?.[unitName]===pose)pose.start+=paused;
   if(fx)fx.phaseStart+=paused;if(arrivedAt!==null)arrivedAt+=paused;
   previous=now;requestAnimationFrame(step);return;
  }
  const elapsed=now-started,dt=Math.min(50,Math.max(0,now-previous));previous=now;
  if(elapsed>=bodyMs&&state.attackPose?.[unitName]===pose)delete state.attackPose[unitName];
  // Baked hand charge stays visible in the approved body frames. Separate charge
  // art is preloaded/retained, but deliberately not drawn over the same glow.
  if(!fx&&elapsed>=releaseMs){
   if(!enemy||enemy.hp<=0){done();return}
   fx={kind:'maouDemonBurst',x:socket.x,y:socket.y,dir,phase:'travel',phaseStart:now,life:1};
   world.floaters.push(fx);
  }
  if(fx&&fx.phase==='travel'){
   if(enemy.hp<=0){done();return}
   const target={x:enemy.x,y:enemy.y-24},dx=target.x-fx.x,dy=target.y-fx.y,distance=Math.hypot(dx,dy),advance=meta.projectile_speed_px_s*dt/1000;
   fx.dir=dx<0?-1:1;
   if(distance<=advance){
    fx.x=target.x;fx.y=target.y;fx.phase='impact';fx.phaseStart=now;arrivedAt=now;
    try{onImpact?.()}catch(error){clean();recoverAction('Maou impact');throw error}
   }else{fx.x+=dx/distance*advance;fx.y+=dy/distance*advance}
  }
  if(arrivedAt!==null&&now>=Math.max(started+bodyMs,arrivedAt+meta.impact_duration_ms)+90){done();return}
  requestAnimationFrame(step);
 }
 requestAnimationFrame(step);
}
