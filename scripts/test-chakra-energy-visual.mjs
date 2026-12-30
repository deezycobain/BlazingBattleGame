import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium,webkit} from 'playwright';

// Actual HUD CSS, SVG creation, animation timelines and official image bytes,
// with a small isolated state fixture. No gameplay or art stubs for Chakra.
const load=p=>fs.readFileSync(p,'utf8');
const full=load('runtime/ui/battle/battle-dock.js');
const sync=full.slice(full.indexOf('function chakraGradient('),full.indexOf('function statusLabel('));
const art=Object.fromEntries(Object.entries(JSON.parse(load('assets/ui/combat/chakra-four-bubble-v3/manifest.json'))).map(([k,p])=>[k,'data:image/webp;base64,'+fs.readFileSync(p).toString('base64')]));
const sheets=['runtime/ui/widescreen/layout.css','runtime/ui/widescreen/arena-premium-hud.css','runtime/ui/widescreen/floating-tactical-hud.css','runtime/ui/battle/battle-dock.css'].map(load).join('\n');
const local=process.env.BB_LOCAL_CHROMIUM;
for(const [name,engine] of local?[['chromium',chromium]]:[['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch(local?{executablePath:local,args:['--no-sandbox']}:{});
 try {
  const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'no-preference'});
  await page.setContent('<html data-bb-widescreen data-bb-ironveil data-bb-floating-tactical><head></head><body><div id="battleScreen" class="active"><div id="bbBattleDock"><div class="bb-dock-team"><button class="bb-dock-unit active"><span class="bb-dock-portrait"><span class="bb-reserve-portrait" hidden></span></span></button></div></div></div></body></html>');
  await page.addStyleTag({content:sheets+'\nhtml{--wide-safe-top:0px;--wide-safe-bottom:0px;--wide-safe-right:0px;--wide-safe-left:0px;} body{background:#253649}'});
  await page.evaluate(art=>{window.BB_CHAKRA_ART=art;window.BlazingChakra={available:()=>true}},art);
  await page.addScriptTag({content:'const landscape=matchMedia("(orientation:landscape)"),reducedMotion=matchMedia("(prefers-reduced-motion:reduce)");'+sync+'; const fixture=document.querySelector(".bb-dock-unit"),actor={name:"QA",chakra:4,maxChakra:8};window.update=(v,c=0)=>{actor.chakra=v;syncChakra(fixture,actor,null,c)};window.update(4);'});
  for(const bg of ['#a13b35','#e5cfa3']){
   await page.evaluate(bg=>{document.body.style.background=bg;window.update(4)},bg);
   const report=await page.evaluate(async()=>{
    const root=document.querySelector('.bb-dock-unit'),p=root.querySelector('.bb-dock-portrait').getBoundingClientRect();
    const slots=[...root.querySelectorAll('.bb-chakra-art-slot')].sort((a,b)=>+a.dataset.rank-+b.dataset.rank);
    const atlas=slots[0].querySelector('.bb-chakra-live-atlas');
    const frames=[];for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,90));frames.push(Number(atlas.dataset.frame))}
    const phase=slots.map(g=>(Number(g.querySelector('.bb-chakra-live-atlas').dataset.frame)-Number(atlas.dataset.frame)+24)%24);
    const sampled=frames.every(f=>Number.isInteger(f)&&f>=0&&f<24)&&new Set(frames).size>=6;
    return {count:slots.length,phase,advances:sampled,geometry:slots.every(g=>g.querySelector('.bb-chakra-art-orb').getAttribute('viewBox')==='-16 -16 160 160'&&g.querySelector('.bb-chakra-live-atlas').getAttribute('transform')!==null),within:slots.every(g=>{const r=g.querySelector('.bb-chakra-art-socket').getBoundingClientRect();return r.top+r.height/2>p.top+p.height/2&&r.bottom<=innerHeight&&r.left>=0}),halo:getComputedStyle(root.querySelector('.bb-chakra-ready-halo')).visibility};
   });
   assert.deepEqual(report,{count:4,phase:[0,6,12,18],advances:true,geometry:true,within:true,halo:'hidden'},name+' wrapped 12fps atlas');
   await page.evaluate(()=>window.update(8,4));await page.waitForTimeout(450);await page.evaluate(()=>window.update(8,4));
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.bb-chakra-art-slot')].every(g=>g.dataset.tier==='charged'&&g.hasAttribute('data-spend')&&g.querySelector('.bb-chakra-art-ultimate').hasAttribute('data-visible'))&&getComputedStyle(document.querySelector('.bb-chakra-ready-halo')).visibility==='visible'));
   await page.evaluate(()=>window.update(6,1));await page.waitForTimeout(450);await page.evaluate(()=>window.update(6,1));
   assert.equal(await page.locator('.bb-chakra-art-slot[data-spend]').count(),1);
   assert.equal(await page.locator('.bb-chakra-art-slot[data-dim]').count(),3);
   assert.equal(await page.locator('.bb-chakra-art-ultimate[data-visible]').count(),2);
   assert.equal(await page.locator('.bb-chakra-ready-halo').evaluate(h=>getComputedStyle(h).visibility),'hidden');
   await page.evaluate(()=>window.update(0));assert.equal(await page.locator('.bb-chakra-art-orb[data-visible]').count(),0);
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>window.update(8));
  assert.equal(await page.locator('.bb-chakra-live-atlas').first().evaluate(a=>getComputedStyle(a).display),'none');
  assert.equal(await page.locator('.bb-chakra-still').first().evaluate(a=>getComputedStyle(a).display),'block');
  console.log(name+' V3 chakra art PASS: asset geometry, 24 frames/2s, phase, preview, halo, bright/red backgrounds, reduced motion');
 }finally{await browser.close()}
}

