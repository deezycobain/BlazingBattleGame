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
          target.x=bounds.left+55;target.y=500;target.hp=target.maxHp=100000;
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
          return {x:pair.x,y:pair.y,drag:s.drag,settle:!!s.anim?.settle,hp:target.hp,chakra:unit.chakra,same:s.ready?.ref===pair};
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
        }
        await check(origin.x,origin.y,false);
        // Tap/click without movement still cancels without spending the turn.
        await down();await up(start.x,start.y);
        await page.waitForFunction(()=>!eval('S.drag')&&!eval('S.anim?.settle'));
        await check(origin.x,origin.y,false);
        if(!mobile){
          const p=await coords(start.x,start.y);
          await page.mouse.click(p.x,p.y,{button:'right'});
          await check(origin.x,origin.y,false);
        }
        // Relative drag puts the fighter in range and resolves the normal attack.
        await down();await check(origin.x,origin.y,true);await drag(end.x,end.y);
        await check(origin.edge+120,500,true);
        await up(end.x,end.y);
        await page.waitForFunction(()=>window.__relativeInput.target.hp<100000&&!eval('S.anim'),undefined,{timeout:20000});
        assert.deepEqual(errors,[]);
        console.log(name+' '+(mobile?'touch pointer':'real desktop mouse')+' relative input PASS');
      }finally{await context.close()}
    }
  }finally{await browser.close()}
}
