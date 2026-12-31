import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium,webkit} from 'playwright';

const load=path=>fs.readFileSync(path,'utf8');
const manifest=JSON.parse(load('assets/ui/combat/chakra-exact-v5/manifest.json'));
const css=['runtime/ui/widescreen/layout.css','runtime/ui/widescreen/arena-premium-hud.css',
 'runtime/ui/widescreen/floating-tactical-hud.css','runtime/ui/battle/battle-dock.css'].map(load).join('\n');
const picker=process.env.BB_SMOKE_BROWSER;
const engines=Object.entries({chromium,webkit}).filter(([name])=>!picker||name===picker);
const states=['0000','1000','1100','1110','1111','2111','2211','2221','2222'];
fs.mkdirSync('test-artifacts',{recursive:true});
for(const [name,engine] of engines){
 const browser=await engine.launch();
 try {
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,reducedMotion:'reduce'});
  await page.route('https://chakra-fixture.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1);
   if(!path)return route.fulfill({contentType:'text/html',body:'<!doctype html><html data-bb-widescreen data-bb-ironveil data-bb-floating-tactical><head></head><body><div id="battleScreen" class="active"><div id="bbBattleDock"><div class="bb-dock-team"></div></div></div></body></html>'});
   if(![...Object.values(manifest),'assets/characters/itachi/art/itachi_full_art.png'].includes(path))return route.abort();
   return route.fulfill({path});
  });
  await page.goto('https://chakra-fixture.test/');
  await page.addStyleTag({content:css+'\nhtml{--wide-safe-top:0px;--wide-safe-bottom:0px;--wide-safe-right:0px;--wide-safe-left:0px;} #battleScreen,#bbBattleDock{background:transparent!important}'});
  await page.evaluate(art=>{
   window.BB_CHAKRA_ART=art;
   window.BLAZING_UNIT_DATA={};
   const match=window.matchMedia.bind(window);
   window.matchMedia=query=>{
    const media=match(query);
    if(query==='(prefers-reduced-motion: reduce)'&&!window.hudMotionQuery)window.hudMotionQuery=media;
    return media;
   };
  },manifest);
  for(const path of ['runtime/combat/chakra-system.js','runtime/ui/battle/chakra-hud.js'])await page.addScriptTag({content:load(path)});
  await page.evaluate(()=>{
   window.actors=[0,1,2].map(index=>{
    const seat=document.createElement('button');
    seat.className='bb-dock-unit';
    seat.innerHTML='<span class="bb-dock-portrait"><img class="bb-active-art" src="assets/characters/itachi/art/itachi_full_art.png" alt=""><span class="bb-dock-element fire">F</span></span>';
    document.querySelector('.bb-dock-team').append(seat);
    const definition={id:'qa'+index,combat:{chakra_max:8},abilities:{jutsu:{cost:3},ultimate:{cost:8}}};
    window.BLAZING_UNIT_DATA[definition.id]=definition;
    const unit={unit_id:definition.id,chakra:0,maxChakra:8,hp:100,maxHp:100};
    window.BlazingChakra.initialize(unit);
    return {seat,unit,definition,scope:{},paused:false,dead:false};
   });
   window.update=(index,value,cost=0,spend=0)=>{
    const {seat,unit,definition,scope,paused,dead}=window.actors[index];
    unit.chakra=value;
    if(cost)definition.abilities.ultimate.cost=cost;
    window.BlazingChakraHud.sync(seat,unit,scope,window.BlazingChakra.cost(unit,'ultimate'),spend,paused,dead);
   };
   window.read=index=>{
    const {seat}=window.actors[index],ring=seat.querySelector('.bb-chakra-ring'),halo=seat.querySelector('.bb-chakra-ready-halo');
    const groups=[...ring.querySelectorAll('.bb-chakra-art-slot')];
    const sockets=groups.slice().sort((a,b)=>a.dataset.rank-b.dataset.rank);
    return {value:+ring.dataset.chakra,stage:+halo.dataset.stage,ready:halo.parentNode.hasAttribute('data-ready'),
     order:groups.map(g=>+g.dataset.rank),levels:sockets.map(g=>({empty:0,blue:1,charged:2})[g.dataset.tier]).join(''),
     next:sockets.findIndex(g=>g.querySelector('.bb-chakra-art-next').hasAttribute('data-visible')),
     rose:sockets.filter(g=>g.querySelector('.bb-chakra-art-ultimate').hasAttribute('data-visible')).length,
     spend:sockets.map(g=>[+g.dataset.spendBlue||0,+g.dataset.spendCrimson||0]),
     phase:sockets.map(g=>+g.querySelector('.bb-chakra-live-atlas').dataset.frame),
     aligned:sockets.every(g=>{
      const socket=g.querySelector('.bb-chakra-art-socket');
      return ['orb','ultimate','next','preview'].every(layer=>['x','y','width','height'].every(key=>
       g.querySelector('.bb-chakra-art-'+layer).getAttribute(key)===socket.getAttribute(key)));
     })};
   };
  });
  for(const cost of [5,6,7,8])for(let value=0;value<=8;value++){
   const row=await page.evaluate(([value,cost])=>{window.update(0,value,cost);return window.read(0)},[value,cost]);
   assert.deepEqual([row.value,row.stage,row.ready,row.order,row.levels,row.next,row.rose,row.aligned],
    [value,Math.max(0,value-4),value>=cost,[0,3,1,2],states[value],value===8?-1:value%4,value>=cost?value-4:0,true]);
  }
  const combined=await page.evaluate(()=>{window.update(0,8,6,6);return window.read(0)});
  assert.deepEqual(combined.spend,[[0,1],[0,1],[1,1],[1,1]]);
  assert.equal(combined.next,-1);
  assert.equal(combined.rose,0);
  const dimmed=await page.evaluate(()=>{window.update(0,8,6,1);return window.read(0)});
  assert.equal(dimmed.rose,3);
  const decoded=await page.evaluate(async()=>{
   const images=await Promise.all(Object.values(window.BB_CHAKRA_ART).map(async path=>{
    const img=new Image();img.src=path;await img.decode();
    return 4*img.naturalWidth*img.naturalHeight;
   }));
   return images.reduce((total,bytes)=>total+bytes,0);
  });
  for(const [i,color] of ['#18242f','#e5cfa3','#a13b35'].entries()){
   await page.evaluate(([i,color])=>{
    document.body.style.background=color;
    [0,1,2].forEach(index=>window.update(index,i*3+index,index===1?5:8));
   },[i,color]);
   const bounds=await page.evaluate(()=>{
    const units=window.actors.map(({seat})=>{
     const p=seat.querySelector('.bb-dock-portrait').getBoundingClientRect(),d=p.width;
     return {left:p.left-.32*d,right:p.right+.32*d,top:p.top-.04*d,bottom:p.bottom+.62*d,d};
    });
    return units.every((u,i)=>u.left>=0&&u.top>=0&&u.bottom<=innerHeight&&u.right<=innerWidth&&u.d>=24&&u.d<=40&&(!i||units[i-1].right<=u.left));
   });
   assert.ok(bounds,'measured mobile alpha bounds clear the viewport and neighboring seats');
   const clearance=await page.evaluate(()=>{
    const portrait=window.actors[0].seat.querySelector('.bb-dock-portrait').getBoundingClientRect();
    return [portrait.left-.32*portrait.width,innerHeight-portrait.bottom-.62*portrait.width];
   });
   assert.ok(clearance.every(px=>px>=8&&px<=14),`lower-left halo clearance: ${clearance}`);
   await page.screenshot({path:`test-artifacts/chakra-v5-${name}-states-${i*3}-${i*3+2}.png`});
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  // WebKit can update a newly constructed query before the HUD's existing
  // MediaQueryList has observed the emulated preference change.
  await page.waitForFunction(()=>window.hudMotionQuery?.matches===false);
  const gained=await page.evaluate(async()=>{
   window.update(0,3,6);
   window.actors[0].scope={};
   window.update(0,3,6);
   const ring=window.actors[0].seat.querySelector('.bb-chakra-ring');
   const counts=[];
   await new Promise((resolve,reject)=>{
    const observer=new MutationObserver(records=>{
     const value=Number(ring.dataset.chakra);
     counts.push(...records.slice(1).map(record=>Number(record.oldValue)),value);
     if(value===6){
      observer.disconnect();
      clearTimeout(deadline);
      resolve();
     }
    });
    const deadline=setTimeout(()=>{
     observer.disconnect();
     reject(new Error('Chakra gain did not reach 6: '+counts.join(',')));
    },4000);
    observer.observe(ring,{attributes:true,attributeOldValue:true,attributeFilter:['data-chakra']});
    window.update(0,6,6);
   });
   return counts;
  });
  assert.deepEqual(gained,[4,5,6]);
  const immediate=await page.evaluate(()=>{
   window.update(0,2,6);
   window.update(0,7,6);
   return window.read(0);
  });
  assert.equal(immediate.ready,false);
  assert.equal(immediate.value,6);
  await page.waitForFunction(()=>window.read(0).value===7&&window.read(0).ready);
  await page.evaluate(()=>{
   window.actors[0].paused=true;
   window.update(0,0);
  });
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>window.read(0).value),7);
  await page.evaluate(()=>{window.actors[0].paused=false;window.update(0,0)});
  await page.waitForFunction(()=>window.read(0).value===0);
  const pacing=await page.evaluate(async()=>{
   window.actors.forEach((actor,index)=>{actor.scope={};window.update(index,8)});
   const sampled=[];
   const gaps=[];
   const until=performance.now()+800;
   let previous=performance.now();
   while(performance.now()<until){
    const now=await new Promise(requestAnimationFrame);
    gaps.push(now-previous);
    previous=now;
    sampled.push(window.read(0).phase);
   }
   return {frames:new Set(sampled.map(row=>row[0])).size,phase:sampled.at(-1),p95:gaps.sort((a,b)=>a-b)[Math.floor(gaps.length*.95)]};
  });
  assert.ok(pacing.frames>=5);
  assert.deepEqual(pacing.phase.map(frame=>(frame-pacing.phase[0]+24)%24),[0,6,12,18]);
  const lifecycle=await page.evaluate(()=>{
   const actor=window.actors[0];
   window.update(0,0);
   actor.dead=true;window.update(0,2);
   const ko=window.read(0);
   actor.dead=false;actor.scope={};window.update(0,5);
   const wave=window.read(0);
   actor.scope={};window.update(0,8);
   const restart=window.read(0);
   actor.seat.remove();
   return [ko.value,wave.value,restart.value];
  });
  assert.deepEqual(lifecycle,[2,5,8]);
  console.log(name+' V5 HUD PASS: mobile bounds, ordered gain and spend, readiness gate, pause, KO, wave, restart, phase and textures. '+JSON.stringify({decodedRGBABytes:decoded,frameGapP95:pacing.p95}));
 }finally{await browser.close()}
}
