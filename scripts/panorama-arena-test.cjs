const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const manifest=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v4/manifest.json'));
const runtime=fs.readFileSync('runtime/rendering/experiments/ironveil-layered.js','utf8');
module.exports=(async()=>{for(const map of manifest.maps)for(const rejectWide of [false,true]){
 const dims=map.wide;
 const ctx={canvas:{width:0,height:0},draws:[],ellipses:0,save(){},restore(){},translate(){},scale(x,y){assert.ok(x>0&&y>0,'no mirror')},drawImage(...args){this.draws.push(args)},setTransform(){},clearRect(){},fillRect(){},beginPath(){},ellipse(){this.ellipses++},fill(){}};
 const config={logicalSize:[960,540],walkBounds:{left:30,right:930,top:275,bottom:512},master:{width:5400},foreground:[],alternatives:[{...map,...manifest.canvas,title:map.name,file:'background.webp',worldGroundY:263,layers:map.layers}]};
 const motion={matches:false},window={BlazingBattlePause:{isPaused:()=>false}},styles={};
 const document={hidden:false,getElementById:id=>id==='bbIronveilManifest'?{textContent:JSON.stringify(config)}:{classList:{contains:()=>true}},createElement:()=>({width:0,height:0,getContext:()=>ctx,toBlob:fn=>fn({})}),addEventListener(){}};
 class Image{set src(url){this.url=url;this.naturalWidth=url.includes('panorama')?dims.width:1672;this.naturalHeight=url.includes('panorama')?dims.height:941} get src(){return this.url} async decode(){if(rejectWide&&this.url.includes('panorama'))throw Error('missing art')}}
 const sandbox={window,document,Image,URL:{createObjectURL:()=> 'blob:test'},localStorage:{getItem:()=>map.id,setItem(){}},matchMedia:()=>motion,console};
 vm.runInNewContext(runtime,sandbox);const a=window.BlazingIronveil;assert.equal(await a.ready,'cinematic');const field={style:{setProperty(k,v){styles[k]=v}}},bounds={};
 a.measure(field,{width:900,height:300});a.fit(ctx,{pairs:[],enemies:[]},bounds,2);
 assert.equal(a.width,rejectWide?960:1620);assert.equal(a.left,rejectWide?0:-330);assert.equal(bounds.left,rejectWide?30:-300);assert.equal(bounds.right,rejectWide?930:1260);
 assert.equal(a.snapshot().flatMaster?.worldWidth,rejectWide?undefined:1620);
 ctx.draws=[];ctx.ellipses=0;a.drawBackground(ctx);let dt=a.drawForeground(ctx,10);a.drawAtmosphere(ctx,dt);assert.equal(ctx.draws.length,4,'two layer splits each, no repeats');
 assert.equal(ctx.ellipses,rejectWide?0:32,'wing particles only on authored panorama');
 dt=a.drawForeground(ctx,58);a.drawAtmosphere(ctx,dt);a.drawBackground(ctx);assert.ok(a.snapshot().scenicLayers.some(l=>Math.abs(l.x)>.01));
 a.setCinematicCamera(ctx,{zoom:1.7,x:480,y:270,darken:0});ctx.draws=[];a.drawBackground(ctx);assert.equal(ctx.draws.length,4,'base and atmosphere drawn once on close-up');
 assert.equal(ctx.draws[0][7],rejectWide?960:1620,'base keeps natural authored span');
 motion.matches=true;ctx.ellipses=0;a.drawBackground(ctx);dt=a.drawForeground(ctx,100);a.drawAtmosphere(ctx,dt);assert.equal(ctx.ellipses,0);assert.ok(a.snapshot().scenicLayers.every(l=>l.x===0&&l.y===0));
 console.log(map.id+' '+(rejectWide?'missing-wide fallback':'native 3:1 panorama')+' PASS');
}})().catch(e=>{console.error(e);process.exitCode=1});
