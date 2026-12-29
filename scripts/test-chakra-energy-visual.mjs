import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium,webkit} from 'playwright';

// Actual HUD CSS, SVG creation, animation timelines and official image bytes,
// with a small isolated state fixture. No gameplay or art stubs for Chakra.
const load=p=>fs.readFileSync(p,'utf8');
const full=load('runtime/ui/battle/battle-dock.js');
const sync=full.slice(full.indexOf('function chakraGradient('),full.indexOf('function statusLabel('));
const art=Object.fromEntries(Object.entries(JSON.parse(load('assets/ui/combat/chakra-bubbles-v1/manifest.json'))).map(([k,p])=>[k,'data:image/webp;base64,'+fs.readFileSync(p).toString('base64')]));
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
  const check=await page.evaluate(async()=>{
   const root=document.querySelector('.bb-dock-unit'),portrait=root.querySelector('.bb-dock-portrait').getBoundingClientRect(),slots=[...root.querySelectorAll('.bb-chakra-art-slot')];
   const orb=slots[1].querySelector('.bb-chakra-art-orb'),glow=slots[1].querySelector('.bb-chakra-art-glow');
   const first=getComputedStyle(orb).transform,firstGlow=getComputedStyle(glow).opacity;
   const detached=slots.every(slot=>{const r=slot.querySelector('.bb-chakra-art-socket').getBoundingClientRect();return r.top+r.height*.12>=portrait.bottom-.5&&r.bottom<=innerHeight});
   await new Promise(r=>setTimeout(r,350));
   return {count:slots.length,detached,rotates:first!==getComputedStyle(orb).transform,breathes:firstGlow!==getComputedStyle(glow).opacity};
  });
  assert.deepEqual(check,{count:4,detached:true,rotates:true,breathes:true},name+' detached living chakra');
  const visual=()=>page.evaluate(()=>[...document.querySelectorAll('.bb-chakra-art-slot')].map(g=>({tier:g.dataset.tier,preview:g.hasAttribute('data-spend'),event:g.getAttribute('data-feedback'),flash:Number(getComputedStyle(g.querySelector('.bb-chakra-art-flash')).opacity),motion:getComputedStyle(g.querySelector('.bb-chakra-art-orb')).animationName})));
  await page.evaluate(()=>window.update(4,2));
  let slots=await visual();
  assert.equal(slots.filter(s=>s.preview&&s.motion==='bbChakraPreviewCore').length,2);
  assert.equal(slots.filter(s=>s.event).length,0,'preview is not spending');
  await page.evaluate(()=>window.update(4));
  await page.evaluate(()=>window.update(0));
  await page.waitForTimeout(600);
  slots=await visual();
  assert.ok(slots.every(s=>s.tier==='empty'&&s.event==='spend'&&s.flash>.08),name+' spend outline still visible after 600ms');
  await page.waitForTimeout(700);await page.evaluate(()=>window.update(0));
  assert.ok((await visual()).every(s=>s.event===null&&s.flash===0));
  await page.evaluate(()=>window.update(1));
  await page.waitForTimeout(400);
  slots=await visual();
  assert.ok(slots[1].event==='gain'&&slots[1].flash>.1,name+' gain still visible after 400ms');
  await page.evaluate(()=>window.update(8));
  assert.ok((await visual()).every(s=>s.tier==='crimson'&&s.motion==='bbChakraArtSpin'));
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.ok((await visual()).every(s=>s.motion==='none'),name+' reduced motion');
  console.log(name+' Chakra energy visuals PASS: geometry, spin, glow, preview, spend/gain duration, crimson, reduced motion');
 }finally{await browser.close()}
}
