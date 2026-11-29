import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(base+'/?bbMaouTest=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.BlazingCollection);
 if(process.env.BB_EXPECT_COMMIT)assert.equal(await page.evaluate(()=>window.BB_BUILD_META.commit),process.env.BB_EXPECT_COMMIT);
 await page.getByRole('button',{name:'Battle',exact:true}).click();await page.getByRole('button',{name:/BLAZING ROAD/}).click();
 await page.waitForFunction(()=>eval('S.phase==="player"')&&!window.BlazingRoadCamera?.isCombatLocked?.(),null,{timeout:45000});
 const result=await page.evaluate(async()=>{
  const api=window.BlazingCombatPresentation,contract=window.BLAZING_FIGHTER_VISUAL_STANDARD;
  const cases=[];
  for(const name of ['Sadao Maou','Sub-Zero','Senku']){
   const frames=name==='Sadao Maou'?eval('MAOU_RUNTIME.all().slice(0,36)'):[...eval('unitIdleFrames')(name),...eval('unitAttackFrames')(name,'basic_attack'),...eval('unitAttackFrames')(name,'special')];
   await Promise.all(frames.map(img=>api.decodeImage(img)));
   for(const frame of frames){
    const bounds=api.measureFrame(frame),ratio=name==='Sadao Maou'?700/768:bounds?bounds.bottom/bounds.height:1;
    const before={width:80,height:120,y:-108},after=api.approvedBodyPlacement(name,frame,before);
    cases.push({name,ratio:after.height/before.height,anchorError:after.y+after.height*ratio-(before.y+before.height*ratio)});
   }
  }
  // Compare at exactly the same Road y; only x differs. Capture actual body draws.
  const s=eval('S');s.drag=false;s.anim=null;Object.assign(s.pairs[0],{x:150,y:560});Object.assign(s.pairs[1],{x:330,y:560});
  const draws=[],gameCtx=eval('ctx'),draw=gameCtx.drawImage;
  gameCtx.drawImage=function(img,...args){if(img?.src?.includes('/characters/'))draws.push({src:img.src,args});return draw.call(this,img,...args)};
  eval('drawField()');
  eval('drawUnit')(150,560,'M','#fff',false,null,'Sadao Maou');
  eval('drawUnit')(330,560,'S','#fff',false,null,'Sub-Zero');
  gameCtx.drawImage=draw;
  return {cases,depth:560,draws,scales:contract.approvedBodyScale};
 });
 for(const c of result.cases){assert.ok(Math.abs(c.ratio-({'Sadao Maou':1.08,'Sub-Zero':.9,Senku:1}[c.name]))<1e-9);assert.ok(Math.abs(c.anchorError)<1e-9)}
 assert.deepEqual(result.scales,{'Sadao Maou':1.08,'Sub-Zero':.9});
 await fs.mkdir('test-artifacts',{recursive:true});await page.screenshot({path:'test-artifacts/maou-subzero-equal-depth.png'});
 await fs.writeFile('test-artifacts/maou-body-scale.json',JSON.stringify(result,null,2));
 console.log('PASS: Maou +8%, Sub-Zero -10%, '+result.cases.length+' body-frame placements, invariant feet pivots, Senku unchanged; both drawn at Road y=560.');
}finally{await browser.close()}
