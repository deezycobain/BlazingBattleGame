import assert from 'node:assert/strict';import {chromium,webkit} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
for(const [engine,type] of Object.entries({chromium,webkit}).filter(([name])=>!process.env.BB_SMOKE_BROWSER||name===process.env.BB_SMOKE_BROWSER)){
 const b=await type.launch();try{
 for(const fighter of ['Itachi','Obito','Scorpion'].filter(name=>!process.env.BB_SMOKE_FIGHTER||name===process.env.BB_SMOKE_FIGHTER)){
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:engine==='webkit'});p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/?bbAnimationTest=1');await p.waitForFunction(()=>document.querySelector('#teamScreen')?.style.display==='block');
 if(fighter!=='Itachi'){await p.locator('[data-team-slot="0"]').tap();await p.locator('[data-team-fighter="'+fighter+'"]').tap();await p.locator('#saveTeamBtn').tap()}
 await p.locator('#teamHomeBtn').tap();await p.getByRole('button',{name:'Battle',exact:true}).tap();await p.getByRole('button',{name:/BLAZING ROAD/}).tap();
 await p.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 // Opening turn may belong to a different pair: only observe the selected ready fighter.
 const active=await p.evaluate(()=>eval('front(S.ready.ref).name'));
 if(active!==fighter)throw Error('Expected reference opening turn '+fighter+', got '+active);
 await p.evaluate(()=>{window.__frames=[];const draw=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img?.src?.includes('/run/'))window.__frames.push(img.src);return draw.call(this,img,...args)}});
 const pos=await p.evaluate(()=>{const s=eval('S'),c=document.getElementById('game'),r=c.getBoundingClientRect();return{x:r.x+s.ready.ref.x*r.width/c.width,y:r.y+s.ready.ref.y*r.height/c.height}});
 await p.mouse.move(pos.x,pos.y);await p.mouse.down();await p.mouse.move(pos.x+35,pos.y-40,{steps:8});await p.waitForTimeout(1000);
 const frames=await p.evaluate(()=>[...new Set(window.__frames)]);assert.ok(frames.length>=4,fighter+' '+JSON.stringify(frames));assert.ok(frames.every(f=>f.includes('/'+fighter.toLowerCase()+'/')));
 await p.mouse.move(pos.x,pos.y);await p.mouse.up();assert.deepEqual(errors,[]);console.log('Approved run PASS ('+engine+'): '+fighter+' rendered '+frames.length+' distinct approved run frames through pointer input.');await p.close();
 }
 }finally{await b.close()}
}
