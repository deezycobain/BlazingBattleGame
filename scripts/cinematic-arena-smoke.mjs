import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const ids=['crimson-beast-domain','valley-of-the-titans','devastation','iron-court','eclipse-of-the-dunes'];
await fs.mkdir('test-artifacts',{recursive:true});

for(const [name,engine] of Object.entries({chromium,webkit})){
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch();
  try{
    for(const mobile of [true,false]){
      const context=await browser.newContext({viewport:mobile?{width:932,height:430}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
      try{
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        const choose=selector=>mobile?page.locator(selector).tap({timeout:15000}):page.locator(selector).click({timeout:15000});
        for(const id of ids){
          await page.goto(base+'/ironveil-qa.html',{waitUntil:'domcontentloaded'});
          await choose('[data-arena-map="'+id+'"]');
          await page.waitForFunction(id=>window.BlazingIronveil?.selectedMap.id===id,id);
          await page.locator('[data-arena-map="'+id+'"][aria-pressed="true"]').waitFor();
          assert.equal(await page.locator('[data-arena-map]').count(),ids.length+3);
          assert.equal(await page.evaluate(()=>window.BlazingIronveil.selectedMap.file),'cinematic-v4/'+id+'/background.webp');
          await page.waitForFunction(()=>window.BlazingIronveil?.snapshot().loadState==='cinematic');
          assert.ok(await page.evaluate(()=>window.BlazingIronveil.flatURL.startsWith('blob:')));
          await choose('#bbIronveilStart');
          await page.waitForFunction(()=>eval('S.phase==="player"'));
          const actorCount=await page.evaluate(()=>eval('S.pairs.filter(pairRenderable).length+S.enemies.filter(e=>e.hp>0||renderWhileKO(e.name)).length'));
          await page.waitForFunction(n=>window.BlazingArenaShadows?.snapshot().projected>=n,actorCount);
          const geometry=await page.evaluate(()=>({
            bounds:eval('({...BATTLE_BOUNDS})'),
            nio:!!eval('BATTLE_ROSTER.Nio'),
            layers:window.BlazingIronveil.snapshot().scenicLayers,
            shadows:window.BlazingArenaShadows.snapshot()
          }));
          assert.ok(geometry.nio);
          assert.ok(geometry.shadows.projected>=actorCount,'live player and enemy sprite silhouettes must cast shadows');
          assert.ok(geometry.shadows.contacts>=geometry.shadows.projected,'visible silhouettes must also have foot contact');
          assert.ok(geometry.shadows.cached>0&&geometry.shadows.cached<=128);
          assert.ok(geometry.shadows.profile.alpha>=.35);
          assert.equal(Math.sign(geometry.shadows.profile.x),id==='iron-court'?-1:1);
          assert.deepEqual([geometry.bounds.top,geometry.bounds.bottom],[275,512]);
          assert.equal(geometry.layers.length,2);
          assert.ok(geometry.layers.every(l=>l.ready&&l.opacity>0&&l.opacity<=.15));
          await page.waitForFunction(()=>window.BlazingIronveil.snapshot().steamTime>100);
          const before=await page.evaluate(()=>window.BlazingIronveil.snapshot());
          await page.waitForFunction(t=>window.BlazingIronveil.snapshot().steamTime>t+150,before.steamTime);
          const after=await page.evaluate(()=>window.BlazingIronveil.snapshot());
          assert.ok(await page.evaluate(()=>window.BlazingArenaShadows.snapshot().hits>0),'animated shadows must reuse cached frame masks');
          assert.ok(after.scenicLayers.some((l,i)=>Math.abs(l.x-before.scenicLayers[i].x)>.01));
          await page.screenshot({path:'test-artifacts/ironveil-'+name+'-'+(mobile?'touch':'desktop')+'-'+id+'.png'});
          await page.emulateMedia({reducedMotion:'reduce'});
          await page.waitForFunction(()=>!window.BlazingIronveil.snapshot().atmosphere);
          assert.ok(await page.evaluate(n=>window.BlazingArenaShadows.snapshot().projected>=n,actorCount),'reduced motion must preserve grounded shadows');
          await page.waitForFunction(()=>window.BlazingIronveil.snapshot().scenicLayers.every(l=>l.x===0&&l.y===0));
          const t=await page.evaluate(()=>window.BlazingIronveil.snapshot().steamTime);
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          assert.equal(await page.evaluate(()=>window.BlazingIronveil.snapshot().steamTime),t);
          await page.emulateMedia({reducedMotion:'no-preference'});
          console.log(name+' '+(mobile?'touch':'desktop')+' '+id+' PASS');
        }
        assert.deepEqual(errors,[]);
      }finally{await context.close()}
    }
  }finally{await browser.close()}
}
