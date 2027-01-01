(()=>{
'use strict';
const ROOT_ID='bbBattlePause';
const BUTTON_ID='bbBattlePauseButton';
let paused=false,pausedAt=0,pausedTotal=0;

function state(){try{return typeof S!=='undefined'?S:null}catch{return null}}
function battle(){return document.getElementById('battleScreen')}
function active(){return !!battle()?.classList.contains('active')}
function resultsOpen(){return document.getElementById('bbMatchResults')?.classList.contains('active')}
function modeLabel(){const mode=state()?.bbRunMode;return mode==='road'?'BLAZING ROAD':mode==='castle'?'PHANTOM CASTLE':'BATTLE'}
function runtimeFn(name){try{const value=globalThis.eval(name);return typeof value==='function'?value:null}catch{return null}}
function resetButton(){return [...(battle()?.querySelectorAll('button')||[])].find(button=>/^\s*reset\s*$/i.test(button.textContent||''))||null}
function syncHome(){setTimeout(()=>{try{window.BlazingHomeV9Lifecycle?.schedule?.(0)}catch(_){}},0)}
function syncPauseState(){const s=state();if(s)s.bbPaused=paused;return s}

function positionButton(button){
 const root=battle();if(!root||!button)return;
 const dock=document.querySelector('#bbBattleDock .bb-dock-timeline');
 if(dock){if(button.parentElement!==dock)dock.appendChild(button);return}
 if(button.parentElement!==root)root.appendChild(button);
 const reset=resetButton();
 if(reset){
  const rootRect=root.getBoundingClientRect(),resetRect=reset.getBoundingClientRect();
  const top=Math.max(8,Math.round(resetRect.bottom-rootRect.top+8));
  button.style.top=`${top}px`;
 }else if(!button.style.top)button.style.top='146px';
 button.style.right=innerWidth<=620?'8px':'10px';
}

function ensure(){
 let button=document.getElementById(BUTTON_ID);
 if(!button){
  button=document.createElement('button');button.id=BUTTON_ID;button.type='button';button.className='bb-battle-pause-button';button.setAttribute('aria-label','Pause battle');button.innerHTML='<span></span><span></span><b>PAUSE</b>';
  button.addEventListener('click',()=>setPaused(true));
 }
 positionButton(button);
 let root=document.getElementById(ROOT_ID);
 if(!root){
  root=document.createElement('div');root.id=ROOT_ID;root.className='bb-battle-pause';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','bbPauseTitle');
  root.innerHTML='<section class="bb-pause-card"><div class="bb-pause-kicker" id="bbPauseKicker">BATTLE</div><h2 id="bbPauseTitle">PAUSED</h2><p>Battle flow is frozen. Resume when ready or return to the main menu.</p><div class="bb-pause-actions"><button type="button" data-pause-action="resume" class="primary">RESUME</button><button type="button" data-pause-action="exit">EXIT TO MAIN MENU</button></div><small>Exiting does not award rewards or advance the encounter.</small></section>';
  document.body.appendChild(root);
  root.addEventListener('click',event=>{
   const action=event.target.closest('[data-pause-action]')?.dataset.pauseAction;
   if(action==='resume')setPaused(false);
   if(action==='exit')exitBattle();
   if(action==='map'&&mapSwitchEnabled())switchBattlefield();
   if(action==='reset'&&devResetEnabled()){setPaused(false);resetButton()?.click();}
  });
 }
 let reset=root.querySelector('[data-pause-action="reset"]');
 if(!reset){reset=document.createElement('button');reset.type='button';reset.dataset.pauseAction='reset';reset.textContent='Reset';root.querySelector('.bb-pause-actions').appendChild(reset)}
 reset.hidden=!devResetEnabled();
 reset.style.display=reset.hidden?'none':'';
 reset.title='Dev testing: restart the current encounter';
 let map=root.querySelector('[data-pause-action="map"]');
 if(!map){map=document.createElement('button');map.type='button';map.dataset.pauseAction='map';map.textContent='CHANGE BATTLEFIELD';root.querySelector('.bb-pause-actions').insertBefore(map,root.querySelector('[data-pause-action="exit"]'))}
 map.hidden=!mapSwitchEnabled();map.style.display=map.hidden?'none':'';
 map.title='QA: abandon this encounter and choose a different battlefield; no rewards';
 return {button,root};
}

function devResetEnabled(){return window.BlazingPreview?.unified===true||window.BB_DEV_CONFIG?.enabled===true&&window.BB_BUILD_META?.environment!=='production'}

// A fresh page is intentional: the arena renderer binds art, lighting, camera
// and collision bounds to the chosen map at initialization. Keep saved QA data.
function mapSwitchEnabled(){
 return window.BlazingPreview?.unified===true&&window.BlazingPreview?.qa===true&&state()?.bbRunMode==='landscape'&&!!window.BlazingArenaLauncher;
}
function switchBattlefield(){
 if(!paused||!active()||resultsOpen()||!mapSwitchEnabled())return;
 history.replaceState(null,'',location.pathname+location.search+'#battlefields');
 location.reload();
}

function setPaused(next){
 const ui=ensure();next=!!next;
 if(next===paused){syncPauseState();return paused}
 if(next){
  if(!active()||resultsOpen())return false;
  if(window.BlazingPreview?.qa&&window.BlazingDesignLab&&!ui.root.querySelector('[data-bb-design-lab]')){
   const scopes=Object.entries(UNIT_DATA).flatMap(([id,unit])=>[
    [id,unit.display_name],
    ...['basic','jutsu','ultimate'].filter(tier=>unit.abilities?.[tier]).map(tier=>[id+'/'+tier,unit.display_name+' · '+tier])
   ]);
   window.BlazingDesignLab.mount(ui.root.querySelector('.bb-pause-card'),scopes);
  }
  paused=true;pausedAt=performance.now();
  syncPauseState();
  ui.root.classList.add('active');document.body.classList.add('bb-battle-paused');
  document.getElementById('bbPauseKicker').textContent=modeLabel();
  ui.root.querySelector('[data-pause-action="resume"]')?.focus({preventScroll:true});
 }else{
  const lab=ui.root.querySelector('[data-bb-design-lab]');if(lab)lab.open=false;
  const elapsed=performance.now()-pausedAt;
  pausedTotal+=elapsed;
  paused=false;pausedAt=0;
  const s=syncPauseState();if(s&&Number.isFinite(s._chargeSince))s._chargeSince+=elapsed;
  // The timer-driven active casts use wall-clock timestamps for presentation.
  // Move their timestamps forward by the same pause duration as the action clock.
  // Johnny and the arena Maou driver already do this in their own RAF timeline.
  const caster=s?.bbChakraTurn?.unit?.name;
  if(s?.phase==='resolve'&&s.action==='jutsu'&&['Nio','Itachi'].includes(caster)){
   const shift=(obj,keys)=>{for(const key of keys)if(Number.isFinite(obj?.[key]))obj[key]+=elapsed};
   if(!s.bbUltimateArmed)shift(s.anim?.attackPose?.[caster],['start']);
   for(const f of s.floaters||[])if(['nioEnergyBeam','itachiFireball'].includes(f.kind))shift(f,['start','lastImpactAt']);
   shift(s.jutsuDim,['start','end']);
  }
  ui.root.classList.remove('active');document.body.classList.remove('bb-battle-paused');
 }
 sync();return paused;
}

function clone(value){try{return value?JSON.parse(JSON.stringify(value)):null}catch{return null}}
function roadResetSnapshot(){
 const s=state();if(!s||s.bbRunMode!=='road')return null;
 const run=clone(s.bbRoadRun||window.BlazingRoadRun?.loadRun?.());
 const stage=Math.max(1,Number(s.bbRoadStage||run?.stage)||1);
 return {stage,run};
}
function restoreRoadReset(snapshot){
 if(!snapshot||!active())return false;
 const s=state();if(!s)return false;
 try{if(snapshot.run&&window.BlazingRoadRun?.saveRun)window.BlazingRoadRun.saveRun(snapshot.run)}catch(_){}
 s.bbRunMode='road';
 s.bbRoadStage=snapshot.stage;
 if(snapshot.run)s.bbRoadRun=snapshot.run;
 try{
  const begin=runtimeFn('beginRoadBattle');
  if(begin)begin();
  else{
   const applyStage=runtimeFn('roadApplyStageContent');if(applyStage)applyStage(snapshot.stage);
   if(snapshot.run&&window.BlazingRoadRun?.applyRunToBattle){
    const fighters=runtimeFn('roadBattleFighters')?.(s)||[];
    window.BlazingRoadRun.applyRunToBattle(snapshot.run,fighters);
   }
  }
 }catch(error){console.warn('Road reset restore stage failed',error)}
 try{
  const setMap=runtimeFn('setBattleMap');
  if(setMap)s.bbRoadMapSource=setMap('road',s.bbRoadStage||snapshot.stage);
 }catch(error){console.warn('Road reset restore map failed',error)}
 s._chargeSince=performance.now();
 syncPauseState();
 try{runtimeFn('updateUI')?.();runtimeFn('draw')?.()}catch(_){}
 window.dispatchEvent(new CustomEvent('bb:road-reset-restored',{detail:{stage:s.bbRoadStage||snapshot.stage}}));
 window.BlazingTerrainDebug?.redraw?.();
 return true;
}

function exitBattle(){
 setPaused(false);
 try{window.BlazingMatchResults?.returnHome?.();syncHome();return}catch{}
 battle()?.classList.remove('active');
 document.querySelectorAll('.screen.active').forEach(screen=>{if(screen.id!=='menuScreen')screen.classList.remove('active')});
 const menu=document.getElementById('menuScreen');if(menu){menu.style.display='grid';menu.classList.add('active')}
 syncHome();
}

function sync(){
 const {button,root}=ensure(),show=active()&&!resultsOpen();
 syncPauseState();
 positionButton(button);
 button.classList.toggle('visible',show&&!paused);
 button.disabled=!show||paused;
 if((!active()||resultsOpen())&&paused)setPaused(false);
 if(!paused)root.classList.remove('active');
}

document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button||!battle()?.contains(button)||!/^\s*reset\s*$/i.test(button.textContent||''))return;
 const snapshot=roadResetSnapshot();if(!snapshot)return;
 setTimeout(()=>restoreRoadReset(snapshot),0);
},true);

document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!active()||resultsOpen())return;
 event.preventDefault();setPaused(!paused);
});
window.addEventListener('blur',()=>{if(active()&&!resultsOpen()&&!paused)setPaused(true)});
window.addEventListener('resize',()=>{const button=document.getElementById(BUTTON_ID);if(button)positionButton(button)},{passive:true});
window.BlazingBattlePause=Object.freeze({isPaused:()=>paused,activeTime:()=>performance.now()-pausedTotal-(paused?performance.now()-pausedAt:0),pause:()=>setPaused(true),resume:()=>setPaused(false),exitBattle,sync,restoreRoadReset});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{ensure();sync()},{once:true});else{ensure();sync()}
setInterval(sync,220);
})();
