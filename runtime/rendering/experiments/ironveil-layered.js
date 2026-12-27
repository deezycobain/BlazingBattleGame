(() => {
  'use strict';

  const artRoot = 'assets/maps/experiments/';
  const legacyPath = artRoot + 'ironveil-layered-v1/';
  const config = JSON.parse(document.getElementById('bbIronveilManifest').textContent);
  const [width, height] = config.logicalSize;
  const maps = Object.freeze([{ id: 'ironveil', title: 'Ironveil Bridge' }, ...(config.alternatives || [])].map(Object.freeze));
  // Capture the same storage accessors for reading and writing before any
  // character-specific QA save wrapper runs. QA and normal remain isolated.
  const readMap = localStorage.getItem.bind(localStorage);
  const writeMap = localStorage.setItem.bind(localStorage);
  let savedMap;
  try { savedMap = readMap('bbArenaMap'); } catch {}
  const selectedMap = maps.find(map => map.id === savedMap) || maps[0];
  const walkBounds = selectedMap.walkBounds || config.walkBounds;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const base = new Image();
  const cinematic = selectedMap.layers ? selectedMap : null;
  const edgeArt = cinematic?.edges ? new Image() : null;
  let edgeReady = false;
  // Presentation-only perspective: clamp to the walk plane; no collision or input changes.
  function actorScale(y) {
    const ironveil=preferFullWidth&&masterURL&&selectedMap.id==='ironveil';
    const depthBounds=(preferFullWidth||nativePanorama())&&flatMaster?.walkBounds||walkBounds;
    const top=ironveil?235:depthBounds.top,bottom=ironveil?516:depthBounds.bottom;
    const depth=Math.max(0,Math.min(1,(y-top)/(bottom-top)));
    return (floatingCamera ? .84+.32*depth : .88+.24*depth)*fighterPresentationScale();
  }
  const scenicLayers = cinematic ? ['atmosphere', 'foreground'].map(key => ({
    key, ...cinematic.layers[key], ready: false, x: 0, y: 0,
  })) : [];
  let masterURL = '';
  let flatURL = '';
  // QA can still inspect the complete original plate with ?fit=source.
  // Only the new floating arena uses the floor-anchored full-width camera.
  const floatingCamera=document.documentElement?.hasAttribute('data-bb-floating-tactical')??false;
  const fitPreference=floatingCamera?new URLSearchParams(location.search).get('fit'):null;
  const preferFullWidth=floatingCamera&&fitPreference!=='source';
  // Presentation-only profiles. Flat V5 plates cannot reveal nonexistent
  // horizontal pixels; keep real full width by default, with a QA comparison.
  const intimateMaps=new Set(['tokyo-beyond','crimson-colossus','nether-court','ashen-expanse']);
  const cameraProfile=Object.freeze({
    balancedBlend:intimateMaps.has(selectedMap.id)?.62:.78,
    fighterScale:intimateMaps.has(selectedMap.id)?.93:.95,
    panoramicZoom:1
  });
  function fighterPresentationScale(){
    if(!preferFullWidth)return 1;
    if(flatMaster||masterURL)return 1;
    return fitPreference==='balanced'?Math.min(1,cameraProfile.fighterScale+.03):cameraProfile.fighterScale;
  }
  let framingMode='contain';
  let visibleTop=0;
  // Only a decoded authored panoramic master can extend the playable span.
  let flatMaster = null;
  const flatWorldWidth = () => flatMaster ? flatMaster.width / flatMaster.height * height : width;
  const wideArt = () => Boolean(masterURL || flatURL);
  const nativePanorama = () => floatingCamera && Boolean(flatMaster && selectedMap.lighting && !cinematic);
  const view = { left: 0, right: width, width };
  let field, fieldWidth, fieldHeight;
  let previousScale = 0;
  let previousMaster = false;
  let previousVisibleTop = -1;
  let previousHudSafe = -1, previousFieldHeight = -1;
  let cinematicCamera = null;
  let pointerFrame;
  const pipes = (selectedMap.id === 'ironveil' ? config.foreground : []).map(prop => ({ ...prop, image: new Image(), mask: [], opacity: 1 }));
  let loadState = 'loading';
  let atmosphere = true;
  let previousFrame = null;
  let steamTime = 0;
  const actors = [];
  const aims = [];
  const locks = [];

  async function load(image, url, dimensions) {
    image.src = url;
    try {
      await image.decode();
      return dimensions
        ? image.naturalWidth === dimensions.width && image.naturalHeight === dimensions.height
        : image.naturalWidth > 0;
    } catch {
      return false;
    }
  }

  // Low-resolution alpha samples are computed once. Transparent parts of the pipe
  // rectangle do not trigger fading.
  function sampleMask(pipe) {
    const sample = document.createElement('canvas');
    const columns = Math.ceil(pipe.width / 8);
    const rows = Math.ceil(pipe.height / 8);
    sample.width = columns;
    sample.height = rows;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(pipe.image, 0, 0, columns, rows);
    const { data } = ctx.getImageData(0, 0, columns, rows);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        if (data[(row * columns + col) * 4 + 3] < 80) continue;
        pipe.mask.push({
          x: pipe.x + (col + .5) * pipe.width / columns,
          y: pipe.y + (row + .5) * pipe.height / rows,
          r: 4,
        });
      }
    }
  }

  // The imported artwork has an authored horizon between 52% and 59%.
  // Fit sky and floor separately so the entire combat plane remains playable
  // without cropping the statues/landmarks or changing actor coordinates.
  function drawFramedPlate(ctx, image, w, h, sourceGround=cinematic.visualGroundStartY) {
    const sourceSplit = Math.round(image.naturalHeight * sourceGround);
    const split = Math.round(h * cinematic.worldGroundY / height);
    ctx.drawImage(image, 0, 0, image.naturalWidth, sourceSplit, 0, 0, w, split);
    ctx.drawImage(image, 0, sourceSplit, image.naturalWidth, image.naturalHeight-sourceSplit, 0, split, w, h-split);
  }

  async function frameCinematicBase() {
    const plate = document.createElement('canvas');
    plate.width = base.naturalWidth;
    plate.height = base.naturalHeight;
    drawFramedPlate(plate.getContext('2d'), base, plate.width, plate.height, flatMaster?.visualGroundStartY ?? cinematic.visualGroundStartY);
    const blob = await new Promise(resolve => plate.toBlob(resolve, 'image/webp', .94));
    plate.width = plate.height = 1;
    return blob ? URL.createObjectURL(blob) : base.src;
  }

  // Full-span independent atmosphere, not an enlarged/repeated image plate.
  // Two inexpensive cached feather textures + seeded particles; every effect
  // crosses the old 960-unit boundary freely. No background/actor transform.
  const weatherProfiles = {
    'crimson-beast-domain': { haze:'#cf513b', dust:'#ffb05a', kind:'ember', speed:1.05, opacity:.8, y:36 },
    'valley-of-the-titans': { haze:'#a6cddd', dust:'#d7f0f9', kind:'mist', speed:.78, opacity:1.1, y:12 },
    'devastation': { haze:'#c0b5a4', dust:'#e2d6b8', kind:'ash', speed:.88, opacity:.85, y:24 },
    'iron-court': { haze:'#a78466', dust:'#ffc17a', kind:'torch', speed:.55, opacity:.65, y:4 },
    'eclipse-of-the-dunes': { haze:'#e3bb96', dust:'#ffdb9d', kind:'sand', speed:1.24, opacity:1.05, y:20 },
  };
  const weather = weatherProfiles[selectedMap.id];
  let hazeTexture;
  function getHazeTexture() {
    if (hazeTexture) return hazeTexture;
    const plate = document.createElement('canvas');
    plate.width = plate.height = 96;
    const brush = plate.getContext('2d');
    const grad = brush.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,weather.haze);
    grad.addColorStop(.32,weather.haze);
    grad.addColorStop(1,'transparent');
    brush.fillStyle = grad;
    brush.fillRect(0,0,96,96);
    return hazeTexture=plate;
  }
  const fract = value => value-Math.floor(value);
  const seed = (i,salt) => fract(Math.sin((i+1)*127.1+salt*311.7)*43758.5453);
  function drawScenicLayer(ctx, key) {
    const layer = scenicLayers.find(layer => layer.key === key);
    if (!layer?.ready || !atmosphere || !weather) return;
    const time = motion.matches ? 0 : steamTime / 1000;
    const front = key === 'foreground';
    const span = flatWorldWidth(), left = (width-span)/2;
    const speed = (front ? 74 : 25)*weather.speed;
    const kind=weather.kind;
    // Only actual camera translation creates parallax. The atmospheric drift
    // remains independent of the selected unit's position.
    const offset = motion.matches ? 0 : cameraDisplacementX()*(front?-.32:.20);
    layer.x = motion.matches ? 0 : time*speed+offset;
    layer.y = motion.matches ? 0 : Math.sin(time*.68)*(front?8:3);
    const horizon = cinematic.worldGroundY;
    const puffCount = kind==='torch' ? (front?0:6) : Math.ceil(span/(front?210:150));
    const pad = front?360:440, travel = span+2*pad;
    ctx.save();
    // Feathered, individually sized dust/mist bands behind/in front of actors.
    // Start/end beyond every playable edge so wrap is never visible.
    const brush = getHazeTexture();
    for (let i=0;i<puffCount;i++) {
      const phase = fract(i/puffCount+(time*speed+offset)/travel);
      const x = left-pad+phase*travel;
      const y = horizon+weather.y+(front?64:-22)+(seed(i,1)-.5)*(front?120:64)+Math.sin(time*.64+i*1.4)*(front?12:6);
      const rx = (front?130:180)+seed(i,4)*(front?140:100);
      const ry = (front?13:19)+seed(i,8)*(front?25:20);
      ctx.globalAlpha = (front?.15:.25)*weather.opacity*(.68+seed(i,9)*.32)*(motion.matches?.58:1);
      ctx.drawImage(brush,x-rx,y-ry,rx*2,ry*2);
    }
    if (!motion.matches) {
      const count = kind==='mist' ? 0 : kind==='torch' ? (front?0:12) : Math.ceil(span/(front?35:65));
      ctx.fillStyle = weather.dust;
      for (let i=0;i<count;i++) {
        const v = speed*(.75+seed(i,3)*.65);
        const phase = fract(i/count+(time*v+offset)/(span+200));
        let x = left-100+phase*(span+200);
        let y = horizon+(front?105:9)+(seed(i,6)-.5)*(front?190:120)
          +Math.sin(time*(front?1.1:.6)+i*2.1)*(front?8:4);
        if(kind==='ember'||kind==='ash'||kind==='torch'){
          const life=fract(seed(i,6)+time*(kind==='ash'?.16:.27));
          const rise=front?190:115;
          y=horizon+(front?140:20)+(kind==='ash'?life:1-life)*rise-rise/2;
          x=kind==='torch' ? left+span*(i%2?.83:.17)+(seed(i,3)-.5)*85 : left+span*seed(i,5)+(life-.5)*(kind==='ash'?95:55);
        }
        const sand = weather.kind === 'sand', mist = weather.kind === 'mist';
        const rx=(front?2.4:1.15)+seed(i,5)*(sand?5.5:mist?2.5:1.8);
        ctx.globalAlpha=(front?.29:.19)*weather.opacity*(.45+seed(i,8)*.55)*(kind==='ember'||kind==='ash'||kind==='torch'?Math.sin(fract(seed(i,6)+time*(kind==='ash'?.16:.27))*Math.PI):1);
        ctx.beginPath();
        ctx.ellipse(x,y,rx,sand?rx*.24:kind==='ash'?rx*.8:rx*.55,sand?-.08:kind==='ash'?.75:0,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function cameraDisplacementX() {
    return cinematicCamera ? cinematicCamera.x-(view.left+view.width/2) : 0;
  }

  function drawEdgeProps(ctx) {
    if (!edgeReady) return;
    const edge=cinematic.edges;
    const span=view.width, left=view.left, right=view.right;
    // Props remain fixed against the authored battlefield during ordinary play.
    // A real camera translation pushes nearby scenery faster than the background.
    // In a close-up, fade the edge objects out rather than obscure a cast.
    const shift=motion.matches?0:-cameraDisplacementX()*.40;
    const cameraFade=cinematicCamera?Math.max(0,1-(cinematicCamera.zoom-1)*2.5):1;
    if(cameraFade<=0)return;
    const w=Math.min(370,span*.24);
    for(let i=0;i<2;i++){
      const [sx,sy,sw,sh]=edge.rects[i];
      const h=w*sh/sw;
      const x=(i===0?left-6:right-w+6)+shift;
      const y=height-h; // show the complete prop silhouette above the dock
      const nearby=actors.some(a=>a.x+a.radius>x && a.x-a.radius<x+w && a.bottom>y && a.top<height);
      ctx.save();
      ctx.globalAlpha=(nearby?.25:.90)*cameraFade;
      ctx.drawImage(edgeArt,sx,sy,sw,sh,x,y,w,h);
      ctx.restore();
    }
  }

  async function loadArtwork() {
    if (selectedMap.id !== 'ironveil') {
      const panoramic = selectedMap.wide;
      const supplied = panoramic && await load(base, artRoot + panoramic.file, panoramic);
      if (supplied) flatMaster = panoramic;
      if (supplied || await load(base, artRoot + selectedMap.file, selectedMap)) {
        flatURL = cinematic ? await frameCinematicBase() : base.src;
        if(selectedMap.lighting){
          const artWidth=flatWorldWidth();
          window.BlazingArenaLighting?.prepare(base,selectedMap.lighting,artWidth,height,(width-artWidth)/2);
        }
        if(edgeArt) edgeReady=await load(edgeArt,artRoot+cinematic.edges.file,cinematic.edges);
        if (cinematic) {
          for (const layer of scenicLayers) layer.ready = Boolean(weather);
          loadState = scenicLayers.every(layer => layer.ready) ? 'cinematic' : 'partial';
        } else loadState = 'flat';
      } else {
        loadState = 'fallback';
      }
      return loadState;
    }
    const master = config.master;
    const masterPath = master && artRoot + master.directory + '/';
    const hasMaster = master && await load(base, masterPath + master.file, master);
    if (hasMaster) masterURL = base.src;
    else if (!await load(base, legacyPath + config.base.file, config.base)) {
      loadState = 'fallback';
      return loadState;
    }

    const hasPipes = await Promise.all(pipes.map(async pipe => {
      const dimensions = { width: pipe.width * 2, height: pipe.height * 2 };
      const supplied = hasMaster && await load(pipe.image, masterPath + pipe.file, dimensions);
      if (!supplied && !await load(pipe.image, legacyPath + pipe.file)) return false;
      sampleMask(pipe);
      return pipe.mask.length > 0;
    }));
    loadState = hasPipes.every(Boolean) ? 'layered' : 'partial';
    return loadState;
  }

  const ready = loadArtwork();

  function measure(element, rect) {
    field = element;
    ({ width: fieldWidth, height: fieldHeight } = rect);
  }

  // One camera geometry for rendering, starting formations and reinforcements.
  // Cover uses the smallest uniform scale that fills the real viewport.
  // Preserve the original whole panoramic composition only on explicit
  // contain comparison. No extra zoom, repeated wings or artificial stretch.
  function cameraSpan(w,h) {
    const maxWidth=masterURL?config.master.width/2:flatWorldWidth();
    if(floatingCamera&&fitPreference==='source'&&flatMaster) return maxWidth;
    const scale=Math.min(w/width,h/height);
    const target=Math.max(width,w/scale);
    return Math.min(maxWidth, floatingCamera?target:Math.floor(target));
  }
  // Rectangular combat bounds are shared by movement, targeting and spawn.
  // Reserve the lower portrait strip conservatively, without changing camera scale.
  function floorForSpan(span, scale=previousScale, h=fieldHeight, floorAnchored=previousVisibleTop>0) {
    const left=(width-span)/2,right=left+span;
    const calibrated=(preferFullWidth||nativePanorama())&&flatMaster?.walkBounds;
    const extendWalk=wideArt()&&!(flatMaster&&!cinematic&&selectedMap.lighting);
    const ironveil=preferFullWidth&&Boolean(masterURL)&&selectedMap.id==='ironveil';
    const floor = {
      left:calibrated?Math.max(calibrated.left,left+34):walkBounds.left+(extendWalk?left:0),
      right:calibrated?Math.min(calibrated.right,right-34):walkBounds.right+(extendWalk?right-width:0),
      top:calibrated?.top??(ironveil?235:walkBounds.top),
      bottom:calibrated?.bottom??(ironveil?516:walkBounds.bottom)
    };
    if(floatingCamera && scale>0 && h>0){
      // 54px maximum portrait card + ring/bottom gap + breathing room.
      // Only feet are bounded; sprites extend upward from their world pivot.
      const reserve=69+Math.max(6,window.BlazingViewport?.safeBottom||0);
      const hudTop=floorAnchored?height-reserve/scale:height/2+(h/2-reserve)/scale;
      // Keep formation placement viable on extreme short viewports.
      floor.bottom=Math.min(floor.bottom,Math.max(floor.top+52,hudTop));
    }
    return floor;
  }
  function encounterBounds() {
    // A hidden battle field initially measures zero. The viewport is already
    // known at launch and is the same space the full-bleed battle uses.
    if(!floatingCamera)return {...walkBounds};
    if(previousScale>0) return floorForSpan(view.width);
    const viewport=window.BlazingViewport?.current;
    const w=fieldWidth||viewport?.width||window.innerWidth||width;
    const h=fieldHeight||viewport?.height||window.innerHeight||height;
    const span=cameraSpan(w,h),fitScale=Math.min(w/span,h/height);
    const cover=preferFullWidth&&Boolean(flatURL||masterURL)&&w/span>fitScale+.001;
    const balanced=cover&&fitPreference==='balanced'&&!flatMaster;
    const scale=balanced?fitScale+(w/span-fitScale)*cameraProfile.balancedBlend:preferFullWidth?Math.max(w/span,h/height):fitScale;
    return floorForSpan(span,scale,h,cover);
  }

  function fit(ctx, state, bounds, dpr) {
    if (!fieldWidth || !fieldHeight) return;
    const maxWidth = masterURL ? config.master.width / 2 : flatWorldWidth();
    let span = cameraSpan(fieldWidth,fieldHeight);

    // Keep the wider framing while a preview, animation or fighter still uses it.
    // A narrower viewport changes the camera scale, never the actors' coordinates.
    if ((masterURL || flatMaster) && span < view.width) {
      const inset = config.walkBounds.left;
      const limit = span / 2 - inset;
      const outside = actor => Math.abs(actor.x - width / 2) > limit;
      if (state.drag || state.anim || state.victoryFX || state.phase === 'cpu' || state.phase === 'resolve'
        || state.pairs.some(pair => pair.units.some(unit => unit.hp > 0) && outside(pair))
        || state.enemies.some(enemy => enemy.hp > 0 && outside(enemy))) span = view.width;
    }

    const authored = wideArt();
    // A flat plate has no authored scenery beyond its edges. Fill available
    // width at a uniform scale and clip only the top of that same plate.
    // Existing true panoramas reveal real horizontal art before cropping.
    // Keep all V5 floor coordinates, sprite transforms and lighting intact.
    // Legacy and contain modes preserve the original non-cropped framing.
    const fitScale=Math.min(fieldWidth/span,fieldHeight/height);
    const cover=preferFullWidth&&Boolean(flatURL||masterURL)&&fieldWidth/span>fitScale+.001;
    const coverScale=fieldWidth/span;
    const balanced=cover&&fitPreference==='balanced'&&!flatMaster;
    const scale=balanced?fitScale+(coverScale-fitScale)*cameraProfile.balancedBlend:preferFullWidth?Math.max(fieldWidth/span,fieldHeight/height):fitScale;
    framingMode=cover?(balanced?'balanced':'width-cover'):(preferFullWidth&&flatMaster&&selectedMap.lighting?'native-panorama':'contain');
    const cropTop=cover?Math.max(0,height-fieldHeight/scale):0;
    // Recalculate bounds only when geometry or the safe inset changes.
    const hudSafe=window.BlazingViewport?.safeBottom||0;
    if (span === view.width && scale === previousScale && authored === previousMaster && cropTop===previousVisibleTop
      && hudSafe===previousHudSafe && fieldHeight===previousFieldHeight) return;
    previousHudSafe=hudSafe;
    previousFieldHeight=fieldHeight;
    Object.assign(bounds,floorForSpan(span,scale,fieldHeight,cover));
    previousScale = scale;
    previousMaster = authored;
    previousVisibleTop=cropTop;
    visibleTop=cropTop;
    field.toggleAttribute?.('data-bb-width-cover',cover);
    view.width = span;
    view.left = (width - span) / 2;
    view.right = view.left + span;

    field.style.setProperty('--bb-ironveil-width', width * scale + 'px');
    const projectedWidth=flatWorldWidth();
    field.style.setProperty('--bb-flat-art-width', projectedWidth * scale + 'px');
    field.style.setProperty('--bb-ironveil-height', height * scale + 'px');
    field.style.setProperty('--bb-ironveil-wing', (span - width) * scale / 2 + 'px');
    field.style.setProperty('--bb-ironveil-canvas-width', (wideArt() ? span : width) * scale + 'px');

    // Keep the backing surface within Safari's canvas dimension limit.
    const drawingWidth = wideArt() ? span : width;
    const density = Math.min(dpr, 4096 / drawingWidth);
    const canvas = ctx.canvas;
    const pixelsWide = Math.round(drawingWidth * density);
    const pixelsHigh = Math.round(height * density);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const scaleX = pixelsWide / drawingWidth;
    ctx.setTransform(scaleX, 0, 0, pixelsHigh / height, wideArt() ? -view.left * scaleX : 0, 0);
    pipes.forEach((pipe, index) => {
      const x = index === 0 ? (authored ? view.left : 0) : (authored ? view.right : width) - pipe.width;
      const shift = x - pipe.x;
      pipe.x = x;
      for (const point of pipe.mask) point.x += shift;
    });
  }

  // Render-only camera. Fit remains the single authority for layout, world span,
  // walk bounds and input. The shot changes neither the backing surface nor CSS
  // sizing, so the dock, pause control and pointer coordinate mapping stay fixed.
  function setCinematicCamera(ctx, shot) {
    const previous = cinematicCamera;
    cinematicCamera = shot && ['layered','partial','flat','cinematic'].includes(loadState) ? shot : null;
    if (!cinematicCamera && !previous) return;
    const drawingWidth = wideArt() ? view.width : width;
    const left = wideArt() ? view.left : 0;
    const sx = ctx.canvas.width / drawingWidth, sy = ctx.canvas.height / height;
    if (!sx || !sy) return;
    const camera = cinematicCamera;
    if (camera) {
      ctx.setTransform(sx*camera.zoom, 0, 0, sy*camera.zoom,
        ctx.canvas.width/2-camera.x*sx*camera.zoom,
        (height+visibleTop)*sy/2-camera.y*sy*camera.zoom);
    } else {
      ctx.setTransform(sx,0,0,sy,-left*sx,0);
    }
  }

  // During the close-up the static CSS background must follow the same
  // world camera as the actors. Draw the same decoded source plate, using the
  // existing horizon framing. No repeats and no new image or surface.
  function drawCinematicPlate(ctx) {
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
    if (masterURL) {
      const master=config.master, plate=master.combatPlate;
      const ratio=height/master.height;
      ctx.drawImage(base,-plate.x*ratio,-plate.y*ratio,master.width*ratio,master.height*ratio);
    } else {
      const authoredWidth=flatWorldWidth();
      ctx.save();ctx.translate((width-authoredWidth)/2,0);
      if(cinematic)drawFramedPlate(ctx,base,authoredWidth,height,flatMaster?.visualGroundStartY ?? cinematic.visualGroundStartY);
      else ctx.drawImage(base,0,0,authoredWidth,height);
      ctx.restore();
    }
  }

  function inputPoint(canvas, event, state) {
    const rect = canvas.getBoundingClientRect();
    const left = wideArt() ? view.left : 0;
    const span = wideArt() ? view.width : width;
    const point = {
      x: left + (event.clientX - rect.left) * span / rect.width,
      y: (event.clientY - rect.top) * height / rect.height,
    };
    const frame = [rect.left, rect.top, rect.width, rect.height, left, span];
    if (state.drag && pointerFrame?.some((value, index) => Math.abs(value - frame[index]) > .01)) {
      const actor = state.dragUnitRef || state.ready.ref;
      state.dragGrabOffset = { x: actor.x - point.x, y: actor.y - point.y };
      state.dragVisual.lastX = point.x;
      state.dragVisual.lastY = point.y;
    }
    pointerFrame = frame;
    return point;
  }

  function drawBackground(ctx) {
    actors.length = 0;
    aims.length = 0;
    locks.length = 0;
    if (!['layered', 'partial', 'flat', 'cinematic'].includes(loadState)) return false;
    // Static scenery is painted behind the canvas; the active world spans the visible floor.
    if (cinematicCamera) drawCinematicPlate(ctx);
    else if (wideArt()) ctx.clearRect(view.left, 0, view.width, height);
    else ctx.drawImage(base, 0, 0, width, height);
    if (cinematic) drawScenicLayer(ctx, 'atmosphere');
    if (cinematicCamera?.darken > 0) {
      ctx.save();ctx.globalAlpha=cinematicCamera.darken;ctx.fillStyle='#071426';
      ctx.fillRect(view.left,0,view.width,height);ctx.restore();
    }
    return true;
  }

  function protectActor(pos, top, radius, active = false) {
    actors.push({ x: pos.x, bottom: pos.y + 24, top, radius, active });
  }

  function trackAim(options, overlaps, draw) {
    aims.push({ options, overlaps, draw });
  }

  function trackTargetLock(options, draw) {
    locks.push({ options, draw });
  }

  function drawForeground(ctx, now) {
    const dt = previousFrame === null ? 0 : Math.min(48, Math.max(0, now - previousFrame));
    previousFrame = now;
    if (cinematic) {
      drawScenicLayer(ctx, 'foreground');
      drawEdgeProps(ctx);
      return dt;
    }
    if (loadState !== 'layered' && loadState !== 'partial') return dt;

    for (const pipe of pipes) {
      if (!pipe.mask.length) continue;
      const aimOverlap = aims.filter(aim => pipe.mask.some(aim.overlaps));
      const covered = actors.filter(actor => pipe.mask.some(point =>
        Math.abs(point.x - actor.x) <= actor.radius + point.r
        && point.y >= actor.top - point.r && point.y <= actor.bottom + point.r));
      const alpha = covered.length || aimOverlap.length ? .25 : 1;
      const step = motion.matches ? 1 : 1 - Math.exp(-dt / (alpha < pipe.opacity ? 38 : 65));
      pipe.opacity += (alpha - pipe.opacity) * step;

      ctx.save();
      ctx.globalAlpha = pipe.opacity;
      ctx.drawImage(pipe.image, pipe.x, pipe.y, pipe.width, pipe.height);
      ctx.restore();
      pipe.aimOverlap = aimOverlap;
      pipe.covered = covered;
    }
    return dt;
  }

  function atmosphereActive() {
    return atmosphere && !motion.matches && !document.hidden
      && document.getElementById('battleScreen')?.classList.contains('active')
      && !window.BlazingBattlePause?.isPaused?.()
      && (loadState === 'layered' || loadState === 'partial' || loadState === 'cinematic');
  }

  function drawAtmosphere(ctx, dt) {
    if (!atmosphereActive()) return;
    steamTime += dt;
    if (cinematic) return;
    ctx.save();
    ctx.fillStyle = '#d4e1d5';
    for (const pipe of pipes) {
      if (!pipe.mask.length) continue;
      const right = pipe.x > width / 2;
      for (let i = 0; i < 5; i++) {
        const age = (steamTime / 2800 + i / 5) % 1;
        const x = pipe.x + (right ? pipe.width - 24 : 24) + (right ? -1 : 1) * (age * 34 + Math.sin(i * 2) * age * 6);
        const y = pipe.y + 17 - age * 75;
        ctx.globalAlpha = Math.sin(age * Math.PI) * .075 * pipe.opacity;
        ctx.beginPath();
        ctx.ellipse(x, y, 7 + age * 13, 3 + age * 7, -.38, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawIndicators(ctx) {
    for (const pipe of pipes) {
      if (!pipe.aimOverlap?.length && !pipe.covered?.length) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(pipe.x, pipe.y, pipe.width, pipe.height);
      ctx.clip();
      // Only the portion behind a foreground object needs another aiming pass.
      for (const aim of pipe.aimOverlap) aim.draw(ctx, aim.options);
      for (const actor of pipe.covered) {
        if (!actor.active) continue;
        ctx.strokeStyle = '#fff1bd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(actor.x - 5, actor.top - 6);
        ctx.lineTo(actor.x, actor.top - 2);
        ctx.lineTo(actor.x + 5, actor.top - 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const lock of locks) lock.draw(ctx, lock.options);
  }

  document.addEventListener('visibilitychange', () => { previousFrame = null; });
  window.BlazingIronveil = Object.freeze({
    ready, actorScale, measure, fit, setCinematicCamera, inputPoint, drawBackground, protectActor, trackAim, trackTargetLock, drawForeground, drawAtmosphere, drawIndicators,
    get masterURL() { return masterURL; },
    get flatURL() { return flatURL; },
    maps, selectedMap,
    get walkBounds(){return {...walkBounds};},
    get encounterBounds(){return encounterBounds();},
    chooseMap(id) {
      if (!maps.some(map => map.id === id) || id === selectedMap.id) return;
      try {
        writeMap('bbArenaMap', id);
        location.reload();
      } catch {
        document.getElementById('bbIronveilStatus').textContent = 'Map choice could not be saved. Check browser storage permissions.';
      }
    },
    get left() { return wideArt() ? view.left : 0; },
    get width() { return wideArt() ? view.width : width; },
    setAtmosphere(enabled) { atmosphere = Boolean(enabled); },
    snapshot() {
      return {
        loadState, map: selectedMap.id, walkBounds:{...walkBounds}, framing:{mode:framingMode,visibleTop,visibleBottom:height,profile:cameraProfile,fighterScale:fighterPresentationScale(),depthScale:[actorScale(floorForSpan(view.width).top),actorScale(floorForSpan(view.width).bottom)],source:{width:base.naturalWidth,height:base.naturalHeight},visibleWidthRatio:previousScale?Math.min(1,fieldWidth/(previousScale*flatWorldWidth())):1,artHorizontalScale:1}, lighting:window.BlazingArenaLighting?.snapshot(), view: { ...view }, camera:cinematicCamera?{...cinematicCamera}:null, steamTime, atmosphere: Boolean(atmosphereActive()),
        flatMaster: flatMaster?{...flatMaster,worldWidth:flatWorldWidth()}:null,
        edgeReady, edgeCameraOffset:motion.matches?0:-cameraDisplacementX()*.40, profile:weather?.kind??null,
        scenicLayers: scenicLayers.map(({key, ready, x, y, opacity}) => ({key, ready, x, y, opacity})),
        props: pipes.map(pipe => ({ file: pipe.file, src: pipe.image.src, x: pipe.x, y: pipe.y, width: pipe.width, height: pipe.height, ready: pipe.mask.length > 0, opacity: pipe.opacity })),
      };
    },
  });
})();

