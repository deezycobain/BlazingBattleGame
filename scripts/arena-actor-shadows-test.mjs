import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const runtime=await fs.readFile(new URL('../runtime/rendering/experiments/arena-actor-shadows.js',import.meta.url),'utf8');
const browser=await chromium.launch(process.env.BB_CHROMIUM_PATH?{executablePath:process.env.BB_CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
try{
  const page=await browser.newPage();
  await page.setContent('<canvas id="field" width="960" height="540"></canvas>');
  await page.addScriptTag({content:runtime});
  const result=await page.evaluate(async()=>{
    const c=document.getElementById('field'),ctx=c.getContext('2d');
    // Synthetic transparent sprite for geometry testing (not a game asset).
    const sprite=document.createElement('canvas');sprite.width=120;sprite.height=160;
    const s=sprite.getContext('2d');s.fillStyle='#fff';
    // Asymmetric stance, transparent margins and separated legs.
    s.fillRect(47,12,26,28);s.fillRect(39,40,42,52);
    s.fillRect(14,44,25,13);s.fillRect(77,38,26,10);
    s.fillRect(42,90,15,47);s.fillRect(65,90,14,47);
    const image=new Image();image.src=sprite.toDataURL();await image.decode();
    const sheet=document.createElement('canvas');sheet.width=240;sheet.height=160;
    const sc=sheet.getContext('2d');sc.drawImage(sprite,0,0);sc.translate(240,0);sc.scale(-1,1);sc.drawImage(sprite,0,0);
    const sheetImage=new Image();sheetImage.src=sheet.toDataURL();await sheetImage.decode();

    const renderer=window.BlazingArenaShadows;
    const alpha=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
    function frame(id,x=350,y=370,lift=0,flip=1,spriteImage=image,crop=null,ground=263,depth=1){
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,960,540);
      renderer.begin(ctx,id,1000,ground);
      ctx.save();ctx.translate(x,y-lift);ctx.scale(flip*depth,depth);
      if(crop)renderer.capture(ctx,{x,y,lift}).drawImage(spriteImage,...crop,-60,-120,120,160);
      else renderer.draw(ctx,{x,y,lift},spriteImage,-60,-120,120,160);
      ctx.restore();
      return renderer.snapshot();
    }
    function area(x0,x1,y0,y1){
      const d=ctx.getImageData(x0,y0,x1-x0,y1-y0).data;
      let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>25)n++;return n;
    }
    const east=frame('eclipse-of-the-dunes');
    const right=area(382,475,385,445),left=area(220,318,385,445);
    const contact=alpha(350,387);
    const above=area(0,960,0,263);
    const warm=frame('iron-court');
    const westLeft=area(250,320,385,445),westRight=area(380,475,385,445);
    const lifted=frame('eclipse-of-the-dunes',350,370,17);
    const liftedContact=alpha(350,387);
    const moved=frame('eclipse-of-the-dunes',550,390);
    const movedArea=area(540,670,385,470),oldArea=area(300,480,350,470);
    const flip=frame('eclipse-of-the-dunes',350,370,0,-1);
    const flipArea=area(382,475,385,445);
    const sheetFrame=frame('eclipse-of-the-dunes',350,370,0,1,sheetImage,[120,0,120,160]);
    const sheetArea=area(382,475,385,445);
    const rear=frame('imperial-district',350,230,0,1,image,null,214,.79);
    const rearFoot=alpha(350,243),rearSky=area(0,960,0,214);
    return {rear,rearFoot,rearSky,east,warm,lifted,moved,flip,sheetFrame,right,left,westLeft,westRight,contact,liftedContact,above,movedArea,oldArea,flipArea,sheetArea};
  });
  assert.ok(result.rearFoot>100&&result.rear.contacts===1,'rear depth-scaled feet retain contact above old cutoff');
  assert.equal(result.rearSky,0,'rear shadow remains below calibrated ground');
  assert.equal(result.east.projected,1);
  assert.equal(result.east.contacts,1);
  assert.ok(result.right>300&&result.right>result.left*3,'eclipse shadows cast east');
  assert.ok(result.westLeft>200&&result.westLeft>result.westRight*3,'court shadows cast west');
  assert.ok(result.contact>100,'contact shadow is dark enough');
  assert.ok(result.liftedContact<result.contact,'lift weakens foot contact');
  assert.equal(result.above,0,'no shadow appears in the sky');
  assert.ok(result.movedArea>300&&result.oldArea===0,'shadow travels with moving actor');
  assert.ok(result.flipArea>200&&result.flip.projected===1,'flipped pose continues to cast in fixed world-light direction');
  assert.ok(result.sheetArea>200&&result.sheetFrame.projected===1,'cropped enemy sprites cast shadows');
  assert.ok(result.sheetFrame.hits>=3,'mask cache reused during repeated frames');
  console.log('Arena actor shadow geometry PASS',JSON.stringify(result));
}finally{await browser.close()}

