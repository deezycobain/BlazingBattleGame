import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const origin=process.env.BB_SMOKE_URL||'http://127.0.0.1:4173/';
const url=new URL(origin);
url.searchParams.set('encounterSeed','clean-slate-baseline');
const deferred=['/assets/characters/nio/jutsu/','/assets/characters/johnny_fore/jutsu/',
  '/assets/characters/itachi/vfx/ultimate/amaterasu/','/assets/maps/experiments/ironveil-master-v4/'];
const offTeam=['/assets/characters/sadao_maou_mgronald/sprites/','/assets/characters/scorpion/sprites/runtime/run/',
  '/assets/characters/obito/sprites/runtime/run/','/assets/vfx/uploaded-v2/'];
const engines={chromium,webkit};
const selected=process.env.BB_SMOKE_BROWSER;
for(const [name,engine] of Object.entries(selected?{[selected]:engines[selected]}:engines)){
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(45000);
  const paths=new Set(),errors=[];
  page.on('request',request=>paths.add(new URL(request.url()).pathname));
  page.on('pageerror',error=>errors.push(error.message));
  const seen=prefixes=>prefixes.filter(prefix=>[...paths].some(path=>path.startsWith(prefix)));
  const start=async()=>{
   await page.evaluate(()=>{window.bbPreviousEncounter=eval('S');BlazingArenaLauncher.open()});
   await page.getByRole('button',{name:'Start battle',exact:true}).tap();
   await page.waitForFunction(()=>document.querySelector('#battleScreen.active.visible')&&eval('S')!==window.bbPreviousEncounter&&eval('S.phase')==='player');
   return page.evaluate(()=>({
    state:BlazingCombatPresentation.snapshot().status,
    names:eval('S').pairs.flatMap(pair=>pair.units).map(unit=>unit.name).filter(name=>name!=='—').sort(),
    art:BlazingIronveil.snapshot().loadState,
    enemies:eval('S').enemies.map(enemy=>enemy.bbBasicEnemyId)
   }));
  };
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
  await page.waitForFunction(()=>!!window.BlazingArenaLauncher);
  if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
  const profile=page.locator('#bbHomeProfileGate input');
  if(await profile.isVisible()){
   await profile.fill('Encounter Loading QA');
   await page.locator('#bbHomeProfileGate button').tap();
  }
  assert.deepEqual(seen([...deferred,...offTeam]),[],'Home should not request selected battle sequences or unrelated fighters');
  const first=await start();
  assert.equal(first.state,'ready');
  assert.deepEqual(first.names,['Itachi','Johnny Fore','Nio']);
  assert.deepEqual(first.enemies,['masked_scout','mist_rogue']);
  assert.ok(['layered','partial'].includes(first.art));
  assert.deepEqual(seen(deferred),deferred);
  assert.deepEqual(seen(offTeam),[]);
  await page.locator('#bbBattlePauseButton').tap();
  await page.locator('[data-pause-action="exit"]').tap();
  await page.locator('#bbHomeApproved [data-nav="battle"]').waitFor();
  assert.deepEqual(await start(),first);
  assert.deepEqual(seen(offTeam),[]);
  assert.deepEqual(errors,[]);
  console.log(`${name}: Home and repeated Arena entry use only the selected combat dependencies`);
 }finally{await browser.close();}
}
