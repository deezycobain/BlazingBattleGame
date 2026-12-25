import {replaceOne} from './widescreen-preview-entry.mjs';

// Native arena sibling only. Keep the canonical Road and legacy battle engine
// unchanged, and let the existing action lifecycle own wave handoff.
export function withArenaEncounters(html){
 const patch=(a,b)=>{html=replaceOne(html,a,b)};
 patch('</head>', '<script src="runtime/combat/arena-encounters.js"></script>\n</head>');
 const helpers=`function bbArenaSpawnBounds(){return {left:30,right:930,top:275,bottom:512}}
function bbArenaSyncWave(){
 const encounter=S?.bbArenaEncounter,field=document.getElementById('bbBattleField');
 if(!field)return;
 let badge=field.querySelector('#bbArenaWave');
 if(!encounter){badge?.remove();return}
 if(!badge){badge=document.createElement('div');badge.id='bbArenaWave';badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');field.appendChild(badge)}
 const text='WAVE '+(encounter.index+1)+' / '+encounter.plan.waves.length;
 if(badge.textContent!==text){badge.textContent=text;badge.dataset.wave=String(encounter.index+1)}
}
async function bbArenaPrepare(state){
 // A fixed classic fixture is exclusively for the old animation/geometry regression tests.
 if(window.__BB_ARENA_CLASSIC_FIXTURE===true)return;
 const params=new URLSearchParams(location.search),qa=window.BlazingPreview?.qa;
 const forced=qa?Number(params.get('waves')):undefined;
 const seed=qa&&params.has('encounterSeed')?params.get('encounterSeed'):Date.now()+':'+Math.random();
 const plan=window.BlazingArenaEncounters.generate({seed,mapId:window.BlazingIronveil.selectedMap.id,forceWaves:forced});
 try{
  await window.BlazingBasicEnemySprites.prepareMany([...new Set(plan.waves.flatMap(w=>w.ids))]);
  window.BlazingArenaEncounters.begin(state,plan,bbArenaSpawnBounds());
  state.log='Wave 1 of '+plan.waves.length+' — '+plan.waves[0].formation+' formation.';
 }catch(error){
  // Never introduce an invisible enemy or strand the player in an art-loading screen.
  console.warn('Arena enemy asset readiness failed; retaining classic encounter.',error);
 }
}
function bbArenaAdvanceWave(){
 const director=window.BlazingArenaEncounters;
 if(!director.advance(S,bbArenaSpawnBounds()))return false;
 // finishAction has retired all action callbacks. Preserve team HP, chakra,
 // active partners, positions and initiative; new enemies begin with zero gauge.
 S.floaters=[];S.ready=null;S.anim=null;S.action='normal';S.phase='charge';S._chargeSince=performance.now();
 S.log='Wave '+(S.bbArenaEncounter.index+1)+' of '+S.bbArenaEncounter.plan.waves.length+' — reinforcements.';
 updateUI();return true;
}
`;
 patch('function checkVictoryKillshot(){',helpers+`function checkVictoryKillshot(){
 if(window.BlazingArenaEncounters.hasNext(S)||(S.bbArenaEncounter&&!alivePairs().length))return false;`);
 // The final kill still executes the actual victory sequence; non-final
 // waves only advance at the existing post-animation action completion.
 patch('  if(S.victoryFX||!aliveEnemies().length){',`  if(S.bbArenaEncounter&&!alivePairs().length){S.phase='resolve';S.log='Defeat — all fighter pairs have been knocked out.';return;}
  if(!aliveEnemies().length&&bbArenaAdvanceWave())return;
  if(S.victoryFX||!aliveEnemies().length){`);
 // Let the old defeated wave's KO animation finish before replacing its actors.
 patch("filter(fx=>fx?.kind==='hit').map(fx=>fx.start+fx.duration-performance.now())","filter(fx=>fx?.kind==='hit'||(fx?.kind==='ko'&&window.BlazingArenaEncounters.hasNext(S)&&!aliveEnemies().length)).map(fx=>fx.start+fx.duration-performance.now())");
 // Protect watchdog recovery too: never get stuck with an empty arena.
 patch(" if(aliveEnemies().length&&alivePairs().length){S.phase='charge';",` if(!aliveEnemies().length&&bbArenaAdvanceWave())return;
 if(aliveEnemies().length&&alivePairs().length){S.phase='charge';`);
 // Existing readiness waits on all chosen enemy sprite sheets, including later waves.
 patch('    const actors=[];',`    gameStarted=false;
    await bbArenaPrepare(S);
    const actors=[];`);
 // QA Reset restarts the SAME plan, whereas normal replay rolls a fresh one.
 patch(" const boss=!!S.bossBattle;\n S=boss?freshBoss():fresh();",` const boss=!!S.bossBattle,plan=S.bbArenaEncounter?.plan;
 S=boss?freshBoss():fresh();
 if(plan)window.BlazingArenaEncounters.begin(S,plan,bbArenaSpawnBounds());`);
 patch('function updateUI(){\n updateMeter();','function updateUI(){\n bbArenaSyncWave();\n updateMeter();');
 patch("const roadProfile=S.bbRunMode==='road'?tactics?.profile(e):null;","const roadProfile=(S.bbRunMode==='road'||(S.bbRunMode==='landscape'&&e.bbArenaStage))?tactics?.profile(e):null;");
 return html;
}
