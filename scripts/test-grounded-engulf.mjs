import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const world={BlazingIronveil:{actorScale:()=>1}};
const image={naturalWidth:512,naturalHeight:512};
const data=new Uint8ClampedArray(64*64*4);
for(let y=8;y<56;y++)for(let x=16;x<48;x++)data[(y*64+x)*4+3]=255;
const document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data})})})};
const base={inverse:()=>({multiply:m=>m})};
const run=vm.createContext({window:world,document,Math});
vm.runInContext(fs.readFileSync('runtime/combat/itachi-ultimate.js','utf8'),run);
const U=world.BlazingUltimate;
const small={x:110,y:220,r:19},giant={x:340,y:280,r:19};
function render(target,scale,flip=1,lift=0){
 const ctx={getTransform:()=>({a:scale*flip,b:0,c:0,d:scale,e:target.x,f:target.y-lift})};
 let draws=0;
 U.withTarget(target,()=>U.captureEnemy(ctx,{drawImage(){draws++}},base,lift).drawImage(image,-50,-87.5,100,100));
 assert.equal(draws,1);
}
render(small,1);render(giant,2.4,-1);
const a=U.engulfGeometry(small),b=U.engulfGeometry(giant);
assert.equal(a.y,small.y);assert.equal(b.y,giant.y);
assert.ok(Math.abs(b.height/a.height-2.4)<1e-9);
assert.ok(Math.abs(b.width/a.width-2.4)<1e-9);
render(giant,2.4,1,9);
assert.equal(U.engulfGeometry(giant).y,giant.y,'recoil lift must not raise ground anchor');
assert.deepEqual(U.engulfGeometry(small),a,'same sprite identity cannot overwrite separate enemy');
assert.equal(U.engulfGeometry({x:50,y:100,r:19}).y,112,'safe fallback stays near feet');
console.log('Grounded engulf PASS: measured silhouette, world scale, distinct targets, facing and recoil lift.');
