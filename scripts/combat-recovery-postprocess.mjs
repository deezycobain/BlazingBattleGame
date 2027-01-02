import fs from 'node:fs/promises';
import vm from 'node:vm';
let html=await fs.readFile('dist/index.html','utf8');
const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Recovery anchor mismatch: '+from.slice(0,90));html=html.replace(from,to)};
html=html.replace('<head>','<head><script src="runtime/core/animation-qa-storage.js"></script>');
// This pass runs after all historical animation and account patches.
replace("testMode?['Itachi',null,'Obito',null,'Scorpion',null]","testMode?['Itachi','Obito','Lebee','Zabuza','Sub-Zero','Senku']");
replace("function unitIdleFrames(name){",`const RECOVERY_SCORPION_RUN=window.BlazingFrameRuntime.loadFrames(Array.from({length:12},(_,i)=>'assets/characters/scorpion/sprites/runtime/run/frame_'+String(i+1).padStart(2,'0')+'.png'),{defer:document.documentElement.hasAttribute('data-bb-unified')});
window.BlazingFrameRuntime.registerEncounterFrames('Scorpion',()=>RECOVERY_SCORPION_RUN);
window.BlazingFrameRuntime.registerEncounterFrames('Obito',()=>LEGACY_SHINOBI_BODY_RUNTIME.run('Obito'));
function unitIdleFrames(name){
 const moving=S?.drag&&S?.dragUnitName===name;
 const approvedRun=moving?(name==='Itachi'?ITACHI_RUN_FRAMES:name==='Obito'?LEGACY_SHINOBI_BODY_RUNTIME.run(name):name==='Scorpion'?RECOVERY_SCORPION_RUN:null):null;
 if(approvedRun?.length&&approvedRun.every(frame=>frame.complete&&frame.naturalWidth>0))return approvedRun;`);
// Recover legacy saves with a living fighter stranded in a partner-only pair.
// Ownership is still validated after promotion; no fighter is granted here.
replace("   const saved=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||'null');", "   const saved=JSON.parse(localStorage.getItem(TEAM_STORAGE_KEY)||'null');\n   if(Array.isArray(saved)&&saved.length===6)for(const i of [0,2,4])if(saved[i]===null&&saved[i+1]){saved[i]=saved[i+1];saved[i+1]=null;}");
replace("let p=S.ready.ref;if(back(p).hp<=0)return;","let p=S.ready?.kind==='pair'?S.ready.ref:null;if(!p||!back(p)||back(p).hp<=0||back(p).name==='—')return;");
replace("if(!name||!BATTLE_ROSTER[name]){console.error('Team unit \"'+name+'\" is not registered in BATTLE_ROSTER.');return emptyReserve();}","if(!name)return emptyReserve();if(!BATTLE_ROSTER[name]){console.error('Unregistered team unit',name);return emptyReserve();}");
replace("window.BLAZING_ACTIVE_TEAM=[...team];\n try{localStorage.setItem(TEAM_STORAGE_KEY,JSON.stringify(team));}catch(_){}", "localStorage.setItem(TEAM_STORAGE_KEY,JSON.stringify(team));\n window.BLAZING_ACTIVE_TEAM=[...team];");
replace("const names=team.filter(name=>typeof name==='string'&&name.length>0);","if(team.some(name=>name!==null&&(typeof name!=='string'||!name)))return false;\n if([0,2,4].some(i=>!team[i]))return false;\n const names=team.filter(name=>typeof name==='string'&&name.length>0);");
const start=html.indexOf(' function renderTeamEditor(){'),end=html.indexOf('\n function showTeamEditor(){',start);
if(start<0||end<0)throw Error('Editor anchor missing');
html=html.slice(0,start)+` function renderTeamEditor(){
   const slots=[...document.querySelectorAll('.teamSlot[data-team-slot]')];
   const slotLabel=i=>'PAIR '+(Math.floor(i/2)+1)+(i%2?' PARTNER':' FRONT');
   slots.forEach((slot,i)=>{
     const name=teamDraft[i];slot.classList.toggle('selected',i===selectedTeamSlot);
     slot.setAttribute('aria-selected',String(i===selectedTeamSlot));
     slot.setAttribute('aria-label',slotLabel(i)+': '+(name||'Empty'));
     const img=slot.querySelector('img');if(name){img.src=fighterTeamImage(name);img.hidden=false}else{img.removeAttribute('src');img.hidden=true}img.alt=name||'';
     slot.querySelector('.teamSlotName').textContent=fighterDisplayName(name);
   });
   const roster=document.getElementById('teamCandidates');
   roster.innerHTML=ACTIVE_PLAYABLE_UNITS.map(name=>{
     const i=teamDraft.indexOf(name),locked=!window.BlazingCollection.owns(name);
     return '<button class="teamCandidate'+(i>=0?' inTeam':'')+'" data-team-fighter="'+name+'" aria-disabled="'+locked+'" data-bb-locked="'+locked+'"><img src="'+fighterTeamImage(name)+'" alt=""><span>'+fighterDisplayName(name)+'</span><small>'+(locked?'LOCKED':i>=0?'✓ '+slotLabel(i):'AVAILABLE')+'</small></button>';
   }).join('');
   const dirty=JSON.stringify(teamDraft)!==JSON.stringify(getActiveTeam());
   const status=document.getElementById('teamSaved');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   if(dirty)status.textContent='UNSAVED CHANGES';else if(status.textContent==='UNSAVED CHANGES')status.textContent='';
   document.getElementById('saveTeamBtn').dataset.dirty=String(dirty);
   roster.querySelectorAll('[data-team-fighter]').forEach(btn=>btn.addEventListener('click',()=>{
     const name=btn.dataset.teamFighter;
     if(!window.BlazingCollection.owns(name)){status.textContent='FIGHTER LOCKED • Unlock through summons.';return}
     const existing=teamDraft.indexOf(name);if(existing===selectedTeamSlot)return;
     const next=[...teamDraft];if(existing>=0)[next[selectedTeamSlot],next[existing]]=[next[existing],next[selectedTeamSlot]];else next[selectedTeamSlot]=name;
     if([0,2,4].some(i=>!next[i])){status.textContent='Each pair needs a front fighter. Choose a different fighter for this partner slot.';return}
     teamDraft=next;renderTeamEditor();
     const slot=slots[selectedTeamSlot];slot.classList.remove('bb-assigned');void slot.offsetWidth;slot.classList.add('bb-assigned');
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&navigator.vibrate)navigator.vibrate(12);
   }));
 }
 window.showTeamScreen=showTeamEditor;
`+html.slice(end);
replace("   const saved=setActiveTeam(teamDraft);\n   document.getElementById('teamSaved').textContent=\x60ACTIVE TEAM SAVED: \x24{saved.join(' · ')}\x60;\n   renderTeamEditor();",`   try{const saved=setActiveTeam(teamDraft);renderTeamEditor();document.getElementById('teamSaved').textContent='TEAM SAVED: '+saved.map(n=>n||'Empty').join(' · ')}catch(error){document.getElementById('teamSaved').textContent='SAVE FAILED • '+error.message;}`);
const css=await fs.readFile('runtime/ui/inventory/team-feedback.css','utf8');
html=html.replace('</head>','<style id="bb-team-feedback">'+css+'</style></head>');
for(const code of [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim()))new vm.Script(code);
await fs.writeFile('dist/index.html',html);
console.log('Combat recovery PASS: approved direct runs, ownership-checked editor, atomic save, guarded partner swaps, six-fighter QA.');
