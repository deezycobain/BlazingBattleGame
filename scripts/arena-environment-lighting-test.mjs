import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { chromium, webkit } from 'playwright';
const folder='assets/maps/experiments/';
const {maps}=JSON.parse(await fs.readFile(folder+'cinematic-v5/manifest.json','utf8'));
assert.equal(maps.length,8);
const runtime=await fs.readFile('runtime/rendering/experiments/arena-environment-lighting.js','utf8');
// Deterministic strip: only the leftmost 25% is blue/dark. The original
// central world origin is 240 units into the new 1440-wide panoramic plate.
const strip=new Uint8ClampedArray(256*144*4);
for(let n=0;n<256*144;n++)strip.set(n%256<64?[10,24,65,255]:[200,180,140,255],n*4);
const maskSandbox={window:{},document:{createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:strip})})})}};
vm.runInNewContext(runtime,maskSandbox);
const maskApi=maskSandbox.window.BlazingArenaLighting;
assert.ok(maskApi.prepare({naturalWidth:3072,naturalHeight:1152},{thresholds:[60,120,0,20]},1440,540,-240));
assert.ok(maskApi.shadeAt(-200,400)>.9&&maskApi.shadeAt(200,400)<.1,'panoramic shade uses the actual centered art origin');
assert.equal(maskApi.snapshot().worldLeft,-240);
console.log('Panoramic lighting projection PASS: left wing dark, center lit.');
const engine=await fs.readFile('runtime/combat/arena-encounters.js','utf8');
const sandbox={window:{}};vm.runInNewContext(engine,sandbox);
const director=sandbox.window.BlazingArenaEncounters;
for(const original of maps){
  for(const map of [original,...(original.wide?[{...original,walkBounds:original.wide.walkBounds}]:[])]){
  for(let seed=0;seed<150;seed++){
    const state={pairs:Array.from({length:3},()=>({units:[{hp:1}]}))};
    const plan=director.generate({seed,mapId:map.id,forceWaves:3});
    director.begin(state,plan,map.walkBounds);
    for(let wave=0;wave<3;wave++){
      const actors=[...state.pairs,...state.enemies],b=map.walkBounds;
      assert.ok(actors.every(a=>a.x>=b.left&&a.x<=b.right&&a.y>=b.top&&a.y<=b.bottom));
      for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++)
        assert.ok(Math.hypot(actors[i].x-actors[j].x,actors[i].y-actors[j].y)>=65.99);
      state.enemies.forEach(e=>e.hp=0);
      if(wave<2)assert.equal(director.advance(state,b),true);
    }
  }
}
}
console.log('V5 original and panoramic bounds: 2,250 seeded encounters / 6,750 waves pass');
for (const [name,engine] of Object.entries({chromium,webkit})) {
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch(name==='chromium'&&process.env.BB_CHROMIUM_PATH?{executablePath:process.env.BB_CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    const page=await browser.newPage({viewport:{width:844,height:390}});
    await page.setContent('<canvas id="field" width="960" height="540"></canvas>');
    await page.addScriptTag({content:runtime});
    for(const map of maps)for(const art of [map,...(map.wide?[map.wide]:[])]){
      const mime=art.file.endsWith('.jpeg')?'image/jpeg':art.file.endsWith('.png')?'image/png':'image/webp';
      const data='data:'+mime+';base64,'+(await fs.readFile(folder+art.file)).toString('base64');
      const result=await page.evaluate(async ({data,map,art})=>{
        const image=new Image();image.src=data;await image.decode();
        const lighting=window.BlazingArenaLighting;
        const worldWidth=art.width/art.height*540;
        const ready=lighting.prepare(image,map.lighting,worldWidth,540,(960-worldWidth)/2);
        const sprite=document.createElement('canvas');sprite.width=80;sprite.height=120;
        const s=sprite.getContext('2d');s.fillStyle='#eee8db';s.fillRect(10,10,60,100);
        const frame=new Image();frame.src=sprite.toDataURL();await frame.decode();
        const ctx=document.getElementById('field').getContext('2d');
        // Compare actual actor pixels at identified sunlit and shaded Tokyo locations.
        const sun={x:480,y:340}, shade={x:770,y:420};
        function pixel(actor){
          ctx.clearRect(0,0,960,540);lighting.draw(ctx,actor,frame,0,0,80,120);
          return Array.from(ctx.getImageData(40,60,1,1).data);
        }
        const lightSample=lighting.shadeAt(sun.x,sun.y+12),darkSample=lighting.shadeAt(shade.x,shade.y+12);
        const lit=pixel(sun), dark=pixel(shade);
        for(let i=0;i<100;i++)pixel(shade);
        const cached=lighting.snapshot();
        lighting.setEnabled(false);const off=pixel(shade);const offShade=lighting.shadeAt(shade.x,shade.y+12);
        const transparent=ctx.getImageData(0,0,1,1).data[3];
        lighting.setEnabled(true);
        return {ready,width:image.naturalWidth,height:image.naturalHeight,lightSample,darkSample,lit,dark,off,offShade,transparent,cached};
      },{data,map,art});
      assert.ok(result.ready&&result.width===art.width&&result.height===art.height,map.id);
      assert.equal(result.cached.worldLeft,(960-art.width/art.height*540)/2);
      assert.equal(result.offShade,0);
      assert.deepEqual(result.off,[238,232,219,255]);
      assert.equal(result.transparent,0);
      assert.ok(result.cached.pixels<=3_000_000);
      if(map.id==='tokyo-beyond'){
        assert.ok(result.lightSample<.2&&result.darkSample>.8,JSON.stringify(result));
        assert.ok(result.dark[0]<result.lit[0]-40,'shadow must tint an actual body pixel');
        assert.ok(result.cached.hits>=99,'repeated shaded frames reuse the cached tint');
      }
      console.log(name,map.id,JSON.stringify({ready:result.ready,sun:result.lightSample,shadow:result.darkSample,cache:result.cached}));
    }
  }finally{await browser.close()}
}
