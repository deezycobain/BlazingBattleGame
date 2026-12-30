import fs from 'node:fs/promises';
import vm from 'node:vm';
let html=await fs.readFile('dist/index.html','utf8');
const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Chakra V2 anchor mismatch: '+from.slice(0,100));html=html.replace(from,to)};
const art=JSON.parse(await fs.readFile('dist/assets/ui/combat/chakra-exact-v5/manifest.json','utf8'));
const keys=["socket", "blueStill", "crimsonStill", "blueAtlas", "crimsonAtlas", "frame", "frameGlow", "shadow", "nextGold", "nextCrimson", "costRim", "ultimateRim", "halo1Ready", "halo1Charging", "halo2Ready", "halo2Charging", "halo3Ready", "halo3Charging", "halo4Ready", "halo4Charging"]
if(Object.keys(art).length!==keys.length||keys.some(k=>typeof art[k]!=='string'||!art[k].startsWith('assets/ui/combat/chakra-exact-v5/')||!art[k].endsWith('.webp')))throw Error('Chakra V5 manifest incomplete');
for(const file of Object.values(art))await fs.access('dist/'+file);
html=html.replace('<head>','<head><script>window.BB_CHAKRA_ART=Object.freeze('+JSON.stringify(art)+');</script>');
html=html.replace('<head>','<head><script src="runtime/combat/chakra-system.js"></script><script src="runtime/ui/battle/chakra-hud.js"></script><script src="runtime/animation/general-movement.js"></script>');
replace(' u.chakra=start===\'full\'?u.maxChakra:Math.max(0,Math.min(u.maxChakra,start));',` u.chakra=start==='full'?u.maxChakra:Math.max(0,Math.min(u.maxChakra,start));
 window.BlazingChakra.initialize(u);`);
replace('function resolvePlayer(){',`function resolvePlayer(){
 if(S.phase!=='player'||S.ready?.kind!=='pair'||S.anim)return;
 const chakraActor=front(S.ready.ref);
 if(S.action==='jutsu'&&!window.BlazingChakra.available(chakraActor)){S.action='normal';updateUI();return;}`);
replace("armActionWatchdog('player attack',playerActionToken);",`armActionWatchdog('player attack',playerActionToken);
 S.bbChakraTurn={unit:u,partner:p.units.find(other=>other!==u),token:playerActionToken};
 if(useJutsu&&!window.BlazingChakra.commit(u,playerActionToken)){S.bbChakraTurn=null;clearActionWatchdog();invalidateActions();S.anim=null;S.phase='player';updateUI();return;}
 window.BlazingChakra.checkpoint(S);`);
// Cost was committed above, including committed misses. No animation callback spends again.
html=html.replaceAll('window.BlazingCombatRuntime.spendChakra(u,u.jutsuCost);','/* Chakra V2: committed once before animation. */');
replace(" if(useJutsu&&u.chakra<u.jutsuCost){\n  S.log=`${u.name} does not have enough chakra.`;S.action='normal';return finishAction()\n }",'');
replace(' let chakraGain=1+(anyCombo?1:0);\n window.BlazingCombatRuntime.gainChakra(u,chakraGain);',' // Chakra V2 grants on personal completion only.');
replace('and gained ${chakraGain} chakra${anyCombo?\' from combo positioning\':\'\'}.','and completed their turn.');
replace('function finishAction(recovered=false){\n const token=ACTIVE_ACTION_TOKEN;\n if(FINISHING_ACTION_TOKEN===token)return;\n FINISHING_ACTION_TOKEN=token;',`function finishAction(recovered=false){
 const token=ACTIVE_ACTION_TOKEN;
 if(FINISHING_ACTION_TOKEN===token)return;
 FINISHING_ACTION_TOKEN=token;
 const turn=S.bbChakraTurn;
 if(turn?.token===token&&actionTokenAlive(token)){
  S.bbChakraTurn=null;
  try{window.BlazingChakra.complete(turn.unit,token,turn.partner);window.BlazingChakra.checkpoint(S);}
  catch(error){console.warn('Combat turn checkpoint failed:',error);}
 }`);
replace('function recordRoadVictory(){',`function recordRoadVictory(){
 const turn=S.bbChakraTurn;
 if(turn&&actionTokenAlive(turn.token)){window.BlazingChakra.complete(turn.unit,turn.token,turn.partner);S.bbChakraTurn=null;}`);
html=html.replaceAll('u.chakra>=u.jutsuCost','window.BlazingChakra.available(u)');
replace("function unitIdleFrames(name){",`function unitIdleFrames(name){
 if(S?.drag&&S?.dragUnitName===name){const frames=window.BlazingGeneralMovement.frames(name);if(frames)return frames;}`);
// Initialize pair effects once in every battle mode, before checkpoint restore.
replace('   return {x:xs[i],y,active:0,gauge:0,units};',`   for(const unit of units){window.BlazingChakra.initializePair(unit,units.find(other=>other!==unit));}
   return {x:xs[i],y,active:0,gauge:0,units};`);
// Render editor configuration from canonical IDs; no roster effects are assigned.
replace('   const dirty=JSON.stringify(teamDraft)!==JSON.stringify(getActiveTeam());',`   let passiveInfo=document.getElementById('bbTeamPerks');
   if(!passiveInfo){passiveInfo=document.createElement('p');passiveInfo.id='bbTeamPerks';roster.before(passiveInfo)}
   passiveInfo.textContent=teamDraft.flatMap((name,i)=>name?window.BlazingChakra.labels({name},{name:teamDraft[i%2?i-1:i+1]}).map(label=>name+': '+label):[]).join(' · ')||'No active chakra perks or pair synergies';
   const dirty=JSON.stringify(teamDraft)!==JSON.stringify(getActiveTeam());`);
for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
await fs.writeFile('dist/index.html',html);
console.log('Chakra V2: canonical initialization, single cast commit, completed-turn gain, Road checkpoints, movement intake.');
