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
      await context.addInitScript(()=>{window.__BB_ARENA_CLASSIC_FIXTURE=true;window.__BB_LEGACY_HUD=true});
      try{
        const page=await context.newPage();
        const errors=[],retiredRequests=[];
        page.on('request',request=>{if(/\/assets\/maps\/(level|boss|blazing-road)\//.test(request.url()))retiredRequests.push(request.url())});
        page.on('pageerror',error=>errors.push(error.message));
        const choose=selector=>mobile?page.locator(selector).tap({timeout:15000}):page.locator(selector).click({timeout:15000});
        for(const id of ids){
          await page.goto(base+'/ironveil-qa.html',{waitUntil:'domcontentloaded'});
          await choose('[data-arena-map="'+id+'"]');
          await page.waitForFunction(id=>window.BlazingIronveil?.selectedMap.id===id,id);
          await page.locator('[data-arena-map="'+id+'"][aria-pressed="true"]').waitFor();
          assert.deepEqual(await page.locator('[data-arena-map]').evaluateAll(items=>items.map(item=>item.dataset.arenaMap)),['ironveil','moonveil','ashline',...ids,'crimson-colossus','arcane-academy','absolute-zero','tokyo-beyond','petrified-kingdom','nether-court','hollow-village','ashen-expanse','void-citadel','crimson-eclipse','imperial-district','astral-sanctuary','jade-sanctuary']);
          assert.equal(await page.locator('[data-display-toggle], #bbIronveilFullscreen').count(),0,'no fullscreen controls in the arena');
          // The dedicated QA return is now intentional. Require that exact
          // route and keep the ban on every other main/legacy entry.
          const links=await page.locator('#bbIronveilLauncher a').evaluateAll(items=>items.map(item=>item.getAttribute('href')));
          assert.deepEqual(links.sort(),['ironveil-layered.html','widescreen-qa.html'],'only QA return and explicit Exit QA links');
          assert.equal(await page.locator('#bbIronveilLauncher .bb-arena-qa-menu[href="widescreen-qa.html"]').count(),1,'one full-game QA return');
          assert.equal(await page.evaluate(()=>window.BlazingIronveil.selectedMap.file),'cinematic-v4/'+id+'/background.webp');
          await page.waitForFunction(()=>window.BlazingIronveil?.snapshot().loadState==='cinematic');
          assert.ok(await page.evaluate(()=>window.BlazingIronveil.flatURL.startsWith('blob:')));
          await choose('#bbIronveilStart');
          await page.waitForFunction(()=>eval('S.phase==="player"'));
          const legacyPreloads=await page.evaluate(()=>[eval('LEVEL1_PORTRAIT_MAP.src'),eval('ANUBIS_PORTRAIT_MAP.src')]);
          assert.ok(legacyPreloads.every(src=>!src||src.includes('/assets/maps/experiments/ironveil-bridge-preview.webp')),'legacy map image preloads must use the landscape backup');
          await page.waitForFunction(()=>document.querySelectorAll('#bbBattleDock .bb-chakra-rail').length===3);
          // The approved lacquer artwork is decoded once per page, not recreated
          // during animation or battle. Verify production paths and sprite alpha.
          const artFiles=['lacquer','ripple-engraving','seat-normal','seat-gold','seat-cyan','portrait-mask','portrait-rim-normal','portrait-rim-gold','portrait-rim-cyan','jutsu-normal','jutsu-gold','jutsu-cyan','turn-tab','utility-shell'];
          const decoded=await page.evaluate(async files=>Promise.all(files.map(async name=>{
            const img=new Image();img.src='assets/ui/combat/lacquer-rail-v1/'+name+'.png';await img.decode();return img.naturalWidth>0&&img.naturalHeight>0;
          })),artFiles);
          assert.ok(decoded.every(Boolean),'all original lacquer assets decode');
          // The dock synchronizes on its own animation tick; player phase can
          // be visible before the selected class has been painted. Wait for it.
          await page.waitForFunction(()=>document.querySelectorAll('#bbBattleDock .bb-dock-unit.active').length===1);
          const hud=await page.evaluate(()=>{
            const dock=document.getElementById('bbBattleDock'),jutsu=dock.querySelector('.bb-worn-jutsu');
            const rect=el=>{const {left,top,right,bottom,width,height}=el.getBoundingClientRect();return {left,top,right,bottom,width,height}};
            const cards=[...dock.querySelectorAll('.bb-dock-unit')].map(card=>{
              const amount=card.querySelector('.bb-chakra-value');
              const [value,max]=amount.textContent.split('/').map(Number);
              const rail=card.querySelector('.bb-chakra-rail');
              const name=card.querySelector('small'),portrait=card.querySelector('.bb-active-art'),style=getComputedStyle(portrait);
              const segments=[...rail.children].map(rect);const reserve=card.querySelector(':scope > .bb-reserve-portrait:not([hidden])');
              return {rect:rect(card),name:rect(name),background:getComputedStyle(card).backgroundImage,active:card.classList.contains('active'),
                reserve:reserve?rect(reserve):null,portraitMask:style.maskImage||style.webkitMaskImage,value,max,slots:rail.children.length,filled:rail.querySelectorAll('.filled').length,
                rail:rect(rail),segments,railVisible:getComputedStyle(rail).display!=='none',
                numericHidden:getComputedStyle(amount).display==='none',orbHidden:getComputedStyle(amount.parentElement,'::before').content==='none',
                reserveNumericHidden:getComputedStyle(card.querySelector('.bb-reserve-chakra')).display==='none',
                iconRadius:rail.firstElementChild?getComputedStyle(rail.firstElementChild).borderRadius:null,
                accessibleCount:card.getAttribute('aria-label')};
            });
            return {background:getComputedStyle(dock).backgroundImage,engraving:getComputedStyle(dock,'::before').backgroundImage,
              jutsuArt:getComputedStyle(jutsu).backgroundImage,dock:rect(dock),field:rect(document.getElementById('bbBattleField')),cards,
              turns:rect(dock.querySelector('.bb-dock-turns')),jutsu:rect(jutsu),cost:jutsu.querySelector('.bb-jutsu-cost').textContent,
              disabled:jutsu.disabled,canonicalDisabled:document.getElementById('jutsu').disabled,
              canonicalCost:document.getElementById('jutsu').dataset.bbJutsuCost,
              pause:rect(document.getElementById('bbBattlePauseButton')),fullscreen:!!document.getElementById('bbIronveilFullscreen')};
          });
          assert.ok(hud.background.includes('lacquer-rail-v1/lacquer.png')&&!hud.background.includes('worn-scroll'),'approved lacquer replaces stretched scroll textures');
          assert.ok(hud.engraving.includes('ripple-engraving.png'),'engraving stays on the single continuous rail');
          assert.ok(hud.jutsuArt.includes('lacquer-rail-v1/jutsu-'),'sculpted action artwork');
          assert.equal(hud.cards.filter(card=>card.active).length,1,'one highlighted live combatant');
          assert.equal(hud.cards.length,3);
          assert.equal(hud.disabled,hud.canonicalDisabled);
          if(hud.cost.endsWith(' CHAKRA'))assert.equal(hud.cost,hud.canonicalCost+' CHAKRA');
          // Seat art is stretched to the card's box. Compute its right-hand
          // cubic Bezier seam (from author-arena-lacquer-kit.cjs) at the bottom
          // of the round chakra icons, rather than bounding the full card.
          const cubic=(a,b,c,d,t)=>a*(1-t)**3+3*b*(1-t)**2*t+3*c*(1-t)*t*t+d*t**3;
          const seamRightAt=(box,y)=>{
            const target=Math.max(5,Math.min(106,112*(y-box.top)/box.height));let lo=0,hi=1;
            for(let i=0;i<24;i++){const t=(lo+hi)/2;if(cubic(5,5,104,106,t)<target)lo=t;else hi=t;}
            return box.left+box.width*cubic(507,456,447,390,(lo+hi)/2)/512;
          };
          for(const card of hud.cards){
            assert.ok(card.background.includes('lacquer-rail-v1/seat-'),'curved seat artwork is present');
            if(card.active)assert.ok(card.background.includes('seat-gold.png')||card.background.includes('seat-cyan.png'),'selected/armed skin matches live unit');
            assert.ok(card.portraitMask.includes('portrait-mask.png'),'portrait mask loaded');
            assert.ok(card.name.width>0&&card.name.right<=card.rect.right+.5);
            if(card.reserve){
              assert.ok(card.reserve.width>=43.5&&card.reserve.height>=43.5,'reserve hit target remains large');
              assert.ok(card.name.right<=card.reserve.left+.5&&card.rail.right<=card.reserve.left+.5,'reserve has its own column, never overlaps name or chakra');
            }
            assert.equal(card.slots,Math.min(16,card.max));
            assert.equal(card.filled,card.max?Math.round(card.value/card.max*card.slots):0);
            assert.ok(card.numericHidden&&card.orbHidden&&card.reserveNumericHidden,'no duplicate numeric counter or decorative orb');
            assert.ok(card.accessibleCount.includes('chakra '+card.value+' of '+card.max),'exact chakra remains accessible');
            if(card.slots)assert.ok(card.railVisible&&card.iconRadius==='50%','only simple round charge icons remain visible');
            if(card.railVisible&&card.slots){
              assert.ok(card.segments.every(segment=>segment.width>0&&segment.height>0&&Math.abs(segment.width-segment.height)<1),'all chakra icons remain visible and round');
              const right=Math.max(...card.segments.map(segment=>segment.right));
              const bottom=Math.max(...card.segments.map(segment=>segment.bottom));
              assert.ok(right<=seamRightAt(card.rect,bottom)-2,'chakra icons must stay inside the sculpted seat seam');
            }
            assert.ok(card.rect.height>=43.5&&card.rect.bottom<=hud.dock.bottom+.5);
            assert.ok(card.rect.top>=hud.turns.bottom-.5&&card.rect.right<=hud.jutsu.left+.5);
          }
          assert.ok(hud.jutsu.height>=43.5&&hud.jutsu.width>=43.5);
          assert.ok(hud.field.bottom<=hud.dock.top+.5);
          assert.ok(hud.pause.width>=44&&hud.pause.height>=44&&!hud.fullscreen);
          const actorCount=await page.evaluate(()=>eval('S.pairs.filter(pairRenderable).length+S.enemies.filter(e=>e.hp>0||renderWhileKO(e.name)).length'));
          await page.waitForFunction(n=>window.BlazingArenaShadows?.snapshot().projected>=n,actorCount);
          const geometry=await page.evaluate(()=>({
            bounds:eval('({...BATTLE_BOUNDS})'),
            nio:!!eval('BATTLE_ROSTER.Nio'),
            itachiRadius:eval("canonicalUnit('Itachi')?.combat?.basic_shape?.r"),
            perspective:[window.BlazingIronveil.actorScale(275),window.BlazingIronveil.actorScale(512)],
            startingChakra:eval('S.pairs.flatMap(p=>p.units).filter(u=>u.name&&u.name!=="—").map(u=>[u.name,u.chakra,u.maxChakra])'),
            layers:window.BlazingIronveil.snapshot().scenicLayers,
            shadows:window.BlazingArenaShadows.snapshot()
          }));
          assert.ok(geometry.nio);
          assert.equal(geometry.itachiRadius,180,'QA Itachi range expanded');
          assert.deepEqual(geometry.perspective,[.88,1.12]);
          assert.ok(geometry.startingChakra.length>=3&&geometry.startingChakra.every(([,value,max])=>value===4&&max===8),'all playable QA units start half-charged: '+JSON.stringify(geometry.startingChakra));
          assert.ok(geometry.shadows.projected>=actorCount,'live player and enemy sprite silhouettes must cast shadows');
          assert.ok(geometry.shadows.contacts>=geometry.shadows.projected,'visible silhouettes must also have foot contact');
          assert.ok(geometry.shadows.cached>0&&geometry.shadows.cached<=128);
          assert.ok(geometry.shadows.profile.alpha>=.35);
          assert.equal(Math.sign(geometry.shadows.profile.x),id==='iron-court'?-1:1);
          assert.deepEqual([geometry.bounds.top,geometry.bounds.bottom],[275,512]);
          assert.equal(geometry.layers.length,2);
          const panorama=await page.evaluate(()=>window.BlazingIronveil.snapshot());
          assert.ok(panorama.flatMaster?.worldWidth>=1566,'decoded true panoramic artwork');
          assert.ok(panorama.edgeReady,'unique foreground atlas decoded');
          assert.ok(panorama.view.width>=960&&panorama.view.width<=panorama.flatMaster.worldWidth,'actual authored span limits walkable world');
          assert.equal(geometry.bounds.left,30+panorama.view.left);
          assert.equal(geometry.bounds.right,930+panorama.view.right-960);
          assert.ok(panorama.view.width>960,'wider viewport reveals authored scenery');
          assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('bbBattleField'),'::before').display),'none','no reflected side wings');
          assert.equal(await page.evaluate(()=>getComputedStyle(document.getElementById('bbBattleField'),'::after').display),'none','no reflected side wings');
          assert.ok(geometry.layers.every(l=>l.ready&&l.opacity>=.4&&l.opacity<=.65));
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
        assert.deepEqual(retiredRequests,[],'arena must not request any archived portrait maps');
        assert.deepEqual(errors,[]);
      }finally{await context.close()}
    }
  }finally{await browser.close()}
}

