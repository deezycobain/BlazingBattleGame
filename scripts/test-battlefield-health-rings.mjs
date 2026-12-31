import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium,webkit} from 'playwright';

const root='assets/ui/combat/whisper-ink-ring/';
const config=JSON.parse(fs.readFileSync(root+'ring_config.json'));
const code=fs.readFileSync('runtime/rendering/battlefield-health-rings.js','utf8');
const name=process.env.BB_SMOKE_BROWSER;
fs.mkdirSync('test-artifacts',{recursive:true});
for(const [engine,browserType] of Object.entries({chromium,webkit})){
 if(name&&name!==engine)continue;
 const browser=await browserType.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
  await page.route('https://battlefield.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><canvas width="844" height="390"></canvas>'});
   return path.startsWith(root)?route.fulfill({path}):route.abort();
  });
  await page.goto('https://battlefield.test');
  await page.evaluate(config=>window.BB_HEALTH_RING_CONFIG=config,config);
  await page.addScriptTag({content:code});
  const result=await page.evaluate(async()=>{
   const ctx=document.querySelector('canvas').getContext('2d'),rings=window.BlazingHealthRings,scope={};
   const art=['ring','ring_elite','pearl_cap','pearl_cap_ring'].map(name=>{
    const i=new Image();i.src='assets/ui/combat/whisper-ink-ring/'+name+'.webp';return i.decode();
   });
   rings.begin(scope,0,false,true);
   await Promise.all(art);
   const sample=(hp,options={},pos={x:100,y:100})=>rings.draw(ctx,{hp,maxHp:100},pos,options);
   const get=g=>g?[g.width,g.height,g.v.alpha,g.v.state.light_arcs,g.v.state.fill,g.v.pulse]:null;
   const states=[get(sample(100,{active:true})),get(sample(75)),get(sample(100)),get(sample(30)),get(sample(10,{enemy:true})),get(sample(0,{enemy:true})),get(sample(50,{enemy:true,targeted:true,elite:true}))];
   const unit={hp:100,maxHp:100};
   const damage=now=>{rings.begin(scope,now,false,false);return rings.draw(ctx,unit,{x:100,y:100},{enemy:true}).v;};
   damage(0);unit.hp=50;const first=damage(1);const mid=damage(126);unit.hp=30;const repeat=damage(135);unit.hp=80;const heal=damage(550);const settled=damage(900);
   for(const [i,color] of ['#39294f','#3a2524','#d7c2a2','#161921'].entries()){
    ctx.fillStyle=color;ctx.fillRect(0,i*97,844,97);
    for(const [j,hp] of [100,75,50,30,10,0].entries()){
     const y=60+i*97,x=90+j*126;
     const ring=sample(hp,{active:j===0,enemy:j>=2,targeted:j===2,elite:j===3},{x,y});
     if(hp>0){ctx.fillStyle='#17212b';ctx.fillRect(x-5,y-32,10,32);}
     rings.cap(ctx,ring);
    }
   }
   rings.begin(scope,950,false,true,'eclipse-of-the-dunes');
   const bright=[rings.stateFor(.75,false,false,false).opacity,rings.stateFor(.3,false,false,false).opacity];
   return {states,bright,first:first.hp,mid:mid.hp,repeat:repeat.ghost,heal:heal.healAge,settled:settled.hp};
  });
  assert.deepEqual(result.states,[
   [88*1.06,42*1.06,1,3,'player',.5],[88*.98,42*.98,.18,0,'player',0],null,
   [88*.98,42*.98,.45,0,'low',0],[88,42,.92,2,'low',.5],null,[112*1.05,52*1.05,1,3,'enemy',.5]
  ]);
  assert.deepEqual(result.bright,[.28,.45]);
  assert.deepEqual([result.first,result.mid,result.repeat,result.heal,result.settled],[1,.75,1,0,.8]);
  await page.screenshot({path:`test-artifacts/whisper-ink-${engine}.png`});
  console.log(engine+' HP ring recipient states, clipping layers, damage, healing and reduced motion PASS');
 }finally{await browser.close()}
}
