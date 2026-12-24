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
          await page.waitForFunction(()=>document.querySelectorAll('#bbBattleDock .bb-chakra-rail').length===3);
          const hud=await page.evaluate(()=>{
            const dock=document.getElementById('bbBattleDock'),jutsu=dock.querySelector('.bb-worn-jutsu');
            const rect=el=>{const {left,top,right,bottom,width,height}=el.getBoundingClientRect();return {left,top,right,bottom,width,height}};
            const cards=[...dock.querySelectorAll('.bb-dock-unit')].map(card=>{
              const amount=card.querySelector('.bb-chakra-value').textContent;
              const [value,max]=amount.split('/').map(Number);
              const rail=card.querySelector('.bb-chakra-rail');
              return {rect:rect(card),value,max,slots:rail.children.length,filled:rail.querySelectorAll('.filled').length};
            });
            return {background:getComputedStyle(dock).backgroundImage,dock:rect(dock),field:rect(document.getElementById('bbBattleField')),cards,
              turns:rect(dock.querySelector('.bb-dock-turns')),jutsu:rect(jutsu),cost:jutsu.querySelector('.bb-jutsu-cost').textContent,
              disabled:jutsu.disabled,canonicalDisabled:document.getElementById('jutsu').disabled,
              canonicalCost:document.getElementById('jutsu').dataset.bbJutsuCost,
              pause:rect(document.getElementById('bbBattlePauseButton')),full:rect(document.getElementById('bbIronveilFullscreen'))};
          });
          assert.ok(!hud.background.includes('url('),'arena HUD uses material surfaces, not stretched scroll textures');
          assert.equal(hud.cards.length,3);
          assert.equal(hud.disabled,hud.canonicalDisabled);
          if(hud.cost.endsWith(' CHAKRA'))assert.equal(hud.cost,hud.canonicalCost+' CHAKRA');
          for(const card of hud.cards){
            assert.equal(card.slots,Math.min(16,card.max));
            assert.equal(card.filled,card.max?Math.round(card.value/card.max*card.slots):0);
            assert.ok(card.rect.height>=43.5&&card.rect.bottom<=hud.dock.bottom+.5);
            assert.ok(card.rect.top>=hud.turns.bottom-.5&&card.rect.right<=hud.jutsu.left+.5);
          }
          assert.ok(hud.jutsu.height>=43.5&&hud.jutsu.width>=43.5);
          assert.ok(hud.field.bottom<=hud.dock.top+.5);
          assert.ok(hud.pause.width>=44&&hud.full.width>=44);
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
