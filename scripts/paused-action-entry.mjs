// Final generated combat entry: keep delayed damage and the watchdog on the
// same active-battle clock. Native timers outside combat remain untouched.
export const actionClock = `function bbActionDelay(callback,delay=0){
 const world=S,token=ACTIVE_ACTION_TOKEN,clock=()=>window.BlazingBattlePause?.activeTime?.()??performance.now();
 const deadline=clock()+Math.max(0,Number(delay)||0);
 let timer=null,cancelled=false;
 const wake=()=>{
  if(cancelled||S!==world||!actionTokenAlive(token)||!gameStarted)return;
  const remaining=deadline-clock();
  if(window.BlazingBattlePause?.isPaused?.()||remaining>0){timer=setTimeout(wake,Math.max(1,window.BlazingBattlePause?.isPaused?.()?50:remaining));return}
  cancelled=true;callback();
 };
 timer=setTimeout(wake,Math.max(0,Number(delay)||0));
 return {cancel(){cancelled=true;clearTimeout(timer)}};
}`;

export function withPausedActions(html,{required=false}={}){
 const anchor='let ACTIVE_ACTION_TOKEN=0;';
 if(!html.includes(anchor)){
  if(required)throw Error('Paused action clock: missing action token');
  return html;
 }
 if(html.includes('function bbActionDelay('))return html;
 const names=['armActionWatchdog','resolvePlayer','finishAction','animateSeptember27Projectile',
 'animateNioEnergyBeam','animateMadaraTruthSeekingOrb','animateLegacyLunge','animateItachiCrowStrike',
 'animateItachiTsukuyomi','animateScorpionSpearStrike','animateObitoFireball','animateFreezeBlast',
 'animateLebeeStarBlast','animateSenkuChemicalReaction','animateSenkuBomb','animateSenkuRetreatBomb',
 'playLebeeMeteorImpactFlash','animateLebeeMeteorJutsu'];
 for(const name of names){
  const pattern=new RegExp('^function '+name+'\\([^\\n]*\\)\\{[^\\n]*\\n[\\s\\S]*?^\\}', 'm');
  const found=html.match(pattern);
  if(!found){
   if(['armActionWatchdog','resolvePlayer','finishAction'].includes(name))throw Error('Paused action clock: missing '+name);
   continue;
  }
  const patched=found[0].replace(/\bsetTimeout\(/g,'bbActionDelay(');
  html=html.replace(found[0],()=>patched);
 }
 const clear='clearTimeout(ACTION_WATCHDOG)';
 if(!html.includes(clear))throw Error('Paused action clock: missing watchdog cancellation');
 html=html.replace(clear,'ACTION_WATCHDOG.cancel()');
 // Keep the canvas still during a paused cast; the pause menu itself is DOM UI.
 const render='function render(){';
 html=html.replace(render,render+"\n if(window.BlazingBattlePause?.isPaused?.()&&S?.phase==='resolve'&&S?.action==='jutsu'){requestAnimationFrame(render);return}\n");
 return html.replace(anchor,anchor+'\n'+actionClock);
}
