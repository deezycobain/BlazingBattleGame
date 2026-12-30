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
   const atlas=slots[1].querySelector('.bb-chakra-live-atlas');
   const first=getComputedStyle(atlas).transform;
   const delays=slots.map(g=>parseFloat(getComputedStyle(g.querySelector('.bb-chakra-live-atlas')).animationDelay));
   const durations=slots.map(g=>parseFloat(getComputedStyle(g.querySelector('.bb-chakra-live-atlas')).animationDuration));
   const pulses=slots.map(g=>parseFloat(getComputedStyle(g.querySelector('.bb-chakra-live-motion')).animationDuration));
   const pulseDelays=slots.map(g=>parseFloat(getComputedStyle(g.querySelector('.bb-chakra-live-motion')).animationDelay));
   const motion=slots[1].querySelector('.bb-chakra-live-motion'),firstPulse=getComputedStyle(motion).transform;
   const pulseAnimation=getComputedStyle(motion).animationName;
   const noHalo=!root.querySelector('.bb-chakra-art-glow');
   const sameGeometry=slots.every(g=>{const a=g.querySelector('.bb-chakra-art-orb'),b=g.querySelector('.bb-chakra-art-socket');return +a.getAttribute('width')<+b.getAttribute('width')&&[['x','width'],['y','height']].every(([x,w])=>Math.abs(+a.getAttribute(x)+ +a.getAttribute(w)/2- +b.getAttribute(x)- +b.getAttribute(w)/2)<.001)&&!!g.querySelector('.bb-chakra-bezel-rim')});
   const rects=slots.map(g=>g.querySelector('.bb-chakra-art-socket').getBoundingClientRect());
   const mid=portrait.top+portrait.height/2;
   const wrapped=rects.every(r=>r.top+r.height/2>=mid&&r.bottom<=innerHeight&&r.left>=0)&&
    rects[0].top+rects[0].height/2<mid+portrait.height*.36&&rects[1].top+rects[1].height/2>=portrait.bottom-2&&
    rects[3].top+rects[3].height/2<mid+portrait.height*.36;
   let advances=false,pulsesMove=false;
   const deadline=performance.now()+2200;
   while(performance.now()<deadline&&!(advances&&pulsesMove)){
    await new Promise(r=>setTimeout(r,80));
    advances ||= first!==getComputedStyle(atlas).transform;
    pulsesMove ||= firstPulse!==getComputedStyle(motion).transform;
   }
   return {count:slots.length,wrapped,advances,pulsesMove,pulseAnimation,durations,pulses,pulseDelays,delays:noHalo&&new Set(delays).size===4,noHalo,sameGeometry};
  });
  assert.deepEqual(check,{count:4,wrapped:true,advances:true,pulsesMove:true,pulseAnimation:'bbChakraOrganicPulse',durations:[1.46,1.73,1.58,1.89],pulses:[2.2,2.2,2.2,2.2],pulseDelays:[0,.19,.38,.57],delays:true,noHalo:true,sameGeometry:true},name+' wrapped independent live chakra');
  // Sample a shared timeline at the first orb's peak: the leftmost orb
  // should lead, then each successive orb should be smaller.
  const wave=await page.evaluate(()=>{
   const animations=[...document.querySelectorAll('.bb-chakra-live-motion')].map(m=>m.getAnimations()[0]);
   return animations.map(a=>{
    a.pause();a.currentTime=616;
    const m=new DOMMatrix(getComputedStyle(a.effect.target).transform);
    const scale=Math.hypot(m.a,m.b);a.play();return scale;
   });
  });
  assert.ok(wave.every((v,i)=>i===0||wave[i-1]>v),name+' left-to-right wave');
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.bb-chakra-ultimate-spin')].every(g=>getComputedStyle(g).animationName==='none')),name+' no rotation on blue');
  // Confirm actual 6×4 frame transforms including the row transition and loop.
  const frameResult=await page.evaluate(()=>{
   const atlas=document.querySelector('.bb-chakra-live-atlas'),anim=atlas.getAnimations()[0];
   anim.pause();
   const frames=[0,5,6,12,18,23,24].map(i=>{
    anim.currentTime=i*(anim.effect.getTiming().duration/24)+1;
    const m=new DOMMatrix(getComputedStyle(atlas).transform);
    return [m.e,m.f,m.a,m.b,m.c,m.d];
   });
   anim.play();return frames;
  });
  assert.deepEqual(frameResult,[0,5,6,12,18,23,0].map(i=>[-128*(i%6)||0,-128*Math.floor(i/6)||0,1,0,0,1]),name+' exact atlas frame order, no rotation');
  const visual=()=>page.evaluate(()=>[...document.querySelectorAll('.bb-chakra-art-slot')].map(g=>({tier:g.dataset.tier,preview:g.hasAttribute('data-spend'),event:g.getAttribute('data-feedback'),flash:Number(getComputedStyle(g.querySelector('.bb-chakra-art-flash')).opacity),motion:getComputedStyle(g.querySelector('.bb-chakra-live-atlas')).animationName,pulse:getComputedStyle(g.querySelector('.bb-chakra-live-motion')).animationName,dim:Number(getComputedStyle(g.querySelector('.bb-chakra-art-orb')).opacity),outline:g.querySelector('.bb-chakra-art-preview').hasAttribute('data-visible')})));
  await page.evaluate(()=>window.update(4,2));
  let slots=await visual();
  assert.equal(slots.filter(s=>s.preview&&s.motion==='bbChakraLiveFrames'&&s.dim<.5&&s.outline).length,2);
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
  assert.ok(slots[0].event==='gain'&&slots[0].flash>.1,name+' gain still visible after 400ms');
  assert.deepEqual(slots.map(s=>s.tier),['blue','empty','empty','empty'],name+' first charge at left');
  for(let value=2;value<=8;value++){
   await page.evaluate(value=>window.update(value),value);
   assert.deepEqual((await visual()).map(s=>s.tier),Array.from({length:4},(_,i)=>value>=5+i?'crimson':value>=1+i?'blue':'empty'),name+' ordered charge '+value);
  }
  await page.evaluate(()=>window.update(8));
  assert.ok(await page.evaluate(()=>{const h=document.querySelector('.bb-chakra-ready-halo');return h.hasAttribute('data-visible')&&getComputedStyle(h).visibility==='visible'&&getComputedStyle(h).animationName==='bbUltimateHaloBreathe'}),name+' supplied halo visible only when ready');
  await page.evaluate(()=>window.update(7));
  assert.ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.bb-chakra-ready-halo')).visibility==='hidden'));
  await page.evaluate(()=>window.update(8));
  assert.ok((await visual()).every(s=>s.tier==='crimson'&&s.motion==='bbChakraLiveFrames'));
  const spin=await page.evaluate(()=>{
   const g=document.querySelector('.bb-chakra-ultimate-spin'),anim=g.getAnimations()[0];
   anim.pause();anim.currentTime=anim.effect.getTiming().duration/4;
   const m=new DOMMatrix(getComputedStyle(g).transform);
   anim.play();return {name:getComputedStyle(g).animationName,quarter:Math.abs(m.b)};
  });
  assert.equal(spin.name,'bbChakraUltimateSpin');
  assert.ok(spin.quarter>.99,name+' visible crimson quarter-turn');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.bb-chakra-ultimate-spin')].every(g=>getComputedStyle(g).animationName==='none')),name+' reduced motion spin');
  assert.ok((await visual()).every(s=>s.motion==='none'&&s.pulse==='none'),name+' reduced motion');
  if(process.env.BB_HUD_SCREENSHOT)await page.screenshot({path:process.env.BB_HUD_SCREENSHOT});
  console.log(name+' Chakra energy visuals PASS: geometry, 24-cell live atlas, desync, no extra halo, preview, spend/gain duration, crimson, reduced motion');
 }finally{await browser.close()}
}
