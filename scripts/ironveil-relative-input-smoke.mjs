import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const base=(process.env.BB_SMOKE_URL||'http://127.0.0.1:4173').replace(/\/$/,'');
const viewport={width:932,height:430};
for(const [name,engine] of Object.entries({chromium,webkit})){
  if(process.env.BB_SMOKE_BROWSER&&process.env.BB_SMOKE_BROWSER!==name)continue;
  const browser=await engine.launch();
  try{
    for(const mobile of [false,true]){
      const context=await browser.newContext({viewport:mobile?viewport:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
      await context.addInitScript(()=>{window.__BB_ARENA_CLASSIC_FIXTURE=true});
      try{
        const page=await context.newPage();
        const errors=[];
        page.on('pageerror', error=>errors.push(error.message));
        await page.goto(base+'/ironveil-qa.html',{waitUntil:'domcontentloaded'});
        const activate=async selector=>mobile?page.locator(selector).tap({timeout:15000}):page.locator(selector).click({timeout:15000});
        await activate('[data-arena-map="ashline"]');
        await page.waitForFunction(()=>window.BlazingIronveil?.selectedMap.id==='ashline');
        await activate('#bbIronveilStart');
        await page.waitForFunction(()=>eval('S.phase==="player"')&&window.BlazingIronveil.snapshot().loadState==='flat');
        if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
        const origin=await page.evaluate(()=>{
          eval('invalidateActions()');
          const s=eval('S'),bounds=eval('BATTLE_BOUNDS');
          const pair=s.pairs.find(p=>p.units.some(u=>u.name==='Nio'));
          pair.active=pair.units.findIndex(u=>u.name==='Nio');
          const unit=pair.units[pair.active],target=s.enemies[0];
          pair.x=bounds.left+175;pair.y=475;
          target.x=bounds.left+70;target.y=500;target.hp=target.maxHp=100000;
          s.enemies.slice(1).forEach((e,i)=>{e.x=450+i*35;e.y=310});
          s.ready={kind:'pair',ref:pair};s.phase='player';s.action='normal';s.anim=null;
          unit.chakra=0;window.BlazingBattleDock.sync();
          window.__relativeInput={pair,unit,target};
          return {x:pair.x,y:pair.y,edge:bounds.left};
        });
        const coords=async(x,y)=>page.evaluate(({x,y})=>{
          const r=document.getElementById('game').getBoundingClientRect(),a=window.BlazingIronveil;
          return {x:r.left+(x-a.left)*r.width/a.width,y:r.top+y*r.height/540};
        },{x,y});
        const state=()=>page.evaluate(()=>{
          const s=eval('S'),{pair,unit,target}=window.__relativeInput;
          return {x:pair.x,y:pair.y,drag:s.drag,settle:!!s.anim?.settle,hp:target.hp,chakra:unit.chakra,same:s.ready?.ref===pair,magnet:!!s.bbArenaMagnet?.engaged};
        });
        const check=async(x,y,drag)=>{
          const pos=await state();
          assert.ok(Math.abs(pos.x-x)<2&&Math.abs(pos.y-y)<2,JSON.stringify({expected:[x,y],actual:pos}));
          assert.equal(pos.drag,drag);
          assert.equal(pos.hp,100000);
          assert.equal(pos.chakra,0);
          assert.equal(pos.same,true);
        };
        const touch=async(type,x,y,id=43,primary=true)=>{
          const point=await coords(x,y);
          await page.locator('#game').evaluate((canvas,{type,point,id,primary})=>{
            canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',isPrimary:primary,clientX:point.x,clientY:point.y}));
          },{type,point,id,primary});
        };
        const start={x:650,y:140},end={x:595,y:165};
        const move=async(x,y)=>{const p=await coords(x,y);await page.mouse.move(p.x,p.y)};
        const down=async()=>mobile?touch('pointerdown',start.x,start.y):(await move(start.x,start.y),await page.mouse.down());
        const drag=async(x,y)=>mobile?touch('pointermove',x,y):move(x,y);
        const up=async(x,y)=>mobile?touch('pointerup',x,y):page.mouse.up();
        // Begin far away from the active fighter; it must not teleport toward the pointer.
        await down();await check(origin.x,origin.y,true);
        await drag(start.x-60,start.y+20);await check(origin.x-60,495,true);
        if(mobile){
          // Another finger cannot move or commit the held unit.
          await touch('pointerdown',start.x+40,start.y+40,44,false);
          await touch('pointermove',start.x+100,start.y+100,44,false);
          await touch('pointerup',start.x+100,start.y+100,44,false);
          await check(origin.x-60,495,true);
          await touch('pointercancel',start.x-60,start.y+20);
        }else{
          // Losing focus must restore the fighter, not commit the turn.
          await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
          await page.mouse.up();
          // The real window-blur handler intentionally auto-pauses. Resume
          // before exercising the next gesture; otherwise every later mouse
          // press is correctly blocked by the battle pause overlay.
          await page.locator('[data-pause-action="resume"]').click();
          await page.waitForFunction(()=>!window.BlazingBattlePause.isPaused());
        }
        await check(origin.x,origin.y,false);
        // Long horizontal touch drags have a gentle position-based boost;
        // short adjustments, reverse travel, and mouse retain 1:1 mapping.
        await down();await check(origin.x,origin.y,true);
        await drag(start.x+200,start.y);
        await check(origin.x+200+(mobile?35.84:0),origin.y,true);
        await drag(start.x+66,start.y);await check(origin.x+66,origin.y,true);
        await drag(start.x,start.y);await check(origin.x,origin.y,true);
        assert.equal((await state()).magnet,true);
        await up(start.x,start.y);
        await page.waitForFunction(()=>!eval('S.drag')&&!eval('S.anim?.settle'));
        await check(origin.x,origin.y,false);
        // Tap/click without movement still cancels without spending the turn.
        await down();await check(origin.x,origin.y,true);await up(start.x,start.y);
        await page.waitForFunction(()=>!eval('S.drag')&&!eval('S.anim?.settle'));
        await check(origin.x,origin.y,false);
        // Verify a forgiving snap, visible cancellation label, hysteresis and
        // intentional exit from the magnet. Then release while snapped.
        await page.evaluate(()=>{
          window.__cancelLabelCount=0;
          const fill=CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText=function(text,...args){
            if(this.canvas.id==='game'&&text==='CANCEL MOVE')window.__cancelLabelCount++;
            return fill.call(this,text,...args);
          }
        });
        await down();await drag(start.x-85,start.y);await check(origin.x-85,origin.y,true);
        await drag(start.x-26,start.y+10);await check(origin.x,origin.y,true);
        assert.equal((await state()).magnet,true);
        await page.waitForFunction(()=>window.__cancelLabelCount>0);
        await drag(start.x-47,start.y);await check(origin.x,origin.y,true);
        await drag(start.x-66,start.y);await check(origin.x-66,origin.y,true);
        assert.equal((await state()).magnet,false);
        await drag(start.x-24,start.y+15);await check(origin.x,origin.y,true);
        await up(start.x-24,start.y+15);
        await page.waitForFunction(()=>!eval('S.drag')&&!eval('S.anim?.settle'));
        await check(origin.x,origin.y,false);
        if(!mobile){
          // Synthetic contextmenu verifies the canvas handler without leaving
          // a native OS menu open in the headless browser during drag testing.
          const point=await coords(start.x,start.y);
          assert.equal(await page.locator('#game').evaluate((canvas,point)=>
            canvas.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:point.x,clientY:point.y})),point),false);
        }
        // Relative drag puts the fighter in range and resolves the normal attack.
        await down();await check(origin.x,origin.y,true);await drag(end.x,end.y);
        await check(origin.edge+120,500,true);
        await up(end.x,end.y);
        await page.waitForFunction(()=>window.__relativeInput.target.hp<100000&&!eval('S.anim'),undefined,{timeout:20000});
        // Stage two enemies in the same basic circle, as in the reported clip.
        // Use the real queue/driver/input logic and sample every displayed
        // position between damage events. Returning home between hits fails.
        const chain=await page.evaluate(()=>{
          eval('invalidateActions()');
          const s=eval('S'),{pair,unit}=window.__relativeInput;
          const [a,b]=s.enemies;
          const home={x:400,y:420};
          Object.assign(pair,home);
          for(const ally of s.pairs.filter(p=>p!==pair)){ally.x=100;ally.y=310;}
          Object.assign(a,{x:457,y:400,hp:100000,maxHp:100000});
          Object.assign(b,{x:457,y:440,hp:100000,maxHp:100000});
          for(const enemy of s.enemies.slice(2)){enemy.x=860;enemy.y=305;enemy.hp=enemy.maxHp=100000;}
          s.ready={kind:'pair',ref:pair};s.phase='player';s.action='normal';s.anim=null;
          unit.chakra=0;window.BlazingBattleDock.sync();
          const proxy=eval('attackProxy')(unit),hitTest=eval('hits');
          const targets=s.enemies.filter(e=>hitTest(pair,proxy,e));
          window.__chainTest={pair,unit,a,b,home,samples:[]};
          return {count:targets.length,first:targets[0]===a,second:targets[1]===b};
        });
        assert.deepEqual(chain,{count:2,first:true,second:true},'both enemies must be eligible at commit');
        await page.evaluate(()=>{
          const audit=window.__chainTest,s=eval('S');
          eval('resolvePlayer()');
          function sample(){
            if(s.phase!=='resolve'||!s.anim)return;
            const pos=s.anim.positions.Nio||audit.pair;
            audit.samples.push({x:pos.x,y:pos.y,a:audit.a.hp,b:audit.b.hp});
            requestAnimationFrame(sample);
          }
          sample();
        });
        await page.waitForFunction(()=>{const t=window.__chainTest;return t.a.hp<100000&&t.b.hp<100000&&!eval('S.anim')},undefined,{timeout:20000});
        const result=await page.evaluate(()=>{
          const t=window.__chainTest;return {between:t.samples.filter(s=>s.a<100000&&s.b===100000),home:t.home,final:{x:t.pair.x,y:t.pair.y},chakra:t.unit.chakra};
        });
        assert.ok(result.between.length>5,'must capture the first-to-second leg');
        assert.ok(result.between.every(f=>Math.hypot(f.x-result.home.x,f.y-result.home.y)>5),'fighter returned home between hits');
        assert.deepEqual(result.final,result.home,'logical home is preserved');
        assert.equal(result.chakra,1,'multi-target basic spends/completes exactly one turn');
        assert.deepEqual(errors,[]);
        console.log(name+' '+(mobile?'touch pointer':'real desktop mouse')+' relative input, magnetic cancel and direct two-target combo PASS');
      }finally{await context.close()}
    }
  }finally{await browser.close()}
}
