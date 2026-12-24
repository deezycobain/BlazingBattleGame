const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const manifest=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v4/manifest.json'));
const runtime=fs.readFileSync('runtime/rendering/experiments/ironveil-layered.js','utf8');
module.exports=(async()=>{for(const map of manifest.maps)for(const rejectWide of [false,true]){
 const dims=map.wide;
 const ctx={canvas:{width:0,height:0},draws:[],ellipses:[],createRadialGradient(){return {addColorStop(){}}},save(){},restore(){},translate(){},scale(x,y){assert.ok(x>0&&y>0,'no mirror')},drawImage(...args){this.draws.push(args)},setTransform(){},clearRect(){},fillRect(){},beginPath(){},ellipse(...args){this.ellipses.push(args)},fill(){}};
 const config={logicalSize:[960,540],walkBounds:{left:30,right:930,top:275,bottom:512},master:{width:5400},foreground:[],alternatives:[{...map,...manifest.canvas,title:map.name,file:'background.webp',worldGroundY:map.worldGroundY??manifest.worldGroundY,layers:map.layers}]};
 const motion={matches:false},window={BlazingBattlePause:{isPaused:()=>false}},styles={};
 const document={hidden:false,getElementById:id=>id==='bbIronveilManifest'?{textContent:JSON.stringify(config)}:{classList:{contains:()=>true}},createElement:()=>({width:0,height:0,getContext:()=>ctx,toBlob:fn=>fn({})}),addEventListener(){}};
 class Image{set src(url){this.url=url;this.naturalWidth=url.includes('panorama')?dims.width:1672;this.naturalHeight=url.includes('panorama')?dims.height:941} get src(){return this.url} async decode(){if(rejectWide&&this.url.includes('panorama'))throw Error('missing art')}}
 const sandbox={window,document,Image,URL:{createObjectURL:()=> 'blob:test'},localStorage:{getItem:()=>map.id,setItem(){}},matchMedia:()=>motion,console};
 vm.runInNewContext(runtime,sandbox);const a=window.BlazingIronveil;assert.equal(await a.ready,'cinematic');const field={style:{setProperty(k,v){styles[k]=v}}},bounds={};
 a.measure(field,{width:900,height:300});a.fit(ctx,{pairs:[],enemies:[]},bounds,2);
 assert.equal(a.width,rejectWide?960:1620);assert.equal(a.left,rejectWide?0:-330);assert.equal(bounds.left,rejectWide?30:-300);assert.equal(bounds.right,rejectWide?930:1260);
 assert.equal(a.snapshot().flatMaster?.worldWidth,rejectWide?undefined:1620);
 ctx.draws=[];ctx.ellipses=[];a.drawBackground(ctx);let dt=a.drawForeground(ctx,10);a.drawAtmosphere(ctx,dt);
 const span=rejectWide?960:1620, left=(960-span)/2, right=left+span;
 assert.ok(ctx.draws.length>=8&&ctx.draws.every(args=>args.length===5),'feathered procedural brushes, not old image plates');
 assert.ok(ctx.ellipses.some(e=>e[0]>left&&e[0]<left+span/3)&&ctx.ellipses.some(e=>e[0]>right-span/3&&e[0]<right),'particles cover both sides');
 if(!rejectWide)assert.ok(ctx.ellipses.some(e=>e[0]<0)&&ctx.ellipses.some(e=>e[0]>960),'effects cross old plate boundary');
 dt=a.drawForeground(ctx,58);a.drawAtmosphere(ctx,dt);a.drawBackground(ctx);a.drawForeground(ctx,58);let prior=a.snapshot();assert.ok(prior.scenicLayers[1].x>prior.scenicLayers[0].x,'foreground moves faster than horizon');
 a.setCinematicCamera(ctx,{zoom:1.7,x:480,y:270,darken:0});ctx.draws=[];a.drawBackground(ctx);
 const base=ctx.draws.filter(args=>args.length===9);assert.equal(base.length,2,'base drawn once across two horizon bands');
 assert.equal(base[0][7],span,'base keeps natural authored span');
 assert.equal(base[0][8],map.worldGroundY??manifest.worldGroundY,'closeup and static share approved ground framing');
 motion.matches=true;ctx.ellipses=[];a.drawBackground(ctx);dt=a.drawForeground(ctx,100);a.drawAtmosphere(ctx,dt);assert.equal(ctx.ellipses.length,0);assert.ok(a.snapshot().scenicLayers.every(l=>l.x===0&&l.y===0));
 console.log(map.id+' '+(rejectWide?'missing-wide fallback':'native 3:1 panorama')+' PASS');
}})().catch(e=>{console.error(e);process.exitCode=1});
