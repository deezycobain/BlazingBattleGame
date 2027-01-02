import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';

const url=process.env.BB_SMOKE_URL||'http://127.0.0.1:4173/';
const required=process.env.BB_EXPECT_COMMIT;
const evidence=process.env.BB_ASSET_TRACE;

const portal=path=>path.startsWith('/assets/vfx/summon/portal-reveal/');
const legendary=path=>path.startsWith('/assets/vfx/summon/legendary-itachi/');
const treasury=path=>path.startsWith('/assets/summons/treasury_collection/animation/');
const cardFrame=path=>path.startsWith('/assets/ui/summon/reveal/');

for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 let stage='Home';
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(20000);
  const requests=[],byRequest=new Map(),errors=[];
  const start=performance.now();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
   const address=new URL(request.url());
   if(!/^https?:$/.test(address.protocol))return;
   const row={url:request.url(),type:request.resourceType(),stage,startMs:Math.round(performance.now()-start),
    status:0,bytes:0,finishedByHome:stage==='Home'};
   requests.push(row);byRequest.set(request,row);
  });
  page.on('response',response=>{
   const row=byRequest.get(response.request());
   if(row)row.status=response.status();
  });
  page.on('requestfinished',async request=>{
   const row=byRequest.get(request);
   if(!row)return;
   row.endMs=Math.round(performance.now()-start);
   try{
    const sizes=await request.sizes();
    row.bytes=sizes.responseHeadersSize+sizes.responseBodySize;
   }catch{}
  });
  const paths=(filter,onlyStage)=>requests.filter(r=>!onlyStage||r.stage===onlyStage).map(r=>new URL(r.url).pathname).filter(filter);
  const stageReady=()=>page.locator('#pullScene[data-bb-reveal-stage="done"]').waitFor({timeout:20000});
  const showResults=async()=>{
   await page.locator('#nextPullBtn').tap();
   await page.locator('#pullResultsGrid .pullCard').first().waitFor();
   await page.locator('#returnToSummonsBtn').tap();
  };

  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
  const commit=await page.evaluate(()=>BB_BUILD_META.commit);
  if(required)assert.equal(commit,required);
  const profile=page.locator('#bbHomeProfileGate input');
  if(await profile.isVisible()){
   await profile.fill('Summon Asset QA');
   await page.locator('#bbHomeProfileGate button').tap();
  }
  assert.deepEqual(paths(p=>portal(p)||legendary(p)||treasury(p)||cardFrame(p),'Home'),[]);

  stage='Standard summon lobby';
  await page.locator('#bbHomeApproved [data-nav="summon"]').tap();
  await page.locator('#summonScreen.active #singleSummonBtn').waitFor();
  // The normal roster can roll Itachi. Select Nio for the standard reveal fixture.
  await page.locator('#singleSummonBtn').evaluate(button=>{
   const roster=eval('ACTIVE_PLAYABLE_UNITS');
   const index=roster.indexOf('Nio');
   if(index<0)throw new Error('Nio is missing from the standard summon roster');
   const random=Math.random;
   try{
    Math.random=()=>(index+.5)/roster.length;
    button.click();
   }finally{Math.random=random;}
  });
  await stageReady();
  assert.ok(paths(portal).length>0,'standard portal must load for its reveal');
  assert.ok(paths(cardFrame).length>0,'shared card art must load for the reveal');
  assert.deepEqual(paths(p=>legendary(p)||treasury(p)),[]);
  assert.ok(await page.locator('#pullScene .bb-card-front .summonedTradingCard').evaluate(im=>im.complete&&im.naturalWidth>0));
  await showResults();

  stage='Collection';
  await page.locator('#summonBackBtn').tap();
  await page.locator('#bbHomeApproved [data-nav="units"]').tap();
  const cards=page.locator('#bbInventory:not([hidden]) .bb-fighter-item img');
  await cards.first().waitFor();
  await cards.first().scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{
   const art=document.querySelector('#bbInventory:not([hidden]) .bb-fighter-item img');
   return art?.complete&&art.naturalWidth>0;
  });

  stage='Animation QA entry';
  const animationQa=new URL(url);
  animationQa.searchParams.set('bbAnimationTest','1');
  await page.goto(animationQa.href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
  assert.equal(await page.evaluate(()=>BlazingRosterEligibility.normal),false);
  if(await profile.isVisible()){
   await profile.fill('Summon Asset QA');
   await page.locator('#bbHomeProfileGate button').tap();
  }
  assert.deepEqual(paths(p=>portal(p)||legendary(p)||treasury(p)||cardFrame(p),stage),[]);

  stage='Animation QA summon lobby';
  await page.locator('#teamHomeBtn').tap();
  await page.locator('#bbHomeApproved [data-nav="summon"]').tap();
  await page.locator('#summonScreen.active #singleSummonBtn').waitFor();
  stage='Treasury banner and reveal';
  await page.locator('.bb-banner-tab[data-banner="treasury"]').tap();
  await page.locator('#treasurySummonOne').tap();
  const treasure=await (await page.waitForFunction(()=>{
   const scene=document.querySelector('#pullScene[data-bb-special-reveal="treasury"][data-bb-reveal-stage="flip"]');
   if(!scene)return null;
   const imgs=[...scene.querySelectorAll('.bb-treasury-preload')];
   return imgs.length===4&&imgs.every(img=>img.complete&&img.naturalWidth>0);
  },null,{timeout:20000})).jsonValue();
  assert.equal(treasure,true,'the authored Treasury atlas must be ready by the flip');
  assert.equal(new Set(paths(treasury)).size,4);
  assert.deepEqual(paths(legendary),[]);
  await stageReady();
  assert.equal(await page.locator('#pullCardWrap .bb-card-back').isVisible(),false);
  await showResults();

  stage='Legendary Itachi banner and reveal';
  await page.locator('.bb-banner-tab[data-banner="itachi"]').tap();
  await page.locator('.bb-itachi-dev-summon').tap();
  await stageReady();
  assert.equal(new Set(paths(legendary)).size,11);
  assert.equal(await page.locator('#pullScene .bb-card-front .summonedTradingCard').evaluate(im=>new URL(im.src).pathname),'/assets/characters/itachi/art/itachi_full_art.png');
  await showResults();

  assert.deepEqual(errors,[]);
  if(evidence)await fs.appendFile(evidence,JSON.stringify({engine:name,commit,requests})+'\n');
  console.log(`${name} PASS: cold Home, standard portal, Treasury atlas, Itachi reveal and collection art`);
 }catch(error){
  throw new Error(`${name} asset loading failed during ${stage}`,{cause:error});
 }finally{await browser.close()}
}
