import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const map=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v6-preview/manifest.json','utf8')).maps.find(m=>m.id==='astral-sanctuary');
const spriteData=[180,140,100,255,0,0,0,255,80,100,150,96];
function makeCanvas(){
  const canvas={width:0,height:0,data:null};
  const ctx={
    drawImage(image){
      if(image.isMap){
        canvas.data=new Uint8ClampedArray(canvas.width*canvas.height*4);
        for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)
          canvas.data.set(x<canvas.width/2?[35,45,85,255]:[200,135,65,255],(y*canvas.width+x)*4);
      }else{canvas.data=new Uint8ClampedArray(spriteData)}
    },
    getImageData(){return {data:canvas.data.slice()}},
    putImageData(tile){canvas.data=tile.data}
  };
  canvas.getContext=()=>ctx;
  return canvas;
}
const sandbox={window:{},document:{createElement:makeCanvas},console};
vm.runInNewContext(fs.readFileSync('runtime/rendering/experiments/arena-environment-lighting.js','utf8'),sandbox);
const light=sandbox.window.BlazingArenaLighting;
const art={naturalWidth:1536,naturalHeight:662,isMap:true};
const frame={naturalWidth:3,naturalHeight:1};
assert.equal(light.prepare(art,map.lighting,1200,540,-120),true);
assert.equal(light.sunlightAt(0,300),0);
assert.equal(light.sunlightAt(1000,300),1);
assert.ok(light.sunlightAt(480,300)>0&&light.sunlightAt(480,300)<1);
assert.ok(light.shadeAt(0,300)>light.shadeAt(1000,300));
let drawn;
const ctx={drawImage(image){drawn=image}};
light.draw(ctx,{x:0,y:300},frame,0,0,3,1);
const shadow=Array.from(drawn.data);
assert.deepEqual(shadow,[115,97,86,255,0,0,0,255,51,69,129,96]);
light.draw(ctx,{x:1000,y:300},frame,0,0,3,1);
const sun=Array.from(drawn.data);
assert.deepEqual(sun,[191,123,72,255,0,0,0,255,85,88,108,96]);
assert.ok(sun[0]>shadow[0]&&sun[2]<shadow[2]);
const hits=light.snapshot().hits;
light.draw(ctx,{x:1000,y:300},frame,0,0,3,1);
assert.equal(light.snapshot().hits,hits+1);
light.setProjection(2400,540,-720);
assert.equal(light.sunlightAt(-600,300),0);
assert.equal(light.sunlightAt(1600,300),1);
light.setEnabled(false);
light.draw(ctx,{x:0,y:300},frame,0,0,3,1);
assert.equal(drawn,frame);
light.setEnabled(true);
const legacy={...map.lighting};delete legacy.colorGrade;
light.prepare(art,legacy,1200,540,-120);
assert.equal(light.sunlightAt(1000,300),0);
assert.equal(light.snapshot().hits,0);
console.log('Astral color grade: warm/cool sampling, projection, original alpha and black outlines, cache, QA toggle, and legacy reset PASS (synthetic Canvas fixture)');
