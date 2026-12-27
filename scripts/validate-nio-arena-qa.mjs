import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { asQaPreview } from './widescreen-preview-entry.mjs';
import { withArenaBodyScale } from './ironveil-layered-entry.mjs';
import { arenaDragDesired } from './ironveil-combat-flow.mjs';

const shared = new Map();
const sessionSource = await fs.readFile('runtime/ui/widescreen/preview-session.js','utf8');
const renderer = await fs.readFile('runtime/rendering/experiments/ironveil-layered.js','utf8');
const ashenWide=JSON.parse(await fs.readFile('assets/maps/experiments/cinematic-v5/manifest.json','utf8')).maps.find(m=>m.id==='ashen-expanse').wide;
function browser({arena = true, dedicated = false, floating = false, search = '', map, wide = false} = {}) {
  class Storage {
    constructor(data = new Map()) {this.data=data;}
    getItem(k){return this.data.get(String(k))??null;}
    setItem(k,v){this.data.set(String(k),String(v));}
    removeItem(k){this.data.delete(String(k));}
    key(i){return [...this.data.keys()][i]??null;}
    clear(){this.data.clear();}
  }
  const localStorage = new Storage(shared);
  const sessionStorage = new Storage();
  const manifest={href:arena?'ironveil.webmanifest':'widescreen.webmanifest'};
  const config={logicalSize:[960,540],walkBounds:{left:30,right:930,top:275,bottom:512},foreground:[],base:{file:'base.webp'},master:{width:5400,height:1080,file:'master.webp',directory:'master'},alternatives:[
    {id:'moonveil',title:'Moonveil Shrine',file:'moonveil-shrine.webp',width:1600,height:900,...(wide?{wide:{file:'moonveil-panorama.webp',width:wide==='ashen'?ashenWide.width:3072,height:wide==='ashen'?ashenWide.height:wide==='app'?1414:1152,walkBounds:wide==='ashen'?ashenWide.walkBounds:{left:wide==='app'?-65:-110,right:wide==='app'?1025:1060,top:275,bottom:512}},lighting:{thresholds:[50,120,0,20]}}:{})},
    {id:'ashline',title:'Ashline Foundry',file:'ashline-foundry.webp',width:1600,height:900}
  ]};
  const location={search,href:'https://test.example/'+(arena?'ironveil-layered.html':'widescreen.html')+search,replaced:null,reloaded:false,replace(url){this.replaced=url},reload(){this.reloaded=true}};
  const attrs=new Set([...(arena?['data-bb-ironveil']:[]),...(dedicated?['data-bb-preview-qa']:[]),...(floating?['data-bb-floating-tactical']:[])]);
  const document={documentElement:{hasAttribute:key=>attrs.has(key)},querySelector:()=>manifest,getElementById:id=>id==='bbIronveilManifest'?{textContent:JSON.stringify(config)}:null,addEventListener(){}};
  class Image { set src(value){this._src=value;this.naturalWidth=1600;this.naturalHeight=900;if(value.includes('master.webp')){this.naturalWidth=5400;this.naturalHeight=1080}if(value.includes('panorama.webp')){this.naturalWidth=wide==='ashen'?ashenWide.width:3072;this.naturalHeight=wide==='ashen'?ashenWide.height:wide==='app'?1414:1152}} get src(){return this._src} async decode(){}}
  const sandbox={window:{},URL,URLSearchParams,Storage,localStorage,sessionStorage,location,document,Image,matchMedia:()=>({matches:false})};
  vm.createContext(sandbox);
  vm.runInContext(sessionSource,sandbox);
  if(map) localStorage.setItem('bbArenaMap',map);
  return {sandbox,manifest,location,localStorage};
}

for (const arena of [false,true]) {
  const name=arena?'ironveil':'widescreen';
  const html=asQaPreview('<html data-bb-widescreen><head><link rel="manifest" href="'+name+'.webmanifest"></head></html>',arena);
  assert.ok(html.includes('data-bb-preview-qa'));
  assert.ok(html.includes(name+'-qa.webmanifest'));
  const normal=browser({arena});
  normal.localStorage.setItem('mode-test','normal');
  const legacy=browser({arena,search:'?qa=1'});
  assert.equal(legacy.sandbox.window.BlazingPreview.qa,true);
  assert.equal(new URL(legacy.location.replaced).pathname,arena?'/ironveil-qa.html':'/widescreen-qa.html');
  assert.equal(new URL(legacy.location.replaced).search,'');
  const qa=browser({arena,dedicated:true});
  assert.equal(qa.sandbox.window.BlazingPreview.qa,true);
  assert.equal(qa.location.replaced,null);
  assert.equal(qa.localStorage.getItem('mode-test'),null);
  qa.localStorage.setItem('mode-test','qa');
  assert.equal(normal.localStorage.getItem('mode-test'),'normal');
}

const qa=browser({dedicated:true,map:'moonveil'});
vm.runInContext(renderer,qa.sandbox);
const arena=qa.sandbox.window.BlazingIronveil;
assert.equal(await arena.ready,'flat');
assert.equal(arena.selectedMap.id,'moonveil');
assert.equal(arena.snapshot().props.length,0);
const fieldAttrs=new Set(),fieldStyles=new Map();
const field={style:{setProperty(k,v){fieldStyles.set(k,v)}},toggleAttribute(k,value){if(value)fieldAttrs.add(k);else fieldAttrs.delete(k);return Boolean(value);}};
let transform=[],plateDraws=0;const transformStack=[];
const ctx={canvas:{},setTransform(...args){transform=args},clearRect(){},save(){transformStack.push([...transform])},restore(){transform=transformStack.pop()},scale(){},translate(){},drawImage(){plateDraws++},fillRect(){}};
arena.measure(field,{width:900,height:320});
const bounds={};
arena.fit(ctx,{pairs:[],enemies:[]},bounds,2);
assert.deepEqual([bounds.left,bounds.right],[30,930]);
assert.equal(arena.width,960,'legacy flat plate must not expose mirrored wings');
assert.equal(arena.drawBackground(ctx),true);
const p=arena.inputPoint({getBoundingClientRect:()=>({left:0,top:0,width:900,height:320})},{clientX:0,clientY:160},{});
assert.equal(p.x,arena.left);
assert.equal(p.y,270);
const normalTransform=[...transform],normalBounds={...bounds};
arena.setCinematicCamera(ctx,{zoom:1.8,x:480,y:370,darken:.25});
assert.equal(transform[0],normalTransform[0]*1.8);
assert.ok(arena.drawBackground(ctx),'background is painted into the same transform while zooming');
assert.ok(plateDraws>=1,'decoded background art is drawn');
assert.equal(arena.snapshot().camera.zoom,1.8);
assert.deepEqual(bounds,normalBounds);
arena.setCinematicCamera(ctx,null);
assert.deepEqual(transform,normalTransform,'exact normal camera is restored');
assert.equal(arena.snapshot().camera,null);
// A subsequent character-specific wrapper must not change the map accessor.
const old=qa.sandbox.Storage.prototype.setItem;
qa.sandbox.Storage.prototype.setItem=function(k,v){return old.call(this,'maou:'+k,v)};
arena.chooseMap('ashline');
assert.equal(qa.location.reloaded,true);
const relaunch=browser({dedicated:true});
vm.runInContext(renderer,relaunch.sandbox);
assert.equal(relaunch.sandbox.window.BlazingIronveil.selectedMap.id,'ashline');
// Verify the same flat artwork uses the entire width at a phone aspect ratio,
 // without changing world bounds or input's inverse projection.
for (const search of ['', '?fit=balanced', '?fit=contain']) {
  const full=browser({dedicated:true,floating:true,map:'moonveil',search});
  vm.runInContext(renderer,full.sandbox);
  const camera=full.sandbox.window.BlazingIronveil;
  assert.equal(await camera.ready,'flat');
  camera.measure(field,{width:900,height:320});
  const testBounds={};
  camera.fit(ctx,{pairs:[],enemies:[]},testBounds,2);
  const contain=search.includes('contain'),balanced=search.includes('balanced');
  const fit=320/540,cover=900/960;
  const scale=contain?fit:balanced?fit+(cover-fit)*.78:cover;
  assert.equal(fieldAttrs.has('data-bb-width-cover'),!contain);
  assert.equal(camera.snapshot().framing.mode,contain?'contain':balanced?'balanced':'width-cover');
  assert.ok(Math.abs(camera.snapshot().framing.visibleTop-(contain?0:540-320/scale))<.001);
  assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-canvas-width'))-960*scale)<.001);
  assert.ok(Math.abs(camera.snapshot().framing.fighterScale-(contain?1:balanced?.98:.95))<.001);
  assert.ok(Math.abs(camera.actorScale(393.5)-camera.snapshot().framing.fighterScale)<.001);
  assert.deepEqual(testBounds,normalBounds,'cover retains authored combat bounds');
  const rect={left:(900-960*scale)/2,top:320-540*scale,width:960*scale,height:540*scale};
  const pt=camera.inputPoint({getBoundingClientRect:()=>rect},{clientX:rect.left+rect.width*.25,clientY:rect.top+rect.height*.75},{});
  assert.ok(Math.abs(pt.x-240)<.01&&Math.abs(pt.y-405)<.01,'input stays registered with the plate');
}
console.log('Floating camera PASS: uniform width cover, balanced and contain comparison, unchanged bounds and input transform.');
// Future V5 masters are centered on the same old 960-world-unit plate.
const panorama=browser({dedicated:true,floating:true,map:'moonveil',wide:true});
let lightProjection;
panorama.sandbox.window.BlazingArenaLighting={prepare(image,profile,w,h,left){lightProjection=[w,h,left]},snapshot(){return {ready:true}}};
vm.runInContext(renderer,panorama.sandbox);
const wideArena=panorama.sandbox.window.BlazingIronveil;
assert.equal(await wideArena.ready,'flat');
assert.deepEqual(lightProjection,[1440,540,-240]);
wideArena.measure(field,{width:1536,height:579});
const wideBounds={};
wideArena.fit(ctx,{pairs:[],enemies:[]},wideBounds,2);
assert.deepEqual(wideBounds,{left:-110,right:1060,top:275,bottom:512},'explicit calibrated panorama floor');
assert.equal(wideArena.snapshot().flatMaster.worldWidth,1440);
assert.ok(wideArena.snapshot().framing.visibleTop<1,'native 2.67:1 plate keeps full vertical composition');
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-canvas-width'))-1536)<2);
wideArena.measure(field,{width:1536,height:707});
wideArena.fit(ctx,{pairs:[],enemies:[]},wideBounds,2);
const appSpan=1536/707*540;
assert.ok(Math.abs(wideArena.snapshot().view.width-appSpan)<.01);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-height'))-707)<.01);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-canvas-width'))-1536)<.01);
assert.equal(wideArena.actorScale(275),.84);
assert.ok(Math.abs(wideArena.actorScale(512)-1.16)<1e-9);
assert.deepEqual({...wideArena.encounterBounds},wideBounds);
assert.ok(wideArena.snapshot().framing.visibleWidthRatio>.80&&wideArena.snapshot().framing.visibleWidthRatio<.83,'old 8:3 plate requires horizontal crop in a 2.17:1 viewport');
const appRect={left:0,top:0,width:1536,height:707};
const edge=wideArena.inputPoint({getBoundingClientRect:()=>appRect},{clientX:(wideBounds.right-wideArena.left)*1536/appSpan,clientY:420*707/540},{});
assert.ok(Math.abs(edge.x-wideBounds.right)<.01&&Math.abs(edge.y-420)<.01);
// Explicit full-map QA projection: preserve every source pixel while only
// the environmental plate is compressed horizontally. Actors stay isotropic.
const fullMap=browser({dedicated:true,floating:true,map:'moonveil',wide:true,search:'?fit=full'});
fullMap.sandbox.window.innerWidth=1536;fullMap.sandbox.window.innerHeight=707;
let projectedLight;
fullMap.sandbox.window.BlazingArenaLighting={prepare(){},setProjection(...args){projectedLight=args},snapshot(){return {ready:true}}};
vm.runInContext(renderer,fullMap.sandbox);
const fullArena=fullMap.sandbox.window.BlazingIronveil;
await fullArena.ready;
const fullSpawn=fullArena.encounterBounds, fullBounds={};
fullArena.measure(field,appRect);
fullArena.fit(ctx,{pairs:[],enemies:[]},fullBounds,2);
assert.deepEqual({...fullSpawn},fullBounds);
assert.equal(fullArena.snapshot().framing.mode,'full-projection');
assert.equal(fullArena.snapshot().framing.visibleWidthRatio,1);
assert.ok(Math.abs(fullArena.snapshot().framing.artHorizontalScale-appSpan/1440)<.001);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-flat-art-width'))-1536)<.01);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-height'))-707)<.01);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-canvas-width'))-1536)<.01);
assert.ok(Math.abs(projectedLight[0]-appSpan)<.01&&Math.abs(projectedLight[2]-fullArena.left)<.01);
assert.ok(Math.abs(transform[0]-transform[3])<.003,'actor world transform remains isotropic');
const fullPoint=fullArena.inputPoint({getBoundingClientRect:()=>appRect},{clientX:768,clientY:353.5},{});
assert.ok(Math.abs(fullPoint.x-480)<.01&&Math.abs(fullPoint.y-270)<.01);
assert.ok(Math.abs(fullBounds.left-(480+(-110-480)*appSpan/1440))<.01);
console.log('Full-map projection PASS: complete art, edge-to-edge, projected lighting and floor, uniform actors and input.');
// The accepted native 2.32:1 Ashen preview is projected without crop in both
// standalone app and in-browser gameplay. Preserve the newly calibrated floor.
assert.equal(ashenWide.file,'cinematic-v5/ashen-expanse-panorama.jpeg');
assert.equal(ashenWide.qualityTier,'preview');
for(const h of [707,620]) {
  const scene=browser({dedicated:true,floating:true,map:'moonveil',wide:'ashen',search:'?fit=full'});
  scene.sandbox.window.innerWidth=1536;scene.sandbox.window.innerHeight=h;
  vm.runInContext(renderer,scene.sandbox);
  const a=scene.sandbox.window.BlazingIronveil;
  await a.ready;
  const expected=a.encounterBounds,b={};
  a.measure(field,{width:1536,height:h});a.fit(ctx,{pairs:[],enemies:[]},b,2);
  assert.deepEqual({...expected},b);
  assert.equal(a.snapshot().framing.visibleWidthRatio,1);
  assert.equal(a.snapshot().framing.visibleTop,0);
  assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-flat-art-width'))-1536)<.01);
  assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-height'))-h)<.01);
  assert.equal(b.top,302);assert.equal(b.bottom,516);
  assert.ok(Math.abs(a.actorScale(b.top)-.84)<.001&&Math.abs(a.actorScale(b.bottom)-1.16)<.001);
  assert.ok(b.left<0&&b.right>960);
}
console.log('Ashen 2.32:1 preview PASS: both viewport modes, full original image, calibrated floor and depth.');
const appMaster=browser({dedicated:true,floating:true,map:'moonveil',wide:'app'});
appMaster.sandbox.window.innerWidth=1536;appMaster.sandbox.window.innerHeight=707;
vm.runInContext(renderer,appMaster.sandbox);
const appArena=appMaster.sandbox.window.BlazingIronveil;
assert.equal(await appArena.ready,'flat');
const spawn=appArena.encounterBounds;
appArena.measure(field,appRect);
const actual={};appArena.fit(ctx,{pairs:[],enemies:[]},actual,2);
assert.deepEqual({...spawn},actual,'initial formation uses real visible floor before first render');
assert.ok(actual.left<0&&actual.right>960);
assert.ok(Math.abs(appArena.snapshot().framing.visibleWidthRatio-1)<.001,'native app master has zero horizontal crop');
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-height'))-707)<.01);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-canvas-width'))-1536)<.01);
console.log('Panoramic plate PASS: old source minimal cover; 3072x1414 source full-screen without crop; initial formation, input and lighting registered.');
const iron=browser({dedicated:true,floating:true,map:'ironveil'});
iron.sandbox.window.innerWidth=1536;iron.sandbox.window.innerHeight=707;
vm.runInContext(renderer,iron.sandbox);
const bridge=iron.sandbox.window.BlazingIronveil;await bridge.ready;
const bridgeSpawn=bridge.encounterBounds;
bridge.measure(field,appRect);
const bridgeBounds={};bridge.fit(ctx,{pairs:[],enemies:[]},bridgeBounds,2);
assert.deepEqual({...bridgeSpawn},bridgeBounds);
assert.equal(bridgeBounds.top,235);assert.equal(bridgeBounds.bottom,516);
assert.ok(bridgeBounds.left<0&&bridgeBounds.right>960);
assert.ok(Math.abs(parseFloat(fieldStyles.get('--bb-ironveil-height'))-707)<.01);
console.log('Ironveil full-bleed and wider floor/formation PASS.');
console.log('Nio Arena QA targeted validation PASS: dedicated launch, legacy canonicalization, QA storage isolation, adaptive map floor and persistent map selection.');

const controller = await fs.readFile('runtime/combat/combat-presentation-controller.js','utf8');
function bodyPlacement(source, name,depthScale=1) {
  const window={BLAZING_UNIT_DATA:{nio:{display_name:'Nio',render:{frame_registration:'fixed_canvas'}},maou:{display_name:'Sadao Maou',render:{frame_registration:'fixed_canvas'}},itachi:{display_name:'Itachi',render:{}}},BLAZING_FIGHTER_VISUAL_STANDARD:{approvedBodyScale:{'Sadao Maou':1.08}}};
  vm.runInNewContext(source,{window,console});
  return window.BlazingCombatPresentation.approvedBodyPlacement(name,null,{height:100,width:60,y:-88,depthScale});
}
for(const name of ['Nio','Sadao Maou','Itachi']) {
  const normal=bodyPlacement(controller,name);
  const enlarged=bodyPlacement(withArenaBodyScale(controller),name);
  const factor=1.12*(name==='Nio'?1.15:name==='Itachi'?.95:1.04);
  assert.ok(Math.abs(enlarged.height-normal.height*factor)<.001);
  assert.ok(Math.abs(enlarged.width-normal.width*factor)<.001);
  const foot=name==='Itachi'?1:700/768;
  assert.ok(Math.abs(enlarged.y+enlarged.height*foot-(normal.y+normal.height*foot))<.001);
  const near=bodyPlacement(withArenaBodyScale(controller),name,1.12),far=bodyPlacement(withArenaBodyScale(controller),name,.88);
  assert.ok(Math.abs(near.height/far.height-1.12/.88)<.001);
  assert.ok(Math.abs(near.y+near.height*foot-(far.y+far.height*foot))<.001,'depth preserves the same foot pivot');
}
console.log('Arena presentation PASS: measured Itachi/Sadao correction, Nio retained, 88–112% perspective with stable visual foot pivot.');


// Verify actual runtime files and the shared combat impact timeline.
for (const action of ['run','attack']) {
  for(let i=1;i<=8;i++) {
    const path='_not_for_runtime/nio-qa/runtime/'+action+'/frame_'+String(i).padStart(2,'0')+'.png';
    const bytes=await fs.readFile(path);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),512);
    assert.equal(bytes.readUInt32BE(20),768);
    assert.equal(bytes[25],6,'RGBA transparent canvas');
  }
}
const presentationWindow={};
vm.runInNewContext(withArenaBodyScale(controller),{window:presentationWindow,console});
const nio={display_name:'Nio',abilities:{basic:{delivery:'melee'}},animation_standard:{animations:{
  basic_attack:{frames:Array.from({length:8},(_,i)=>String(i)),frame_ms:90,events:[{frame:5,event:'apply_melee'}]}
}}};
const presentation=presentationWindow.BlazingCombatPresentation;
assert.equal(presentation.isConfiguredMeleeBasic(nio,'basic_attack'),true);
const timing=presentation.timelineFor(nio,8);
assert.equal(timing.impactMs,360);
assert.equal(timing.animationMs,720);
assert.equal(timing.totalMs,810);
console.log('Nio run/attack candidate assets PASS: 16 RGBA PNGs at 512x768 and shared melee impact on punch frame 5.');

// Drive the real generated configured attack controller on a deterministic
// clock. A chained hit retains its last contact; the next hit begins there,
// not at the logical home. A single-hit default still performs its own return.
let clock=0,scheduled=[];
const chainWindow={};
vm.runInNewContext(withArenaBodyScale(controller),{window:chainWindow,console,performance:{now:()=>clock}});
const chainController=chainWindow.BlazingCombatPresentation;
const live={positions:{}},home={x:280,y:430},first={x:410,y:380,r:19},second={x:430,y:460,r:19};
const impacts=[];
function drive(from,target,deferReturn){
 let done=0;
 const ok=chainController.runConfiguredAttack({
  unitData:nio,unitName:'Nio',from,target,frames:Array(8).fill(null),state:{},bounds:{left:30,right:930,top:275,bottom:512},
  tokenAlive:()=>true,ensureState:()=>live,lockFacing(){},clearFacing(){},deferReturn,
  onImpact:()=>impacts.push({x:live.positions.Nio.x,y:live.positions.Nio.y}),onDone:()=>done++,
  requestFrame:fn=>scheduled.push(fn)
 });
 assert.equal(ok,true);
 for(let i=0;scheduled.length&&i<150;i++){clock+=20;scheduled.shift()(clock)}
 assert.equal(scheduled.length,0);
 assert.equal(done,1);
}
drive(home,first,true);
const contact1={...live.positions.Nio};
assert.equal(live.bbArenaChainHeld.Nio,true);
assert.deepEqual(contact1,impacts[0]);
drive(contact1,second,true);
assert.equal(live.bbArenaChainHeld.Nio,true);
assert.equal(impacts.length,2);
const secondContact=live.positions.Nio;
assert.ok(Math.abs(Math.hypot(second.x-secondContact.x,second.y-secondContact.y)-47)<.001,'second contact uses the approved radial melee standoff');
assert.ok(Math.hypot(secondContact.x-contact1.x,secondContact.y-contact1.y)>1,'chain advances from first contact');
assert.ok(Math.hypot(secondContact.x-home.x,secondContact.y-home.y)>1,'chain does not return home');
assert.equal(live.attackPose.Nio,undefined);
drive(home,first,false);
assert.equal(live.positions.Nio,undefined);
assert.equal(live.bbArenaChainHeld.Nio,undefined);
console.log('Arena configured chain PASS: two impact callbacks, retained contact positions, stationary holds and unchanged single-hit return.');

// Run panorama and fallback regression within the existing QA workflow.
await (await import('./panorama-arena-test.cjs')).default;

// Long-gesture mapping is reversible and independent of frame cadence; no
// near-origin sensitivity change or vertical acceleration.
const origin={x:400,y:420},grab={x:-200,y:240};
assert.deepEqual(arenaDragDesired({x:600,y:180},grab,origin,true),origin);
assert.deepEqual(arenaDragDesired({x:658,y:192},grab,origin,true),{x:458,y:432});
assert.deepEqual(arenaDragDesired({x:800,y:180},grab,origin,false),{x:600,y:420});
assert.ok(Math.abs(arenaDragDesired({x:800,y:180},grab,origin,true).x-635.84)<.001);
assert.ok(Math.abs(arenaDragDesired({x:400,y:180},grab,origin,true).x-164.16)<.001);
for(let x=510;x<890;x++)assert.ok(arenaDragDesired({x:x+1,y:180},grab,origin,true).x>arenaDragDesired({x,y:180},grab,origin,true).x);
console.log('Touch movement PASS: continuous symmetric long-swipe boost, short precision, exact origin and mouse mapping.');

