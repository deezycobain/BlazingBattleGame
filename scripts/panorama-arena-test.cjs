const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const manifest=JSON.parse(fs.readFileSync('assets/maps/experiments/cinematic-v4/manifest.json'));
const runtime=fs.readFileSync('runtime/rendering/experiments/ironveil-layered.js','utf8');
module.exports=(async()=>{for(const map of manifest.maps)for(const rejectWide of [false,true])for(const floating of (rejectWide?[false]:[false,true])){
 const dims=map.wide;
 const ctx={canvas:{width:0,height:0},draws:[],ellipses:[],createRadialGradient(){return {addColorStop(){}}},save(){},restore(){},translate(){},scale(x,y){assert.ok(x>0&&y>0,'no mirror')},drawImage(...args){this.draws.push(args)},setTransform(){},clearRect(){},fillRect(){},beginPath(){},ellipse(...args){this.ellipses.push(args)},fill(){}};
 const config={logicalSize:[960,540],walkBounds:{left:30,right:930,top:275,bottom:512},master:{width:5400},foreground:[],alternatives:[{...map,...manifest.canvas,title:map.name,file:'background.webp',worldGroundY:map.worldGroundY??manifest.worldGroundY,layers:map.layers,edges:{...manifest.edgeAtlas,rects:map.edgeRects}}]};
 const motion={matches:false},window={BlazingBattlePause:{isPaused:()=>false}},styles={};
 const document={documentElement:{hasAttribute:()=>floating},hidden:false,getElementById:id=>id==='bbIronveilManifest'?{textContent:JSON.stringify(config)}:{classList:{contains:()=>true}},createElement:()=>({width:0,height:0,getContext:()=>ctx,toBlob:fn=>fn({})}),addEventListener(){}};
 class Image{set src(url){this.url=url;this.naturalWidth=url.includes('edge-props')?1536:url.includes('panorama')?dims.width:1672;this.naturalHeight=url.includes('edge-props')?1024:url.includes('panorama')?dims.height:941} get src(){return this.url} async decode(){if(rejectWide&&this.url.includes('panorama'))throw Error('missing art')}}
 const sandbox={window,document,Image,URLSearchParams,location:{search:''},URL:{createObjectURL:()=> 'blob:test'},localStorage:{getItem:()=>map.id,setItem(){}},matchMedia:()=>motion,console};
 vm.runInNewContext(runtime,sandbox);const a=window.BlazingIronveil;assert.equal(await a.ready,'cinematic');const field={style:{setProperty(k,v){styles[k]=v}}},bounds={};
 a.measure(field,{width:900,height:300});a.fit(ctx,{pairs:[],enemies:[]},bounds,2);
 if(floating){
  const closer=Math.floor(1620/1.012);
  assert.equal(a.width,closer);
  assert.ok(Math.abs(parseFloat(styles['--bb-ironveil-canvas-width'])-900)<.001,'native panorama still fills screen');
  assert.ok(a.snapshot().framing.visibleTop>0&&a.snapshot().framing.visibleTop<10,'restrained panoramic zoom');
  assert.equal(a.snapshot().framing.fighterScale,1);
  const edgeEnemy={hp:1,x:a.left+a.width-30};
  a.measure(field,{width:720,height:300});a.fit(ctx,{pairs:[],enemies:[edgeEnemy]},bounds,2);
  assert.equal(a.width,closer,'a live actor at the edge protects the visible world span');
  console.log(map.id+' calibrated full-width panorama PASS');continue;
 }
 assert.equal(a.width,rejectWide?960:1620);assert.equal(a.left,rejectWide?0:-330);assert.equal(bounds.left,rejectWide?30:-300);assert.equal(bounds.right,rejectWide?930:1260);
 assert.equal(a.snapshot().flatMaster?.worldWidth,rejectWide?undefined:1620);
 ctx.draws=[];ctx.ellipses=[];a.drawBackground(ctx);let dt=a.drawForeground(ctx,10);a.drawAtmosphere(ctx,dt);
 const span=rejectWide?960:1620, left=(960-span)/2, right=left+span;
 assert.ok(ctx.draws.filter(args=>args.length===5).length>=6,'feathered procedural brushes, not old image plates');
 const props=ctx.draws.filter(args=>args.length===9);assert.equal(props.length,2,'two distinct near-camera props');
 assert.ok(a.snapshot().edgeReady);assert.ok(props[0][5]<left&&props[1][5]+props[1][7]>right,'edge props extend past view boundaries');
 assert.ok(a.actorScale(275)<1&&a.actorScale(512)>1&&Math.abs(a.actorScale(393.5)-1)<1e-8,'bounded perspective');
 assert.equal(a.actorScale(0),.88);assert.equal(a.actorScale(999),1.12);
 assert.ok(props.every(p=>p[7]>=span*.20&&Math.abs(p[6]+p[8]-540)<1e-8),'full taller edge silhouettes anchored to battlefield bottom');
 const kind=a.snapshot().profile;
 if(kind==='mist') assert.equal(ctx.ellipses.length,0,'mist not generic particles');
 else assert.ok(ctx.ellipses.length>0,'distinct weather particles');
 if(kind==='sand'&&!rejectWide)assert.ok(ctx.ellipses.some(e=>e[0]<0)&&ctx.ellipses.some(e=>e[0]>960),'sand crosses old plate boundary');
 a.fit(ctx,{pairs:[],enemies:[],ready:{ref:{x:right-30}}},bounds,2);
 dt=a.drawForeground(ctx,58);a.drawAtmosphere(ctx,dt);a.drawBackground(ctx);a.drawForeground(ctx,58);
 const stationary=ctx.draws.filter(args=>args.length===9).slice(-2);assert.deepEqual(stationary.map(p=>p.slice(5)),props.map(p=>p.slice(5)),'actor movement never slides foreground props');
 a.setCinematicCamera(ctx,{zoom:1.08,x:530,y:270,darken:0});ctx.draws=[];a.drawForeground(ctx,58);
 const moved=ctx.draws.filter(args=>args.length===9);assert.equal(moved.length,2);assert.ok(moved[0][5]<props[0][5],'real camera translation shifts near layer');
 assert.equal(a.snapshot().edgeCameraOffset,-20);
 a.setCinematicCamera(ctx,{zoom:1.7,x:480,y:270,darken:0});ctx.draws=[];a.drawBackground(ctx);
 const base=ctx.draws.filter(args=>args.length===9);assert.equal(base.length,2,'base drawn once across two horizon bands');
 assert.equal(base[0][7],span,'base keeps natural authored span');
 assert.equal(base[0][8],map.worldGroundY??manifest.worldGroundY,'closeup and static share approved ground framing');
 motion.matches=true;ctx.ellipses=[];a.drawBackground(ctx);dt=a.drawForeground(ctx,100);a.drawAtmosphere(ctx,dt);assert.equal(ctx.ellipses.length,0);assert.ok(a.snapshot().scenicLayers.every(l=>l.x===0&&l.y===0));
 console.log(map.id+' '+(rejectWide?'missing-wide fallback':'native 3:1 panorama')+' PASS');
}})().catch(e=>{console.error(e);process.exitCode=1});

