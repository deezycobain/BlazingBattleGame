import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';

const url=process.env.BB_SMOKE_URL||'http://127.0.0.1:4174/';
const output=process.env.BB_PRECISION_ARTIFACTS||'test-artifacts';
const maps=(process.env.BB_READABILITY_MAPS||'ironveil,void-citadel,absolute-zero,crimson-eclipse').split(',');
await fs.mkdir(output,{recursive:true});

for(const [name,engine] of Object.entries({chromium,webkit})){
 if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   const map=new URLSearchParams(location.search).get('readabilityMap');
   if(map)localStorage.setItem('bbArenaMap',map);
  });
  for(const map of maps){
   const target=new URL(url);
   target.searchParams.set('readabilityMap',map);
   target.searchParams.set('encounterSeed','combat-readability');
   await page.goto(target.href,{waitUntil:'domcontentloaded'});
   await page.locator('#bb-loading-screen').waitFor({state:'hidden',timeout:60000});
   if(process.env.BB_EXPECT_COMMIT)
    assert.equal(await page.evaluate(()=>BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
   const profile=page.locator('#bbHomeProfileGate input');
   if(await profile.isVisible()){
    await profile.fill('Readability QA');
    await page.locator('#bbHomeProfileGate button').tap();
   }
   await page.waitForFunction(()=>window.BlazingArenaLauncher);
   await page.evaluate(()=>BlazingArenaLauncher.open());
   await page.waitForFunction(id=>BlazingIronveil.selectedMap.id===id&&
    ['layered','partial','flat','cinematic'].includes(BlazingIronveil.snapshot().loadState),map,{timeout:90000});
   await page.getByRole('button',{name:'Start battle',exact:true}).tap({timeout:90000});
   await page.waitForFunction(()=>eval('S.phase==="player"'),null,{timeout:60000});

   const actors=await page.evaluate(()=>{
    const s=eval('S'),pair=s.pairs.find(p=>p.units.some(u=>u.name==='Itachi'));
    const unit=pair.units.find(u=>u.name==='Itachi'),template=s.enemies.find(e=>e.hp>0);
    pair.active=pair.units.indexOf(unit);pair.x=325;pair.y=350;unit.chakra=8;
    const make=(x,y)=>({...template,x,y,r:20,hp:1000,maxHp:1000,defense:0,gauge:-99999});
    const enemies=[make(430,330),make(478,372),make(545,338),make(205,430)];
    s.enemies=enemies;s.phase='player';s.anim=null;s.ready={kind:'pair',ref:pair};s.action='normal';
    window.bbReadabilityFixture={pair,unit,enemies};
    return unit.name;
   });
   assert.equal(actors,'Itachi');
   const signal=page.locator('#bbBattleDock [data-bb-active-signal]');
   assert.equal(await signal.count(),0);
   const pause=()=>page.locator('#bbBattlePauseButton').tap();
   const resume=()=>page.getByRole('button',{name:'RESUME',exact:true}).tap();
   const lab=page.locator('[data-bb-design-lab]');
   const open=async()=>{await pause();await lab.locator(':scope > summary').tap()};
   const preset=lab.getByLabel('Experimental preset');
   await open();
   await preset.selectOption('High Contrast Combat');
   await preset.selectOption('Chakra Energy');
   await preset.selectOption('Ultimate Energy');
   await preset.selectOption('Combined Active Indicator');
   await resume();
   await signal.waitFor();
   assert.equal(await signal.count(),1);
   assert.match(await signal.evaluate(el=>el.closest('button').getAttribute('aria-label')),/^Itachi/);

   for(const [tier,color] of Object.entries({basic:'#ffffff',jutsu:'#278bff',ultimate:'#ff254e'})){
    const strokes=await page.evaluate(async tier=>{
     const s=eval('S');
     s.action=tier==='basic'?'normal':'jutsu';s.bbUltimateArmed=tier==='ultimate';
     const {pair,unit}=window.bbReadabilityFixture;
     const ctx=document.getElementById('game').getContext('2d'),original=ctx.stroke;
     const strokes=[];
     ctx.stroke=function(...args){strokes.push([this.strokeStyle,this.lineWidth]);return original.apply(this,args)};
     try{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     }finally{ctx.stroke=original}
     const proxy=eval('attackProxy')(unit);
     const targets=eval('resolvePlayerTargets')(pair,unit,proxy,tier!=='basic',s.bbUltimateArmed?BlazingUltimate.ability(unit):null,false);
     return {strokes,targets:targets.length};
    },tier);
    assert.ok(strokes.targets>0,map+' '+tier+' must confirm an enemy');
    assert.ok(strokes.strokes.some(([tint,width])=>tint===color&&width>=3),map+' '+tier+' colored edge');
    assert.ok(strokes.strokes.some(([tint,width])=>tint==='#101522'&&width>=8),map+' '+tier+' dark understroke');
    await page.screenshot({path:output+'/readability-'+name+'-'+map+'-'+tier+'.png'});
   }

   if(map===maps[0]){
    const legacyUltimateEdge=await page.evaluate(async()=>{
     const s=eval('S'),{unit}=window.bbReadabilityFixture;
     const {name,jutsuShape}=unit,armed=s.bbUltimateArmed;
     const ctx=document.getElementById('game').getContext('2d'),stroke=ctx.stroke;
     let crimson=false;
     unit.name='Labee';
     unit.jutsuShape=eval('canonicalUnit')('Labee').combat.jutsu_shape;
     s.bbUltimateArmed=false;
     ctx.stroke=function(...args){
      crimson||=this.strokeStyle==='#ff254e'&&this.lineWidth>=4;
      return stroke.apply(this,args);
     };
     try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}
     finally{ctx.stroke=stroke;unit.name=name;unit.jutsuShape=jutsuShape;s.bbUltimateArmed=armed}
     return crimson;
    });
    assert.ok(legacyUltimateEdge,'an ultimate in the legacy jutsu slot uses the ultimate color');

    for(const [label,style] of [['Active Aura','Active Aura'],['Active Crown','Active Crown'],['Combined Active Indicator','Combined']]){
     await open();await preset.selectOption(label);await resume();
     assert.equal(await page.evaluate(()=>BlazingDesignLab.get('active','itachi').style),style);
     await signal.waitFor();
    }
    for(const [percent,width] of [[100,440],[130,572],[150,660]]){
     await open();await preset.selectOption('Amaterasu Width '+percent+'%');await resume();
     const boundaries=await page.evaluate(()=>{
      const {pair,unit,enemies}=window.bbReadabilityFixture,s=eval('S'),lead=enemies[0];
      const proxyFor=eval('attackProxy'),hit=eval('hits');
      s.enemies=[lead];
      const result=[];
      for(const side of [1,-1])for(const vertical of [-140,140]){
       lead.x=pair.x+side*130;lead.y=pair.y+vertical;
       const proxy=proxyFor(unit),{w,h,labOffset}=proxy.shape;
       const inside=(forward,y)=>hit(pair,proxy,{x:pair.x+side*forward,y:pair.y+y,r:60});
       result.push([proxy.rotation,w,h,inside(labOffset+w/2-.2,0),inside(labOffset+w/2+.2,0),
        inside(labOffset,h/2-.2),inside(labOffset,h/2+.2)]);
      }
      lead.x=430;lead.y=330;s.enemies=enemies;
      return result;
     });
     assert.deepEqual(boundaries,[0,0,Math.PI,Math.PI].map(angle=>[angle,width,340,true,false,true,false]));
    }

    const left=await page.evaluate(async()=>{
     const {pair,enemies}=window.bbReadabilityFixture;
     const original=enemies.map(({x,y})=>[x,y]);
     pair.x=640;
     enemies.forEach((enemy,index)=>{enemy.x=640-(original[index][0]-325)});
     const ctx=document.getElementById('game').getContext('2d'),rect=ctx.rect;
     const transforms=[];
     ctx.rect=function(x,y,w,h){
      if(w===660&&h===340){
       const {a,b,c,d}=this.getTransform();
       transforms.push(a<0&&d<0&&Math.abs(b)<1e-6&&Math.abs(c)<1e-6);
      }
      return rect.call(this,x,y,w,h);
     };
     try{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}
     finally{ctx.rect=rect}
     window.bbRestoreReadabilityFixture=()=>{
      pair.x=325;
      enemies.forEach((enemy,index)=>{[enemy.x,enemy.y]=original[index]});
     };
     return transforms.length>0&&transforms.every(Boolean);
    });
    assert.ok(left,'the rendered left-facing rectangle remains axis-aligned');
    await page.screenshot({path:output+'/readability-'+name+'-'+map+'-ultimate-left.png'});
    const primaryPoint=await page.evaluate(()=>{
     window.bbRestoreReadabilityFixture();
     const target=window.bbReadabilityFixture.enemies[1];
     const arena=BlazingIronveil,rect=document.getElementById('game').getBoundingClientRect();
     const {chest}=BlazingArenaAnchors.body(target,target);
     return {x:rect.left+(chest.x-arena.left)*rect.width/arena.width,y:rect.top+chest.y*rect.height/540};
    });
    await page.touchscreen.tap(primaryPoint.x,primaryPoint.y);
    await page.waitForFunction(()=>!eval('S.anim')&&eval('S').bbAmaterasuSelection?.enemy===window.bbReadabilityFixture.enemies[1]);
    const touch=async(type,dx=0)=>page.evaluate(({type,dx})=>{
     const {pair}=window.bbReadabilityFixture,canvas=document.getElementById('game');
     const r=canvas.getBoundingClientRect(),arena=BlazingIronveil;
     canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:41,pointerType:'touch',isPrimary:true,
      clientX:r.left+(pair.x+dx-arena.left)*r.width/arena.width,clientY:r.top+pair.y*r.height/540}));
    },{type,dx});
    await touch('pointerdown');
    await touch('pointermove',80);
    await page.waitForFunction(()=>eval('S.drag')&&!!BlazingCombatReadability.controllable(eval('S')));
    await signal.waitFor();
    await touch('pointercancel');
    await page.waitForFunction(()=>!eval('S.drag')&&window.bbReadabilityFixture.pair.x===325);
    await signal.waitFor();

    await page.evaluate(()=>eval('resolvePlayer')());
    await page.waitForFunction(()=>eval('S.phase==="resolve"'));
    await signal.waitFor({state:'detached'});
    await page.waitForFunction(()=>!!BlazingIronveil.snapshot().camera);
    await page.waitForFunction(()=>eval('S.phase!=="resolve"')&&!BlazingIronveil.snapshot().camera,null,{timeout:30000});
    const restored=await page.evaluate(()=>{
     const s=eval('S'),next=s.pairs.find(p=>p!==window.bbReadabilityFixture.pair&&eval('front')(p).hp>0);
     s.phase='player';s.anim=null;s.action='normal';s.ready={kind:'pair',ref:next};
     BlazingBattleDock.sync();
     const lit=[...document.querySelectorAll('[data-bb-active-signal]')];
     return lit.length===1&&BlazingCombatReadability.controllable(s)===next
      &&lit[0].closest('button').getAttribute('aria-label').startsWith(eval('front')(next).name);
    });
    assert.ok(restored,'world and portrait emphasis advance to the next controllable fighter');
    const camera=await page.evaluate(()=>{
     const arena=BlazingIronveil,canvas=document.getElementById('game');
     const r=canvas.getBoundingClientRect(),point=arena.inputPoint(canvas,{clientX:r.left+r.width/2,clientY:r.top+r.height/2},eval('S'));
     return Math.abs(point.x-(arena.left+arena.width/2))<1&&Math.abs(point.y-270)<1;
    });
    assert.ok(camera,'world input kept its mapping through the ultimate');
   }
   console.log(name+' '+map+' PASS: three attack categories, active portrait and battlefield readability');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
