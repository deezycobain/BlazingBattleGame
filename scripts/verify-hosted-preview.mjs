import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL?.replace(/\/$/,''),commit=process.env.BB_EXPECT_COMMIT;
if(!base||!commit)throw Error('Require verified hosted URL and exact deployed commit');
for(const [engine,type] of Object.entries({chromium,webkit})){
 const browser=await type.launch();try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.BlazingEncounterDirector&&!!window.BB_BUILD_META);
 const normal=await page.evaluate(()=>({commit:window.BB_BUILD_META.commit,weights:window.BLAZING_ENCOUNTER_CONFIG.road.defaults.compositionWeights,team:eval('getActiveTeam()')}));assert.equal(normal.commit,commit);assert.deepEqual(normal.weights,{regular:65,mixed:25,boss:10});assert.deepEqual(normal.team,['Tyler',null,'Sub-Zero',null,'Senku',null]);
 await page.goto(base+'/?bbAnimationTest=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');assert.deepEqual(await page.evaluate(()=>eval('getActiveTeam()')),['Itachi','Obito','Lebee','Zabuza','Sub-Zero','Senku']);assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),commit);
 await page.goto(base+'/animation-lab/index.html?workspace=road-rookie',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelectorAll('[data-reference-pose]').length===12&&document.querySelector('#productionMaster').naturalWidth===543);assert.equal(await page.locator('#exportApproved').isDisabled(),true);assert.deepEqual(errors,[]);
 console.log('HOSTED PASS ('+engine+'/iPhone): normal, QA and Road Rookie Lab load; exact commit '+commit);
 }finally{await browser.close()}
}
