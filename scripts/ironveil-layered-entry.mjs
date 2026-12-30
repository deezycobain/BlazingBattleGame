import fs from 'node:fs/promises';
import { replaceOne, withPreviewShell } from './widescreen-preview-entry.mjs';
import { addNioQa } from './nio-ironveil-qa.mjs';
import { addJohnnyQa, johnBodyScale } from './johnny-fore-qa.mjs';
import { withArenaEncounters } from './arena-encounter-entry.mjs';
import { withArenaFighterPolish } from './arena-fighter-polish.mjs';
import { withArenaPremiumHud } from './arena-premium-hud.mjs';
import { withMagneticMoveCancel, withArenaBasicChain, withDeferredConfiguredReturn } from './ironveil-combat-flow.mjs';

export function withArenaBodyScale(controller) {
  const scaleAnchor = 'const factor=window.BLAZING_FIGHTER_VISUAL_STANDARD?.approvedBodyScale?.[name]??1;';
  controller = replaceOne(controller,'function approvedBodyPlacement(name,sprite,{height,width,y})','function approvedBodyPlacement(name,sprite,{height,width,y,depthScale=1})');
  controller = replaceOne(controller, scaleAnchor,
    `const factor=(window.BLAZING_FIGHTER_VISUAL_STANDARD?.approvedBodyScale?.[name]??1)*1.12*(name==='Johnny Fore'?${johnBodyScale}:name==='Nio'?1.15:name==='Itachi'?.95:name==='Sadao Maou'?1.04:1)*depthScale;`);
  controller = replaceOne(controller,'if(factor===1)return {height,width,y};', "if(['Ashbound Foot Soldier','Cinder Brute'].includes(name))return {height:height*factor,width:width*factor,y:y+height-height*factor*461/512};\n if(factor===1)return {height,width,y};");
  // Nio's running frames must face where he actually travels, including the
  // normal configured melee return; the other fighters keep their old behavior.
  // The controller owns encounter readiness; include both sequences only for Nio.
  controller = replaceOne(controller, 'flattenImages(actor?.attack,images)}',
    "flattenImages(actor?.attack,images);if(actor?.name==='Nio')flattenImages(window.BB_NIO_QA_ACTION_FRAMES,images)}");
  controller = replaceOne(controller, "if(phase==='approach'){const t=", "if(phase==='approach'){if((['Nio','Johnny Fore','Ashbound Foot Soldier','Cinder Brute'].includes(unitName)||unitName.startsWith('Ashbound Foot Soldier ')||unitName.startsWith('Cinder Brute ')))lockFacing(live,unitName,from,contact);const t=");
  controller = replaceOne(controller, "phase='return';attackStart=now;if(live.attackPose)", "phase='return';attackStart=now;if((['Nio','Johnny Fore','Ashbound Foot Soldier','Cinder Brute'].includes(unitName)||unitName.startsWith('Ashbound Foot Soldier ')||unitName.startsWith('Cinder Brute ')))lockFacing(live,unitName,contact,from);if(live.attackPose)");
  return withDeferredConfiguredReturn(controller);
}

// The shared input pipeline already stores a world-space offset between the
// initial pointer and the selected fighter. Expand only the arena pickup zone;
// movement/clamping, drag facing, collision, settle and action resolution stay
// with the existing engine. Both native touch and bridged mouse use this path.
export function withRelativeBattlefieldInput(html) {
  const patch = (before, after) => { html = replaceOne(html, before, after); };
  const hitTest = " const desktopPointer=ev.pointerType==='mouse'||(!ev.pointerType&&ev instanceof MouseEvent);\n const mouseBodyHit=desktopPointer&&p&&Math.abs(pt.x-p.x)<=96&&pt.y>=p.y-220&&pt.y<=p.y+52;\n const inputRadius=desktopPointer?Math.max(UNIT_TOUCH_RADIUS,118):UNIT_TOUCH_RADIUS;\n if(!p||!pairAlive(p)||(!mouseBodyHit&&d(pt,p)>inputRadius))return;";
  patch(hitTest, " if(!p||S.ready?.kind!=='pair'||!pairAlive(p))return;\n bbArenaDragPointerId=ev.pointerId;");
  patch("cvs.addEventListener('pointerdown',ev=>{", `let bbArenaDragPointerId=null;
cvs.addEventListener('pointerdown',ev=>{
 if(ev.pointerType==='mouse'&&ev.button!==0){ev.preventDefault();return;}
 if(S.drag||ev.isPrimary===false||window.BlazingBattlePause?.isPaused?.())return;`);
  patch("cvs.addEventListener('pointermove',ev=>{", `cvs.addEventListener('pointermove',ev=>{
 if(bbArenaDragPointerId!==ev.pointerId||ev.isPrimary===false)return;
 if(window.BlazingBattlePause?.isPaused?.()){bbArenaCancelDrag();return;}`);
  patch("cvs.addEventListener('pointerup',ev=>{", `cvs.addEventListener('pointerup',ev=>{
 if(bbArenaDragPointerId!==ev.pointerId||ev.isPrimary===false)return;
 if(window.BlazingBattlePause?.isPaused?.()){bbArenaCancelDrag();return;}
 bbArenaDragPointerId=null;`);
  // Reuse engine cancellation (including origin restoration); unexpected native
  // capture loss, app backgrounding, or window blur must never commit an attack.
  const cancelOpen = "cvs.addEventListener('pointercancel',()=>{";
  const start = html.indexOf(cancelOpen);
  const closeAt = html.indexOf('\n});',start);
  if(start < 0 || closeAt < 0)throw Error('Arena input: missing cancellation handler');
  const oldCancel = html.slice(start,closeAt+4);
  let cancel = replaceOne(oldCancel,cancelOpen,`function bbArenaCancelDrag(ev){
 const owned=bbArenaDragPointerId;
 if(owned===null||(ev&&owned!==ev.pointerId))return;
 bbArenaDragPointerId=null;
 try{if(cvs.hasPointerCapture?.(owned))cvs.releasePointerCapture(owned)}catch(_e){}`);
  cancel = replaceOne(cancel,'let p=S.ready?.ref;','let p=S.dragUnitRef||S.ready?.ref;');
  cancel = replaceOne(cancel,'updateUI();','S.dragGrabOffset=null;S.dragFacing=null;\n updateUI();');
  const close = cancel.lastIndexOf('});');
  if(close < 0 || cancel.slice(close+3).trim())throw Error('Arena input: unexpected cancellation boundary');
  cancel = cancel.slice(0,close)+`}
cvs.addEventListener('pointercancel',bbArenaCancelDrag);
cvs.addEventListener('lostpointercapture',bbArenaCancelDrag);
// The desktop context menu must not swallow the next left-button battle gesture.
document.addEventListener('contextmenu',ev=>{
 if(!document.getElementById('battleScreen')?.classList.contains('active')||ev.target?.closest?.('button,a,input,select,textarea,[role="button"]'))return;
 const r=cvs.getBoundingClientRect();
 if(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom)ev.preventDefault();
},true);
window.addEventListener('blur',()=>bbArenaCancelDrag());
document.addEventListener('visibilitychange',()=>{if(document.hidden)bbArenaCancelDrag()});

`;
  return replaceOne(html,oldCancel,cancel);
}

export async function createIronveilEntry(landscape) {
  const manifest = await fs.readFile('dist/assets/maps/experiments/ironveil-layered-v1/manifest.json', 'utf8');
  const config = JSON.parse(manifest);
  // Flat authored plates retain their full composition; only an authored wide master expands the field.
  config.alternatives = [
    { id: 'moonveil', title: 'Moonveil Shrine', file: 'moonveil-shrine.webp', width: 1600, height: 900,
      wide: { file: 'moonveil-shrine-wide.webp', width: 2231, height: 705 } },
    { id: 'ashline', title: 'Ashline Foundry', file: 'ashline-foundry.webp', width: 1600, height: 900 },
  ];
  const cinematicDir = 'cinematic-v4/';
  const cinematic = JSON.parse(await fs.readFile('dist/assets/maps/experiments/' + cinematicDir + 'manifest.json', 'utf8'));
  if (cinematic.canvas.width !== 1672 || cinematic.canvas.height !== 941 || cinematic.worldGroundY >= config.walkBounds.top) {
    throw Error('Cinematic map pack: ground framing must be above the combat boundary');
  }
  const atlas=cinematic.edgeAtlas;
  if(atlas?.file!=='edge-props.webp'||atlas.width!==1536||atlas.height!==1024)throw Error('Invalid cinematic edge atlas');
  await fs.access('dist/assets/maps/experiments/'+cinematicDir+atlas.file);
  for (const map of cinematic.maps) {
    if(map.edgeRects?.length!==2||map.edgeRects.some(([x,y,w,h])=>x<0||y<0||w<=0||h<=0||x+w>atlas.width||y+h>atlas.height))throw Error('Invalid edge props: '+map.id);
    if ((map.worldGroundY ?? cinematic.worldGroundY) >= config.walkBounds.top) throw Error('Ground framing crosses walk boundary: ' + map.id);
    if (map.visualGroundStartY <= 0 || map.visualGroundStartY >= 1) throw Error('Invalid cinematic horizon: ' + map.id);
    const directory = cinematicDir + map.id + '/';
    const layers = Object.fromEntries(Object.entries(map.layers).map(([key, layer]) => {
      const { sharedFile, ...settings } = layer;
      const file = sharedFile || directory + layer.file;
      if (file.includes('..') || !file.startsWith('cinematic-') || !file.endsWith('.webp')) {
        throw Error('Invalid cinematic asset path: ' + file);
      }
      return [key, { ...settings, file }];
    }));
    for (const layer of Object.values(layers)) await fs.access('dist/assets/maps/experiments/' + layer.file);
    let wide;
    if(map.wide){
      const {file,width,height,visualGroundStartY}=map.wide;
      if(file!=='panorama.webp'||width/height<2.9||width/height>5||!(visualGroundStartY>0&&visualGroundStartY<1))throw Error('Invalid panoramic master: '+map.id);
      wide={file:directory+file,width,height,visualGroundStartY};
      await fs.access('dist/assets/maps/experiments/'+wide.file);
    }
    config.alternatives.push({
      id: map.id, title: map.name, ...cinematic.canvas, wide,
      file: layers.background.file, layers, visualGroundStartY: map.visualGroundStartY, worldGroundY: map.worldGroundY ?? cinematic.worldGroundY, atmosphereRevision: cinematic.atmosphereRevision, edges:{...atlas,file:cinematicDir+atlas.file,rects:map.edgeRects},
    });
  }
  const v5 = JSON.parse(await fs.readFile('dist/assets/maps/experiments/cinematic-v5/manifest.json', 'utf8'));
  if(v5.version!==1||v5.maps.length!==8)throw Error('Invalid V5 map catalog');
  for(const map of v5.maps){
    const b=map.walkBounds,l=map.lighting;
    if(config.alternatives.some(m=>m.id===map.id)||map.file!=='cinematic-v5/'+map.id+'.webp'||map.width!==2048||map.height!==1152
       ||!b||b.left<0||b.right>960||b.top<0||b.bottom>540||b.right-b.left<600||b.bottom-b.top<150
       ||!l||l.thresholds.length!==4||l.thresholds[0]>=l.thresholds[1]||l.thresholds[2]>=l.thresholds[3])throw Error('Invalid V5 arena: '+map.id);
    if(map.wide){
      const {file,width,height}=map.wide;
      // Explicit exception for the user-approved native-resolution Ashen QA rendition.
      const ashenPreview=map.id==='ashen-expanse'&&map.wide.qualityTier==='preview'&&width===1536&&height===662&&file==='cinematic-v5/ashen-expanse-panorama.jpeg';
      if(!['.webp','.jpeg','.png'].some(ext=>file==='cinematic-v5/'+map.id+'-panorama'+ext)||!((width===3072&&height===1152)||(width===1536&&height===576)||(width>=3072&&width/height>=2.1&&width/height<=2.4)||ashenPreview))
        throw Error('Invalid V5 panoramic master (8:3 legacy or 2.1–2.4 app master): '+map.id);
      const wb=map.wide.walkBounds;
      const authoredSpan=width/height*540, authoredLeft=(960-authoredSpan)/2;
      if(!wb||wb.left<authoredLeft+34||wb.right>authoredLeft+authoredSpan-34||wb.right-wb.left<600||wb.top<0||wb.bottom>540||wb.bottom-wb.top<150)
        throw Error('Invalid V5 panoramic floor bounds: '+map.id);
    }
    config.alternatives.push(map);
  }
  // Revised V6 plates are native, lossless WebP QA assets. Retain the original JPEGs for rollback.
  const v6 = JSON.parse(await fs.readFile('dist/assets/maps/experiments/cinematic-v6-preview/manifest.json', 'utf8'));
  const previewIds = ["void-citadel","crimson-eclipse","imperial-district","astral-sanctuary","jade-sanctuary"];
  if(v6.version!==1||v6.maps.length!==previewIds.length)throw Error('Invalid native preview catalog');
  for(const [i,map] of v6.maps.entries()){
    const b=map.walkBounds,wb=map.wide?.walkBounds,l=map.lighting;
    const minDepth=150;
    const authoredLeft=(960-map.width/map.height*540)/2, authoredRight=960-authoredLeft;
    if(map.id!==previewIds[i]||config.alternatives.some(m=>m.id===map.id)
      ||map.file!=='cinematic-v6-preview/'+map.id+'.webp'||!Number.isInteger(map.width)||!Number.isInteger(map.height)||map.width<1850||map.height<790||map.width/map.height<2.27||map.width/map.height>2.37||map.qualityTier!=='preview'
      ||map.wide?.file!==map.file||map.wide.width!==map.width||map.wide.height!==map.height||map.wide.qualityTier!=='preview'
      ||!b||b.left<0||b.right>960||b.top<0||b.bottom>540||b.right-b.left<600||b.bottom-b.top<minDepth
      ||!wb||wb.left<authoredLeft+34||wb.right>authoredRight-34||wb.top!==b.top||wb.bottom!==b.bottom||wb.right-wb.left<600
      ||!l||l.thresholds.length!==4||l.thresholds[0]>=l.thresholds[1]||l.thresholds[2]>=l.thresholds[3]
      ||!l.colorGrade||!Array.isArray(l.colorGrade.thresholds)||l.colorGrade.thresholds.length!==4
      ||!l.colorGrade.thresholds.every(Number.isFinite)||l.colorGrade.thresholds[0]>=l.colorGrade.thresholds[1]||l.colorGrade.thresholds[2]>=l.colorGrade.thresholds[3]
      ||(l.colorGrade.key!==undefined&&l.colorGrade.key!=='luma')
      ||![l.colorGrade.shadow,l.colorGrade.sun].every(g=>Array.isArray(g)&&g.length===3&&g.every(x=>Number.isFinite(x)&&x>=0.35&&x<=1.25)))
      throw Error('Invalid native preview arena: '+map.id);
    config.alternatives.push(map);
  }
  // Keep the arena's active map catalog landscape-only. Legacy campaign
  // maps use separate authored coordinates and must never be auto-imported.
  for (const map of config.alternatives) {
    if (!(map.width > map.height)) throw Error('Portrait asset is not an active landscape arena: ' + map.id);
    await fs.access('dist/assets/maps/experiments/' + map.file);
    if (map.wide) await fs.access('dist/assets/maps/experiments/' + map.wide.file);
  }
  if (config.logicalSize.join('x') !== '960x540'
    || ['left', 'right', 'top', 'bottom'].some((key, index) => config.walkBounds[key] !== [30, 930, 275, 512][index])) {
    throw Error('Ironveil art coordinates must match the native landscape arena');
  }
  if (config.master) {
    const { width, height, combatPlate } = config.master;
    if (width !== 5400 || height !== 1080 || combatPlate.x !== 1740 || combatPlate.y !== 0
      || combatPlate.width !== config.logicalSize[0] * 2 || combatPlate.height !== config.logicalSize[1] * 2) {
      throw Error('Ironveil master must contain the centered 2× combat plate');
    }
  }
  let html = withArenaFighterPolish(withArenaBasicChain(withMagneticMoveCancel(withRelativeBattlefieldInput(await addNioQa(withPreviewShell(landscape, true))))));
  const patch = (before, after) => { html = replaceOne(html, before, after); };
  patch('href="widescreen.webmanifest"', 'href="ironveil.webmanifest"');
  // The inherited readiness gate correctly blocks missing sprite art, but its
  // failure path leaves the active screen invisible. On this arena only, return
  // to the launcher and let the player reload rather than fight invisible units.
  patch("}catch(error){menuTransitioning=false;gameStarted=false;S.log='Battle assets failed to load. Retry the encounter.';updateUI();return}",
    "}catch(error){menuTransitioning=false;gameStarted=false;S.log='Battle assets failed to load. Retry the encounter.';battleScreen.classList.remove('active','visible');menuScreen.classList.remove('leaving');btn.classList.remove('selected');updateUI();window.dispatchEvent(new Event('bb:arena-assets-failed'));return}");
  // Arena-only presentation sibling: preserve the existing body/feet registration
  // and leave the canonical portrait game, action range and world coordinates unchanged.
  const controllerPath = 'runtime/combat/combat-presentation-controller.js';
  const arenaController = 'runtime/combat/combat-presentation-controller-ironveil.js';
  const controller = await fs.readFile('dist/' + controllerPath, 'utf8');
  await fs.writeFile('dist/' + arenaController, withArenaBodyScale(controller));
  patch('src="' + controllerPath + '"', 'src="' + arenaController + '"');
  // Build an arena-only HUD renderer from the existing dock. Keep all battle
  // actions on their original code paths; the portrait build remains untouched.
  const dockPath = 'runtime/ui/battle/battle-dock.js';
  const arenaDock = 'runtime/ui/battle/battle-dock-ironveil.js';
  await fs.writeFile('dist/' + arenaDock, withArenaPremiumHud(await fs.readFile('dist/' + dockPath, 'utf8')));
  patch('src="' + dockPath, 'src="' + arenaDock);
  // Load the state siblings before combat so a selected/armed station does not
  // briefly lose its artwork on the first state change. These 14 PNGs are small;
  // low fetch priority keeps the large cinematic map decode ahead of decoration.
  const kitDirectory = 'assets/ui/combat/lacquer-rail-v1/';
  const kitArt=['lacquer','ripple-engraving','seat-normal','seat-gold','seat-cyan','portrait-mask','portrait-rim-normal','portrait-rim-gold','portrait-rim-cyan','jutsu-normal','jutsu-gold','jutsu-cyan','turn-tab','utility-shell'];
  for(const name of kitArt)await fs.access('dist/'+kitDirectory+name+'.png');
  const kitPreloads=kitArt.map(name=>'<link rel="preload" as="image" fetchpriority="low" href="'+kitDirectory+name+'.png">').join('\n');
  const chakraArt=JSON.parse(await fs.readFile('dist/assets/ui/combat/chakra-bubbles-v1/manifest.json','utf8'));
  const chakraKeys=['socket','flash','spendOutline','readySocket','regularLive','ultimateLive','ultimateHalo'];
  if(Object.keys(chakraArt).length!==chakraKeys.length||chakraKeys.some(key=>typeof chakraArt[key]!=='string')||new Set(Object.values(chakraArt)).size!==chakraKeys.length)throw Error('Incomplete official chakra art');
  const chakraPreloads=[];
  for(const file of Object.values(chakraArt)){
    if(!/^assets\/ui\/combat\/chakra-bubbles-v1\/(?:\d{2}_chakra_[a-z_]+|chakra_(?:regular|ultimate)_live_24f_128_sheet)\.webp$/.test(file))throw Error('Invalid chakra art path: '+file);
    await fs.access('dist/'+file);
    chakraPreloads.push('<link rel="preload" as="image" type="image/webp" fetchpriority="low" href="'+file+'">');
  }
  patch('</head>', `${kitPreloads}
${chakraPreloads.join('\n')}
<script>window.BB_CHAKRA_ART=Object.freeze(${JSON.stringify(chakraArt)});</script>
<script>if(!window.__BB_LEGACY_HUD&&new URLSearchParams(location.search).get('hud')!=='legacy'){document.documentElement.setAttribute('data-bb-floating-tactical','');document.title='Blazing Battle V0.10.14 · Arena';}</script>
<link rel="stylesheet" href="runtime/ui/widescreen/arena-premium-hud.css">
<link rel="stylesheet" href="runtime/ui/widescreen/floating-tactical-hud.css">
<script type="application/json" id="bbIronveilManifest">${JSON.stringify(config)}</script>
<script src="runtime/rendering/experiments/arena-environment-lighting.js"></script>
<script src="runtime/rendering/experiments/ironveil-layered.js"></script>
<script src="runtime/rendering/experiments/arena-actor-shadows.js"></script>
<script src="runtime/rendering/experiments/nio-energy-beam.js?v=rounded-contact-v2"></script>
<script defer src="runtime/ui/widescreen/ironveil-launcher.js"></script>
</head>`);
  patch("window.BB_LANDSCAPE_MAP||fallback", 'fallback');
  patch("state.log='IRONVEIL BRIDGE — Widescreen combat experiment';", "state.log=window.BlazingIronveil.selectedMap.title+' — Landscape battlefield';");
  patch('function render(){\n try{', `function render(){
 try{
 window.BlazingIronveil.fit(ctx,S,BATTLE_BOUNDS,RENDER_DPR);
 const bbNioShot=S.floaters?.find(f=>f.kind==='nioEnergyBeam'&&actionTokenAlive(f.actionToken));
 const bbMaouShot=S.floaters?.find(f=>f.kind==='bbMaouAwakening'&&actionTokenAlive(f.actionToken));
 const bbArena=window.BlazingIronveil,bbShotView={left:bbArena.left,width:bbArena.width,height:H},bbReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 bbArena.setCinematicCamera(ctx,bbNioShot?window.BlazingNioBeam.camera(bbNioShot,performance.now(),bbShotView,bbReduced):bbMaouShot?bbArenaMaouShot(bbMaouShot,performance.now(),bbShotView,bbReduced):null);`);
  patch(' let r=cvs.getBoundingClientRect();\n return {x:(ev.clientX-r.left)*W/r.width,y:(ev.clientY-r.top)*H/r.height};',
    ' return window.BlazingIronveil.inputPoint(cvs,ev,S);');
  patch('ctx.fillRect(0,0,W,H);ctx.restore()}',
    'ctx.fillRect(window.BlazingIronveil.left,0,window.BlazingIronveil.width,H);ctx.restore()}');
  patch('     ctx.fillRect(0,0,W,H);', '     ctx.fillRect(0,0,cvs.width,cvs.height);');
  patch(' return window.BlazingBattlefieldRenderer.drawVictoryOverlay(ctx,{victoryFX:S.victoryFX,victoryImage:VICTORY_IMAGE,W,H});',
    ` const {left,width}=window.BlazingIronveil;
 ctx.save();
 ctx.translate(left,0);
 window.BlazingBattlefieldRenderer.drawVictoryOverlay(ctx,{victoryFX:S.victoryFX,victoryImage:VICTORY_IMAGE,W:width,H});
 ctx.restore();`);
  patch('const entryCenterX=casterOnLeft ? W*.78 : W*.22;',
    'const entryCenterX=window.BlazingIronveil.left+window.BlazingIronveil.width*(casterOnLeft ? .78 : .22);');
  patch('clamp(entryCenterX+entryOffset+(i%2?14:-14),28,W-28)',
    'clamp(entryCenterX+entryOffset+(i%2?14:-14),BATTLE_BOUNDS.left,BATTLE_BOUNDS.right)');
  patch(' let from={x:e.x,y:e.y},start=performance.now(),dur=520;',
    ` let from={x:e.x,y:e.y},start=performance.now();
 const formerTravelLimit=Math.hypot(W-60,BATTLE_BOUNDS.bottom-BATTLE_BOUNDS.top);
 const dur=520*Math.max(1,d(from,desired)/formerTravelLimit);`);
  // Nio's new targeting indicators use the actual feet-space geometry.
  patch('drawShape(activePos,proxy,attackColor,jutsu?.22:.12,jutsu,-22);',
    "drawShape(activePos,proxy,attackColor,jutsu?.22:.12,jutsu,['Nio','Itachi'].includes(activeUnit.name)?0:-22);");
  patch('function drawField(){', 'function drawField(){\n if(window.BlazingIronveil.drawBackground(ctx))return true;');
  patch(' return window.BlazingBattlefieldRenderer.drawShape(ctx,{origin:p,shape:visualShape,rotation:u.rotation||0,color,glow,visualOffsetY,bounds:BATTLE_BOUNDS});', ` const options={origin:p,shape:visualShape,rotation:u.rotation||0,color,glow,visualOffsetY,bounds:BATTLE_BOUNDS};
 if(!visualShape)return;
 const aimOrigin={x:p.x,y:p.y+visualOffsetY};
 const aimProxy={shape:visualShape,rotation:options.rotation};
 const draw=window.BlazingBattlefieldRenderer.drawShape;
 window.BlazingIronveil.trackAim(options,point=>hits(aimOrigin,aimProxy,point),draw);
 return draw(ctx,options);`);
  patch('   if(targetLock)window.BlazingBattlefieldRenderer.drawTargetLock?.(ctx,{x:pos.x,y:pos.y,radius:e.r||19,...targetLock});', `   if(targetLock){
     window.BlazingIronveil.protectActor(pos,pos.y-100,Math.max(30,e.r||19));
     window.BlazingIronveil.trackTargetLock({x:pos.x,y:pos.y,radius:e.r||19,...targetLock},window.BlazingBattlefieldRenderer.drawTargetLock);
   }`);
  // Arena-only projected shadows. The base game's original contact shadow remains
  // unchanged in portrait / Road. Run the normal frame resolver in shadow-only
  // mode before bodies, with the same frame clock and approved feet transforms.
  const shadowStart = '  // VISIBLE WORLD-SPACE CONTACT SHADOW\n';
  const start = html.indexOf(shadowStart);
  const end = html.indexOf('\n  ctx.save();\n  ctx.translate(x,y-lift);', start);
  if (start < 0 || end < 0) throw Error('Ironveil world shadow anchor missing');
  patch(html.slice(start, end), '');
  const bodyStart=html.indexOf('function drawUnit(x,y,');
  const bodyEnd=html.indexOf('\nfunction playerLinkState(',bodyStart);
  if(bodyStart<0||bodyEnd<0)throw Error('Arena shadow body anchor missing');
  const originalBody=html.slice(bodyStart,bodyEnd);
  let body=originalBody;
  const bodyPatch=(from,to)=>{body=replaceOne(body,from,to)};
  bodyPatch('sizeScale=1){',`sizeScale=1,bbShadowPass=false){\n if(isEnemy)sizeScale*=window.BlazingIronveil.actorScale(y);\n if(name==='Nio'&&S.anim?.attackPose?.Nio?.kind==='nio_kamehameha')visual=null;`);
  // Canonical actors use the same approved foot-pivot correction for perspective.
  bodyPatch('approvedBodyPlacement(name,spriteRef,{height:h,width:w,y:spriteY})','approvedBodyPlacement(name,spriteRef,{height:h,width:w,y:spriteY,depthScale:isEnemy?1:window.BlazingIronveil.actorScale(y)})');
  bodyPatch('approvedBodyPlacement(name,ghostFrame,{height:ghostH,width:ghostW,y:12-ghostH})','approvedBodyPlacement(name,ghostFrame,{height:ghostH,width:ghostW,y:12-ghostH,depthScale:window.BlazingIronveil.actorScale(S.dragOrigin?.y??y)})');
  body=body.replaceAll('performance.now()', 'window.BlazingArenaShadows.frameTime');
  bodyPatch('if(!isEnemy&&S.drag&&S.dragOrigin&&S.dragUnitName===name){',
    'if(!bbShadowPass&&!isEnemy&&S.drag&&S.dragOrigin&&S.dragUnitName===name){');
  bodyPatch('window.BlazingBasicEnemySprites?.draw?.(ctx,name,',
    'window.BlazingBasicEnemySprites?.draw?.(bbShadowPass?window.BlazingArenaShadows.capture(ctx,{x,y,lift}):window.BlazingArenaLighting.capture(ctx,{x,y}),name,');
  bodyPatch("if(active && !visual && !(name==='Sadao Maou'&&attackState?.kind==='special')){",
    "if(!bbShadowPass&&active && !visual && !(name==='Sadao Maou'&&attackState?.kind==='special')){");
  bodyPatch('   ctx.globalAlpha=1;\n   ctx.drawImage(spriteRef,-w/2,spriteY,w,h);',
    '   ctx.globalAlpha=1;\n   if(bbShadowPass)window.BlazingArenaShadows.draw(ctx,{x,y,lift},spriteRef,-w/2,spriteY,w,h);\n   else window.BlazingArenaLighting.draw(ctx,{x,y},spriteRef,-w/2,spriteY,w,h);');
  bodyPatch(' } else if(window.BlazingCombatPresentation.allowFallbackToken()) {',
    ' } else if(bbShadowPass) {\n   window.BlazingArenaShadows.fallback(ctx,{x,y,lift});\n } else if(window.BlazingCombatPresentation.allowFallbackToken()) {');
  patch(originalBody,body);
  patch('return pair.y-lift-56*scale;', 'return pair.y-lift-56*scale*window.BlazingIronveil.actorScale(pair.y);');
  // The common enemy-sheet renderer has its own timer. Keep both passes in sync
  // using a generated arena sibling, without altering the shared original.
  const enemyPath='runtime/modes/basic-enemy-sprites.js';
  const arenaEnemyPath='runtime/modes/basic-enemy-sprites-ironveil.js';
  const enemyCode=await fs.readFile('dist/'+enemyPath,'utf8');
  await fs.writeFile('dist/'+arenaEnemyPath,enemyCode.replaceAll('performance.now()', '(window.BlazingArenaShadows.frameTime||performance.now())'));
  patch('src="'+enemyPath+'"','src="'+arenaEnemyPath+'"');
  patch(' // BODY PASS — depth sorted.', ` // Project all shadows onto the ground before drawing any actor.
 window.BlazingArenaShadows.begin(ctx,window.BlazingIronveil.selectedMap.id,performance.now(),window.BlazingIronveil.shadowGroundY);
 for(const item of scene){
   const {pos}=item;
   const enemy=item.kind==='enemy';
   ctx.save();
   if(enemy){
     const e=item.enemy;
     drawUnit(pos.x,pos.y,e.mark,'#d84b54',S.phase==='cpu'&&S.ready?.ref===e,null,
       (e.spriteKey||e.name),true,facingFlip(bodyFacingRotation(e,pos,true),(e.spriteKey||e.name)),(e.sizeScale||1),true);
   }else{
     const {unit:u,index:i,selected}=item;
     const vis=((S.drag||S.anim?.settle)&&selected)?S.dragVisual:null;
     drawUnit(pos.x,pos.y,u.mark,COLORS[i],S.phase==='player'&&selected,vis,
       u.name,false,facingFlip(bodyFacingRotation(u,pos,false),u.name),(u.renderScale||1),true);
   }
   ctx.restore();
   if(enemy&&(S.ready?.ref===item.enemy||window.BlazingIronveil.selectedMap.edges)){
     window.BlazingIronveil.protectActor(pos,pos.y-100*window.BlazingIronveil.actorScale(pos.y),Math.max(30,item.enemy.r||19),S.ready?.ref===item.enemy);
   }else if(!enemy&&(item.selected||window.BlazingIronveil.selectedMap.edges)){
     const top=playerSpriteTopY(item.pair,item.selected)+pos.y-item.pair.y;
     window.BlazingIronveil.protectActor(pos,top,Math.max(28,(pos.y-top)*.37),item.selected);
   }
 }
 bbArenaDrawCancelRing(ctx,S,performance.now());
 // BODY PASS — depth sorted.`);
  patch(' // HUD PASS — stays readable above the depth-sorted bodies.', ` const atmosphereDelta=window.BlazingIronveil.drawForeground(ctx,performance.now());
 window.BlazingIronveil.drawAtmosphere(ctx,atmosphereDelta);
 window.BlazingIronveil.drawIndicators(ctx);

 // HUD PASS — stays readable above the depth-sorted bodies.`);
  const launcher = `
<section id="bbIronveilLauncher" aria-labelledby="bbIronveilTitle">
  <div class="bb-ironveil-panel">
    <h1 id="bbIronveilTitle">Ironveil Bridge</h1>
    <p>Landscape battlefield test</p>
    <div id="bbArenaSelect" class="bb-arena-picker" role="group" aria-label="Select battlefield"></div>
    <p class="bb-ironveil-rotate">Rotate your device to landscape to start.</p>
    <button type="button" id="bbIronveilStart" disabled>Start test battle</button>
    <button type="button" data-ironveil-team hidden>Edit test team</button>
    <label class="bb-ironveil-steam"><input type="checkbox" checked> <span id="bbArenaEffectsLabel">Steam effects</span></label>
    <label class="bb-ironveil-steam" id="bbArenaLightControl" hidden><input id="bbArenaLightToggle" type="checkbox" checked> Adaptive lighting</label>
    <p id="bbIronveilStatus" role="status">Loading battlefield art…</p>
    <a data-ironveil-qa href="ironveil-qa.html">Enter QA mode</a>
  </div>
</section>
`;
  return withArenaEncounters(await addJohnnyQa(html.replace(/<\/body>\s*<\/html>\s*$/, launcher + '</body></html>')));
}



