import fs from 'node:fs/promises';
import vm from 'node:vm';
import {withCombatPrecisionTargeting} from './combat-precision-targeting.mjs';
import {withBattlefieldHealth} from './battlefield-health-entry.mjs';
import {withItachiUltimate} from './itachi-ultimate-entry.mjs';
import {withPausedActions} from './paused-action-entry.mjs';
import { withRosterReset } from './roster-reset-entry.mjs';
import {withCommonFire} from './common-fire-entry.mjs';
import { replaceOne } from './widescreen-preview-entry.mjs';

const index = 'dist/index.html';
const source = await fs.readFile(index, 'utf8');
// Workers Builds also invokes this finalizer after the normal build.
if (source.includes('data-bb-unified data-bb-v09-shell')) process.exit(0);

let html = await fs.readFile('dist/ironveil-qa.html', 'utf8');
const patch = (before, after) => { html = replaceOne(html, before, after); };
const version = JSON.parse(await fs.readFile('package.json', 'utf8')).version;

patch('<html data-bb-preview-qa data-bb-widescreen', '<html data-bb-unified data-bb-v09-shell data-bb-widescreen');
patch('href="ironveil-qa.webmanifest"', 'href="/blazing-battle.webmanifest"');
patch('name="apple-mobile-web-app-title" content="Blazing Battle QA"', 'name="apple-mobile-web-app-title" content="Blazing Battle"');
patch("document.title='Blazing Battle V0.10.14 · Arena'", `document.title='Blazing Battle V${version}'`);
patch('version:"v0.8.0"', `version:"v${version}"`);
patch('<section id="bbIronveilLauncher" aria-labelledby', '<section id="bbIronveilLauncher" hidden aria-labelledby');
patch('function startBattle(kind){\n kind=\'level\';', 'function startBattle(kind){');
patch("S.bbRunMode='landscape';\n   if(S.bbRunMode==='road'&&!boss){",
  "const mode=kind==='arena'?'landscape':boss?'castle':'road';\n   S.bbRunMode=mode;\n   if(mode==='road'){");
patch('    await bbArenaPrepare(S);', `    await window.BlazingIronveil.ready;
    if(mode==='landscape') await bbArenaPrepare(S);
    else if(boss) bbPlaceCampaignActors(S);`);
patch('const mapImage=boss?ANUBIS_PORTRAIT_MAP:LEVEL1_PORTRAIT_MAP;', 'const mapImage=LEVEL1_PORTRAIT_MAP;');
patch("menuScreen.classList.remove('leaving');btn.classList.remove('selected');updateUI();window.dispatchEvent(new Event('bb:arena-assets-failed'))",
  "menuScreen.style.display='grid';menuScreen.classList.remove('leaving');btn.classList.remove('selected');updateUI();window.dispatchEvent(new Event('bb:arena-assets-failed'))");
patch("startCastle:()=>startBattle('boss')", "startCastle:()=>startBattle('boss'),startArena:()=>startBattle('arena')");
patch("const boss=!!S.bossBattle,plan=S.bbArenaEncounter?.plan;",
  "const boss=!!S.bossBattle,plan=S.bbArenaEncounter?.plan,mode=S.bbRunMode;");

// Keep Road's enemies, AI, stage state and rewards. Its original terrain and
// camera are keyed to portrait artwork, so the approved map owns those here.
patch('<script id="bb-blazing-road-camera-runtime" src="runtime/modes/blazing-road-camera.js"></script>', '');
patch("if(window.BlazingBattlePause?.isPaused?.()||(S.bbRunMode==='road'&&(!window.BlazingRoadCamera||!window.BlazingRoadCamera.snapshot?.()?.active||window.BlazingRoadCamera?.isCombatLocked?.())))return;",
  'if(window.BlazingBattlePause?.isPaused?.())return;');
const drag = html.match(/ let legal=S\.bbRunMode==='road'\n[\s\S]*?\n legal=bbArenaMagnetPoint/);
if (!drag) throw Error('Unified landscape: missing Road terrain override');
patch(drag[0], ' let legal=clampToBattlefield(desired);\n legal=bbArenaMagnetPoint');
const evade = html.match(/   let desiredEvade=\{\n[\s\S]*?\n   const evadeFrom=/);
if (!evade) throw Error('Unified landscape: missing Road evade terrain override');
patch(evade[0], `   const desiredEvade=clampToBattlefield({
    x:e.x+(ux-uy*side)*roadAi.evadeDistance,
    y:e.y+(uy+ux*side)*roadAi.evadeDistance
   });
   const evadeFrom=`);
patch('const bbRoadCameraCompensation=S.bbRunMode===\'road\'?1/Math.max(1,Number(S.bbRoadContent?.map?.presentation?.combatScale)||1.18):1;', 'const bbRoadCameraCompensation=1;');
const depth = html.match(/ const bbRoadDepthY=Number\(y\);\n const bbRoadDepthScale=[\s\S]*?\n  : 1;/);
if (!depth) throw Error('Unified landscape: missing Road depth override');
patch(depth[0], ' const bbRoadDepthScale=1;');
patch('function roadApplyStageContent(stage){', `function bbPlaceCampaignActors(state){
 const {left,right,top,bottom}=window.BlazingIronveil.encounterBounds;
 for (const pair of state.pairs) {
  pair.x=clamp(pair.x,left,right);
  pair.y=clamp(pair.y,top,bottom);
 }
 for (const [index,enemy] of state.enemies.entries()) {
  const column=Math.floor(index/3)%3,row=index%3;
  enemy.x=left+(right-left)*(.64+column*.11);
  enemy.y=top+(bottom-top)*(state.bossBattle ? .4 : .22+row*.28);
 }
}
function roadApplyStageContent(stage){`);
patch(' S.bbRoadContent=cfg;', ' S.bbRoadContent=cfg;\n bbPlaceCampaignActors(S);');
patch('pairs:buildPlayerPairs(585),', `pairs:buildPlayerPairs(430).map((pair,index)=>{
   const [x,y]=[[260,350],[340,430],[235,490]][index];
   return {...pair,x,y};
  }),`);
patch(' if(plan)window.BlazingArenaEncounters.begin(S,plan,bbArenaSpawnBounds());',
  ' S.bbRunMode=mode;\n if(plan)window.BlazingArenaEncounters.begin(S,plan,bbArenaSpawnBounds());\n else if(boss)bbPlaceCampaignActors(S);');
html = html.replaceAll('Blazing Battle v0.8.0 MOBILE', `Blazing Battle v${version}`)
  .replaceAll("textContent='1 EMBER'", "textContent='FREE QA PULL'")
  .replaceAll("textContent='10 EMBERS'", "textContent='FREE QA PULLS'")
  .replaceAll('EMBERS REQUIRED • DUPLICATES BANKED', 'FREE QA PULLS • DUPLICATES BANKED')
  .replaceAll('Summon pulls require earned Embers.', 'Summon pulls are unlimited in this sandbox.')
  .replaceAll('Summons require earned Embers and use equal odds.', 'Summons are free in this sandbox and use equal odds.');

// The arena's replay entry shares the normal return-home implementation.
const resultsPath = 'dist/runtime/ui/battle/match-results-landscape.js';
const results = await fs.readFile(resultsPath, 'utf8');
let unifiedResults = replaceOne(results, "add('REPLAY','primary',()=>launch('road'))",
  "add('REPLAY','primary',()=>{returnHome();window.BlazingBattleEntry.startArena()})");
unifiedResults = replaceOne(unifiedResults, 'function returnHome(){',
  "function returnHome(){\n document.getElementById('teamScreen')?.style.setProperty('display','none');");
await fs.writeFile('dist/runtime/ui/battle/match-results-unified.js', unifiedResults);
patch('src="runtime/ui/battle/match-results-landscape.js"', 'src="runtime/ui/battle/match-results-unified.js"');

const embeddedPaths = source => source.match(/_embedded\/[a-f0-9]+\.[a-z0-9]+/g) || [];
const retiredArt = new Set();
function resetRoster(source, options) {
  const result = withRosterReset(source, options);
  const used = new Set(embeddedPaths(result));
  for (const path of embeddedPaths(source)) if (!used.has(path)) retiredArt.add(path);
  return result;
}
html=withCombatPrecisionTargeting(withBattlefieldHealth(withItachiUltimate(withPausedActions(resetRoster(withCommonFire(html), { unified: true }),{required:true}))));
// The active ring and turn chip provide the active-state emphasis.
const aura=html.indexOf("   if(!bbShadowPass&&active && !visual && !(name==='Sadao Maou'&&attackState?.kind==='special')){");
const afterAura=html.indexOf('\n   ctx.globalAlpha=1;\n   if(bbAmaterasuFx)',aura);
if(aura<0||afterAura<0)throw Error('Unified active sprite aura anchor missing');
patch(html.slice(aura,afterAura),'');
// The pickup ghost used to draw from inside the held actor's body pass.
// Its floor position is the pickup origin, so it belongs below the body stack.
const ghostStart=html.indexOf('  // BLAZING PICKUP ORIGIN GHOST');
const ghostEnd=html.indexOf('\n  ctx.save();\n  ctx.translate(x,y-lift);',ghostStart);
if(ghostStart<0||ghostEnd<0)throw Error('Unified pickup ghost anchor missing');
const ghost=html.slice(ghostStart,ghostEnd);
const ghostBody=replaceOne(ghost,
 'if(!bbShadowPass&&!isEnemy&&S.drag&&S.dragOrigin&&S.dragUnitName===name){',
 'if(S.drag&&S.dragOrigin&&S.dragUnitName===name){').replace('S.dragOrigin?.y??y','gy');
patch(ghost,'');
patch('function drawUnit(x,y,', `function drawPickupGhost(name,sizeScale){
${ghostBody}
}
function drawUnit(x,y,`);
patch(' // BODY PASS — depth sorted.', ` if(S.drag&&activePair){
   const unit=front(activePair);
   drawPickupGhost(unit.name,unit.renderScale||1);
 }
 // BODY PASS — depth sorted.`);

// The position reflects actual movement on the floor. Pose lift, recoil
// rotation, sprite dimensions and the camera never enter this sort key.
patch("   const lifted=selected&&((S.drag&&S.dragVisual)||(S.anim?.settle&&S.dragVisual));\n", '');
patch('sortY:pos.y+(lifted?10000:0)', 'sortY:window.BlazingArenaAnchors.ground(pos).y');
patch('pair:p,index:i,unit:u,pos,selected,lifted', 'pair:p,index:i,unit:u,pos,selected');
patch('sortY:pos.y,\n     enemy:e,pos', 'sortY:window.BlazingArenaAnchors.ground(pos).y,\n     enemy:e,pos');

// Keep the authored KO opacity when the normal sprite branch draws its frame.
patch(' let activePulse=1;', ' let activePulse=1,koOpacity=1;');
patch('ctx.globalAlpha=t<.6 ? 1 : 1-((t-.6)/.4);', 'ctx.globalAlpha=koOpacity=t<.6 ? 1 : 1-((t-.6)/.4);');
patch('   ctx.globalAlpha=1;\n   if(bbAmaterasuFx)', '   ctx.globalAlpha=koOpacity;\n   if(bbAmaterasuFx)');
patch('bbJohnShot?johnKickCamera(bbJohnShot,performance.now(),bbShotView,bbReduced):null);',
 'bbJohnShot?johnKickCamera(bbJohnShot,performance.now(),bbShotView,bbReduced):null,S.enemies,window.BlazingBattlePause?.activeTime?.()??performance.now(),bbReduced);');
patch('<head>','<head><script src="runtime/rendering/experiments/arena-attack-lighting.js"></script>');
patch('<head>','<head><link rel="stylesheet" href="runtime/ui/qa/design-lab.css"><script src="runtime/ui/qa/design-lab.js"></script><script src="runtime/combat/attack-geometry-lab.js"></script><script src="runtime/rendering/experiments/target-confirmation-lab.js"></script><link rel="stylesheet" href="runtime/ui/qa/combat-readability.css"><script src="runtime/rendering/experiments/combat-readability.js"></script>');
patch(' updateFacing();\n drawField();',` updateFacing();
 drawField();
 window.BlazingArenaAttackLighting.begin(performance.now(),bbUltimateShot,bbNioShot,bbJohnShot,window.BlazingNioBeam.timing,JOHN_TIMING);
 window.BlazingArenaAttackLighting.drawGround(ctx,bbArena.shadowGroundY);`);
await fs.writeFile('dist/ironveil-qa.html',withCommonFire(await fs.readFile('dist/ironveil-qa.html','utf8')));

for (const match of html.matchAll(/<script(?![^>]*application\/json)(?:[^>]*)>([\s\S]*?)<\/script>/g)) {
  if (match[1].trim()) new vm.Script(match[1]);
}

const manifest = JSON.parse(await fs.readFile('dist/widescreen.webmanifest', 'utf8'));
await fs.writeFile('dist/blazing-battle.webmanifest', JSON.stringify({
  ...manifest,
  name: 'Blazing Battle',
  id: '/',
  start_url: '/',
  scope: '/'
}, null, 2));
await fs.writeFile('dist/legacy-portrait.html', source);
await fs.copyFile('dist/widescreen.html', 'dist/legacy-widescreen.html');
await fs.writeFile('dist/widescreen.html', html);
await fs.writeFile(index, html);
for (const name of ['ironveil-qa', 'ironveil-layered', 'widescreen-qa', 'legacy-widescreen', 'legacy-portrait', 'landscape']) {
  const path = `dist/${name}.html`;
  await fs.writeFile(path, withPausedActions(resetRoster(await fs.readFile(path, 'utf8')),{required:name==='legacy-portrait'}));
}
// Keep an extracted image whenever another entry or a stylesheet still uses it.
async function findSharedArt(dir) {
  for (const item of await fs.readdir(dir, { withFileTypes: true })) {
    const path = dir + '/' + item.name;
    if (item.isDirectory()) await findSharedArt(path);
    else if (/\.(html|css|js|json)$/.test(item.name)) {
      for (const asset of embeddedPaths(await fs.readFile(path, 'utf8'))) retiredArt.delete(asset);
    }
  }
}
await findSharedArt('dist');
for (const path of retiredArt) await fs.rm('dist/' + path, { force: true });
console.log(`V${version} Unified Landscape published as the default entry.`);
