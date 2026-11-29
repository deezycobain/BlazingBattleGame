import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
for(const [name,type] of Object.entries({chromium,webkit}).filter(([name])=>!process.env.BB_SMOKE_BROWSER||name===process.env.BB_SMOKE_BROWSER)){
 const browser=await type.launch({headless:true});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:name==='webkit'});
 const page=await context.newPage();page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/?bbAnimationTest=1');
 await page.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');
 await page.locator('[data-team-slot="1"]').tap();
 await page.emulateMedia({reducedMotion:'reduce'});const selectedStyle=await page.locator('.teamSlot.selected').evaluate(el=>({outline:getComputedStyle(el).outlineColor,motion:getComputedStyle(el).animationName,corners:getComputedStyle(el,'::before').backgroundImage}));assert.equal(selectedStyle.outline,'rgb(255, 211, 90)');assert.equal(selectedStyle.motion,'none');assert.match(selectedStyle.corners,/linear-gradient/);await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('[data-team-fighter="Scorpion"]').tap();
 assert.match(await page.locator('#teamSaved').innerText(),/UNSAVED/);
 assert.match(await page.locator('[data-team-slot="1"] .teamSlotName').innerText(),/Scorpion/i);
 await page.locator('#saveTeamBtn').tap();assert.match(await page.locator('#teamSaved').innerText(),/TEAM SAVED/);
 await page.reload();await page.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');
 assert.match(await page.locator('[data-team-slot="1"] .teamSlotName').innerText(),/Scorpion/i);
 await page.locator('#teamHomeBtn').tap();await page.getByRole('button',{name:'Battle',exact:true}).tap();
 await page.getByRole('button',{name:/BLAZING ROAD/}).tap();
 await page.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 const before=await page.evaluate(()=>eval('front(S.ready.ref).name'));
 await page.locator('.bb-dock-unit.active .bb-reserve-portrait').tap();
 const after=await page.evaluate(()=>eval('front(S.ready.ref).name'));assert.notEqual(after,before);
 // Observe drawImage calls; do not inject gameplay state.
 await page.evaluate(()=>{window.__runDraws=[];const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img?.src?.includes('/run/'))window.__runDraws.push(img.src);return draw.call(this,img,...args)}});
 const pos=await page.evaluate(()=>{const s=eval('S'),c=document.getElementById('game'),r=c.getBoundingClientRect();return{x:r.x+s.ready.ref.x*r.width/c.width,y:r.y+s.ready.ref.y*r.height/c.height}});
 await page.mouse.move(pos.x,pos.y);await page.mouse.down();await page.mouse.move(pos.x+42,pos.y-35,{steps:12});await page.waitForTimeout(900);
 const movement=await page.evaluate(()=>({drag:eval('S.drag'),frames:[...new Set(window.__runDraws)]}));assert.equal(movement.drag,true);assert.ok(movement.frames.length>=4,JSON.stringify(movement));await page.mouse.up();
 assert.deepEqual(errors,[]);
 await page.goto(base+'/');await page.waitForTimeout(1200);await page.getByRole('button',{name:'Units',exact:true}).tap();await page.getByRole('button',{name:'EDIT TEAM',exact:true}).tap();
 const normal=await page.evaluate(()=>eval('getActiveTeam()'));assert.deepEqual(normal,['Tyler',null,'Sub-Zero',null,'Senku',null]);
 const locked=page.locator('[data-team-fighter="Itachi"]');await locked.evaluate(el=>el.scrollIntoView({block:"center"}));await page.waitForTimeout(150);const box=await locked.boundingBox();await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);assert.match(await page.locator('#teamSaved').innerText(),/LOCKED/);assert.deepEqual(await page.evaluate(()=>eval('getActiveTeam()')),normal);
 await page.locator('#teamHomeBtn').tap();await page.getByRole('button',{name:'Battle',exact:true}).tap();await page.getByRole('button',{name:/BLAZING ROAD/}).tap();await page.waitForFunction(()=>eval('S.bbRunMode==="road"'));await page.waitForTimeout(300);assert.equal(await page.locator('.bb-reserve-portrait:not([hidden])').count(),0);assert.deepEqual(errors,[]);
 await page.evaluate(()=>{window.BlazingCollection.unlock('Scorpion');localStorage.setItem('blazingBattle.activeTeam.v6',JSON.stringify([null,'Scorpion',null,'Sub-Zero',null,'Senku']))});await page.goto(base+'/');await page.waitForFunction(()=>!!window.BlazingCollection);assert.deepEqual(await page.evaluate(()=>eval('getActiveTeam()')),['Scorpion',null,'Sub-Zero',null,'Senku',null]);
 console.log('Recovery pointer/touch PASS ('+name+'): assignment, reload, Road swap, multiple rendered run frames, ownership, QA team isolation.');
 }finally{await browser.close()}
}
