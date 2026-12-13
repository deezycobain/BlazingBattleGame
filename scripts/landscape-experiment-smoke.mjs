import {chromium,webkit} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=process.env.BB_LANDSCAPE_URL||'http://127.0.0.1:4173/landscape.html';
await fs.mkdir('test-artifacts',{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('blazing.progression.v1', '{"coins":12345}');
  });
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
  await page.locator('#bbLandscapeStart').click({timeout:45000});
  await page.waitForFunction(()=>document.querySelector('#battleScreen')?.classList.contains('active')&&window.BB_LANDSCAPE_TEST?.snapshot().mapReady,{},{timeout:45000});
  await page.waitForFunction(()=>{const c=document.querySelector('#game'),b=document.querySelector('#battleScreen'),r=c.getBoundingClientRect();return b.classList.contains('visible')&&Number(getComputedStyle(b).opacity)>.99&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===c});
  const result=await page.evaluate(()=>{
   const s=window.BB_LANDSCAPE_TEST.snapshot(),r=document.querySelector('#game').getBoundingClientRect(),d=document.querySelector('#bbBattleDock').getBoundingClientRect(),f=document.querySelector('#bbBattleField').getBoundingClientRect();
   return {...s,canvas:{w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom},dock:{left:d.left,width:d.width},field:{left:f.left,right:f.right,top:f.top,bottom:f.bottom},viewport:{w:innerWidth,h:innerHeight}};
  });
  assert.equal(result.width,960);assert.equal(result.height,540);assert.equal(result.mode,'landscape');
  assert.ok(result.players.length>=3&&result.enemies.length>=1);
  assert.ok(Math.abs(result.canvas.w/result.canvas.h-16/9)<0.02,'Canvas must remain undistorted');
  assert.ok(result.canvas.left>=result.field.left-2&&result.canvas.right<=result.field.right+2&&result.canvas.top>=result.field.top-2&&result.canvas.bottom<=result.field.bottom+2,'Canvas must fit battlefield');
  assert.ok(result.dock.width>=100&&result.dock.left>=result.field.right-2,'Side dock must not cover battlefield');
  assert.ok([...result.players,...result.enemies].every(p=>p.x>=result.bounds.left&&p.x<=result.bounds.right&&p.y>=result.bounds.top&&p.y<=result.bounds.bottom),'Spawns must be on bridge floor');
  await page.screenshot({path:'test-artifacts/landscape-'+name+'.png'});
  await page.evaluate(() => {
    const style = document.documentElement.style;
    style.setProperty('--bb-safe-left','47px');
    style.setProperty('--bb-safe-right','47px');
    style.setProperty('--bb-safe-bottom','21px');
  });
  for (const [width,height] of [[390,844],[844,320],[932,430],[667,375]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => {
      const rect = id => document.getElementById(id).getBoundingClientRect();
      const c = rect('game'), dock = rect('bbBattleDock');
      return Math.abs(visualViewport.width-w)<1 && Math.abs(visualViewport.height-h)<1 &&
        c.width>100 && Math.abs(c.width/c.height-16/9)<.01 &&
        c.left>=46 && c.bottom<=h-20 && c.right<=dock.left+1 && dock.right<=w-46;
    },[width,height]);
    const point = await page.evaluate(() => {
      const r = document.getElementById('game').getBoundingClientRect();
      return inputPoint({clientX:r.left+r.width*.75,clientY:r.top+r.height*.8});
    });
    assert.ok(Math.hypot(point.x-720,point.y-432)<.01);
  }
  assert.equal(await page.evaluate(() => {
    localStorage.setItem('blazing.progression.v1','preview');
    localStorage.clear();
    return localStorage['blazing.progression.v1'];
  }), '{"coins":12345}');
  assert.deepEqual(errors,[],'Unexpected browser runtime errors');
  console.log(name+' landscape geometry and battle entry PASS');
 }finally{await browser.close()}
}
