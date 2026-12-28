import { suites } from './browser-regression-suites.mjs';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const source=await fs.readFile('runtime/modes/blazing-road-content.js','utf8');
const sandbox={window:{}};
vm.createContext(sandbox);
vm.runInContext(source,sandbox,{filename:'blazing-road-content.js'});
const C=sandbox.window.BlazingRoadContent;
if(!C||typeof C.visualScaleForY!=='function')throw new Error('Road presentation v2: visualScaleForY runtime missing');
for(const stage of [1,2,3,4,5]){
 const map=C.mapForStage(stage),p=map?.perspective;
 if(!p)throw new Error(`Road presentation v2: Stage ${stage} perspective profile missing`);
 const far=C.visualScaleForY(map,p.farY),near=C.visualScaleForY(map,p.nearY),mid=C.visualScaleForY(map,(p.farY+p.nearY)/2);
 if(!(far>=.82&&far<.98&&near>=.98&&near<=1.02&&mid>far&&mid<near))throw new Error(`Road presentation v2: Stage ${stage} depth curve invalid: ${JSON.stringify({far,mid,near,p})}`);
}
const farScales=C.MAPS.map(map=>Number(map.perspective?.farScale));
if(new Set(farScales.map(value=>value.toFixed(2))).size<4)throw new Error(`Road presentation v2: map-authored depth profiles lost their visual variety: ${JSON.stringify(farScales)}`);
const south=C.MAPS.find(map=>map.key==='south-sac');
if(Number(south?.movement?.horizonY)!==248||Math.abs(C.visualScaleForY(south,248)-.84)>.001||Math.abs(C.visualScaleForY(south,540)-1)>.001)throw new Error('Road presentation v2: South Sac must scale from 0.84 at its playable horizon to 1.00 in the foreground');

const camera=await fs.readFile('runtime/modes/blazing-road-camera.js','utf8');
for(const marker of ["showWord('3')","showWord('2')","showWord('1')","showWord('FIGHT')",'isCombatLocked','sessionStorage',"introPhase='fight'",'AnimeAce2','bbRoadFightStrike','DEFAULT_COUNTDOWN_STEP_MS=720','DEFAULT_FIGHT_HOLD_MS=900','DEFAULT_TRANSITION_MS=1650','cubic-bezier(.16,.82,.18,1)','fightElapsedMs']){
 if(!camera.includes(marker))throw new Error(`Road presentation v2: camera missing ${marker}`);
}
if(!camera.includes('applyCamera(canvas,combatScale,position,transitionMs)'))throw new Error('Road presentation v2: FIGHT must begin the combat camera transition');
if(!camera.includes("mode='intro'")||!camera.includes("mode='combat'")||!camera.includes("mode='outro'"))throw new Error('Road presentation v2: camera lifecycle modes regressed');
if(!camera.includes('Math.max(fightHoldMs,transitionMs)'))throw new Error('Road presentation v2: combat must stay locked until the camera transition finishes');

const perspectivePass=await fs.readFile('scripts/road-perspective-postprocess.mjs','utf8');
for(const marker of ['bbRoadDepthY','bbRoadDepthScale','const bbRoadDepthY=Number(y)','visualScaleForY'])if(!perspectivePass.includes(marker))throw new Error(`Road presentation v2: perspective postprocess missing ${marker}`);
const shadowPass=await fs.readFile('scripts/battle-shadow-polish-postprocess.mjs','utf8');
for(const marker of ['VISIBLE WORLD-SPACE CONTACT SHADOW','isEnemy ? .14 : .125','shadowBlur=4.4'])if(!shadowPass.includes(marker))throw new Error(`Road presentation v2: visible contact-shadow pass missing ${marker}`);
const countdownPass=await fs.readFile('scripts/road-countdown-lock-postprocess.mjs','utf8');
if(!countdownPass.includes('BlazingRoadCamera?.isCombatLocked?.()'))throw new Error('Road presentation v2: countdown tick gate missing');
const introSmoke=await fs.readFile('scripts/road-intro-browser-smoke.mjs','utf8');
for(const marker of ["['3','2','1','FIGHT']",'targetScale-1','bbRoadFightStrike','fightElapsedMs>1080',"outro.mode!=='outro'",'outro.targetScale-1'])if(!introSmoke.includes(marker))throw new Error(`Road presentation v2: intro browser smoke missing ${marker}`);
const preFightSmoke=await fs.readFile('scripts/road-prefight-browser-smoke.mjs','utf8');
for(const marker of ['player HP changed before FIGHT released combat','turn gauge charged before FIGHT released combat','Stage 1 is no longer an easy opener','enemy display scale is not 1.30'])if(!preFightSmoke.includes(marker))throw new Error(`Road presentation v2: pre-FIGHT browser smoke missing ${marker}`);
const pkg=JSON.parse(await fs.readFile('package.json','utf8'));
if(!pkg.scripts?.validate?.includes('validate-road-presentation-v2.mjs'))throw new Error('Road presentation v2 validator is not wired into npm validate');
if(!pkg.scripts?.build?.includes('road-perspective-postprocess.mjs'))throw new Error('Road perspective postprocess is not wired into build');
if(!pkg.scripts?.build?.includes('road-countdown-lock-postprocess.mjs'))throw new Error('Road countdown tick gate is not wired into build');
if(!(pkg.scripts?.['smoke:browser'] === 'node scripts/run-browser-regressions.mjs boot' && suites.boot.includes('road-prefight-browser-smoke')))throw new Error('Road pre-FIGHT functional smoke is not wired into smoke:browser');
if(suites.boot.includes('road-intro-browser-smoke'))throw new Error('Flaky Road intro opacity smoke must not block smoke:browser');
if(!pkg.scripts?.['smoke:road-intro']?.includes('road-intro-browser-smoke.mjs'))throw new Error('Road intro visual diagnostic is not preserved as smoke:road-intro');

console.log('Road presentation v2 PASS: five map-authored render-only depth profiles, South Sac horizon scaling, brush countdown timing, camera transition/outro, and pre-FIGHT regression coverage are wired.');
