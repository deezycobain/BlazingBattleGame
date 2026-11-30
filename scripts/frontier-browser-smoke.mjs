import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:4173';
const source=await fs.readFile('frontier-lab/lab.js','utf8');
await fs.mkdir('test-artifacts',{recursive:true});
for(const [name,type] of Object.entries({chromium,webkit}))for(const viewport of [{width:390,height:844},{width:375,height:667}]){
 const browser=await type.launch();
 try{
 const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:3});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{let next;window.requestAnimationFrame=fn=>{next=fn};let now=1000;window.jump=seconds=>{now+=seconds*1000;next(now)};window.tick=(seconds=0)=>{for(let n=0;n<Math.max(1,Math.ceil(seconds*60));n++){now+=1000/60;next(now)}}});
 // Instrument only the test response. No state mutation or debug API ships.
 await page.route('**/frontier-lab/lab.js',r=>r.fulfill({contentType:'text/javascript',body:source.replace('size();select(unit);requestAnimationFrame(frame)',`window.qa={setTime:v=>{time=v;render()},get:()=>({x,y,unit,time,opened,map:m.id,path:path.slice(),axis:axis.slice(),cx,cy,T,W,H,keys:keys.size}),place:(mx,px,py)=>{clearInput();m=all[mx];x=px;y=py;render()},all};size();select(unit);requestAnimationFrame(frame)`)}));
 await page.goto(base+'/frontier-lab/index.html');
 await page.evaluate(()=>{localStorage.setItem('blazingBattle.activeTeam.v6','sentinel');localStorage.setItem('blazing.economy.v1','sentinel');tick()});
 const state=()=>page.evaluate(()=>qa.get());
 const step=s=>page.evaluate(s=>tick(s),s);
 const place=(m,x,y)=>page.evaluate(([m,x,y])=>qa.place(m,x,y),[m,x,y]);
 const key=async(k,s)=>{await page.keyboard.down(k);await step(s);await page.keyboard.up(k)};
 const pointer=async(t,x,y,id=1)=>page.locator('canvas').dispatchEvent(t,{pointerId:id,pointerType:'touch',isPrimary:id===1,clientX:x,clientY:y,bubbles:true});
 const box=await page.locator('canvas').boundingBox();
 // Layout, responsive canvas and DPR.
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert(box.height>=240);const resetBox=await page.locator('#reset').boundingBox();assert(resetBox.y+resetBox.height<=viewport.height);
 await place('sanctuary',12.5,12.5);await key('ArrowRight',1);assert(Math.abs((await state()).x-16.5)<.1);
 await place('sanctuary',12.5,12.5);await page.keyboard.down('w');await page.keyboard.down('d');await step(1);await page.keyboard.up('w');await page.keyboard.up('d');let s=await state();assert(Math.abs(Math.hypot(s.x-12.5,s.y-12.5)-4)<.1,'normalized keyboard diagonal');
 await place('sanctuary',12.5,12.5);await pointer('pointerdown',box.x+80,box.y+150);await pointer('pointermove',box.x+122,box.y+192);await step(.5);s=await state();assert(Math.abs(Math.hypot(s.x-12.5,s.y-12.5)-2)<.1,'diagonal joystick');
 // Other fingers cannot release the controlling pointer; cancellation stops.
 await pointer('pointercancel',0,0,2);assert(Math.hypot(...(await state()).axis)>.5);await pointer('pointercancel',0,0);s=await state();await step(1);assert.equal((await state()).x,s.x);assert.equal(await page.locator('#stick').isVisible(),false);
 await pointer('pointerdown',box.x+100,box.y+150);await pointer('pointermove',box.x+140,box.y+150);await page.evaluate(()=>dispatchEvent(new Event('blur')));assert.deepEqual((await state()).axis,[0,0]);
 await place('sanctuary',12.5,12.5);await page.keyboard.down('Shift');await key('D',.25);await page.keyboard.up('Shift');assert((await state()).x>13.4);
 // Building, tree, water, map boundary, and corner circle collision.
 for(const [m,x,y,k,axis,limit] of [['sanctuary',2.5,4.5,'d','x',2.82],['sanctuary',8.5,5.5,'d','x',8.82],['frontier',18.5,4.5,'d','x',18.82],['sanctuary',1.5,10.5,'a','x',1.18]]){
  await place(m,x,y);await key(k,2);s=await state();assert(Math.abs(s[axis]-limit)<.08,`${m} collision ${k}: ${s[axis]}`);
 }
 assert.equal(await page.evaluate(()=>canOccupy(qa.all.sanctuary,2.9,2.9)),false,'radius clips blocked corner');
 // Tap detour around house from an off-center position, exercising centering.
 await place('sanctuary',2.22,7.21);s=await state();
 const target=[8.5,6.5];await pointer('pointerdown',box.x+target[0]*s.T-s.cx,box.y+target[1]*s.T-s.cy);await pointer('pointerup',box.x+target[0]*s.T-s.cx,box.y+target[1]*s.T-s.cy);assert((await state()).path.length>0);await step(6);s=await state();assert(Math.hypot(s.x-target[0],s.y-target[1])<.01,'tap completes corner detour');
 // Both portal lanes, reciprocal spawn, held movement and no bounce.
 for(const x of [12.5,13.5]){
 await place('sanctuary',x,1.5);await key('w',.2);assert.equal((await state()).map,'frontier');await step(1);assert.equal((await state()).map,'frontier');assert((await state()).y>22&& (await state()).y<=22.5);
 await key('s',.2);assert.equal((await state()).map,'sanctuary');await step(1);assert((await state()).y>=1.5&&(await state()).y<2);
 }
 // Night tint is rendered; compare the same terrain pixel at midnight/noon.
 const lights=await page.evaluate(()=>{const sample=()=>{const c=document.querySelector('canvas'),p=c.getContext('2d').getImageData(c.width-4,c.height-4,1,1).data;return p[0]+p[1]+p[2]};qa.setTime(0);const night=sample();qa.setTime(720);return {night,day:sample()}});assert(lights.day>lights.night);
 // Camera follows and clamps; entities sort by foot Y.
 await place('frontier',12.5,12.5);s=await state();assert(s.cx>0&&s.cy>0);assert(s.cx<=26*s.T-s.W);assert(s.cy<=24*s.T-s.H);
 assert.deepEqual(await page.evaluate(()=>depthOrder([{type:'tree',y:4},{type:'house',y:9}],{type:'player',y:6}).map(o=>o.type)),['tree','player','house']);
 await place('frontier',7.5,9.5);await page.locator('#interact').tap();assert((await state()).opened);
 for(let i=0;i<3;i++){await page.locator(`[data-unit="${i}"]`).tap();assert.equal((await state()).unit,i)}
 s=await state();await page.locator('#advance').tap();assert.equal((await state()).time,(s.time+360)%1440);await step(2.1);
 // Background pauses world time and clears both keyboard and pointer input.
 await page.keyboard.down('d');
 const beforeHide=await state();
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));jump(60)});
 assert.equal((await state()).time,beforeHide.time);assert.equal((await state()).keys,0);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));tick()});
 await page.keyboard.up('d');
 const saved=await state();await page.reload();await page.evaluate(()=>tick());s=await state();assert.equal(s.map,saved.map);assert.equal(s.unit,saved.unit);assert(s.opened);assert(Math.abs(s.time-saved.time)<.1);
 assert.equal(await page.evaluate(()=>localStorage.getItem('blazingBattle.activeTeam.v6')),'sentinel');assert.equal(await page.evaluate(()=>localStorage.getItem('blazing.economy.v1')),'sentinel');
 await page.screenshot({path:`test-artifacts/frontier-${name}-${viewport.width}.png`});
 await page.locator('#reset').tap();s=await state();assert.deepEqual([s.map,s.x,s.y,s.unit,s.opened],['sanctuary',12.5,21.5,0,false]);
 // Invalid persisted position recovers without touching live state.
 await page.evaluate(()=>localStorage.setItem('bb.frontier.lab.v1',JSON.stringify({map:'sanctuary',x:'12',y:12,unit:2})));
 await page.reload();await page.evaluate(()=>tick());assert.equal((await state()).unit,0);
 assert.deepEqual(errors,[]);console.log(`${name} ${viewport.width}x${viewport.height}: Frontier PASS`);
 }finally{await browser.close()}
}
