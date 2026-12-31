(() => {
  'use strict';

  // Artwork lighting, not team identity, determines the cast direction.
  // x/y are projected ground units per vertical world unit. Positive y
  // extends toward the camera; all maps have a clear, flat combat floor.
  const profiles = Object.freeze({
    ironveil:               { x: .58, y: .25, alpha: .46, color: '#17131a' },
    moonveil:               { x: -.38, y: .24, alpha: .38, color: '#111522' },
    ashline:                { x: -.52, y: .23, alpha: .46, color: '#1b1417' },
    'crimson-beast-domain': { x: .52, y: .24, alpha: .50, color: '#3b101c' },
    'valley-of-the-titans': { x: .40, y: .20, alpha: .37, color: '#0c2435' },
    devastation:            { x: .58, y: .26, alpha: .48, color: '#151921' },
    'iron-court':           { x: -.60, y: .28, alpha: .52, color: '#10191b' },
    'absolute-zero':        { x: .24, y: .19, alpha: .30, color: '#15243b', softness: .65, length: .82 },
    'astral-sanctuary':     { x: .54, y: .28, alpha: .43, color: '#231739', softness: .42, length: 1.08 },
    'nether-court':         { x: -.34, y: .21, alpha: .38, color: '#30171f', softness: .65, length: .94 },
    'eclipse-of-the-dunes': { x: .76, y: .32, alpha: .56, color: '#241a20' },
  });

  const masks = new Map(), contactTiles = new Map(), feet = new WeakMap();
  let frameActor=null, frameId=0;
  const limit = 128;
  const maxMask = 112;
  let base, inverse, profile = profiles.ironveil, floor = 263, frameTime = 0;
  let projected = 0, contacts = 0, hits = 0, misses = 0;

  function begin(ctx, id, now, groundY = 263) {
    base = ctx.getTransform();
    inverse = base.inverse();
    const local=profiles[id]||profiles.ironveil;
    profile={...local,...window.BlazingArenaLighting?.cast};
    frameActor=null;
    frameId++;
    floor = groundY;
    frameTime = now;
    projected = contacts = 0;
  }

  function maskFor(image, sx, sy, sw, sh) {
    let crops = masks.get(image);
    const key = [sx, sy, sw, sh, profile.color,profile.softness].join(':');
    if (crops?.has(key)) {
      const entry = crops.get(key);
      // Promote the source image; recently animated frames stay hot.
      masks.delete(image);
      masks.set(image, crops);
      hits++;
      return entry;
    }
    misses++;
    const scale = Math.min(1, maxMask * (1-.45*(profile.softness??.35)) / Math.max(sw, sh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const { data } = c.getImageData(0, 0, canvas.width, canvas.height);
    // Derive an actual feet baseline from alpha, not the padded sprite canvas.
    let bottom = -1, left = canvas.width, right = -1, top = canvas.height;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] < 36) continue;
        bottom = Math.max(bottom, y);
        top = Math.min(top, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
    if (bottom < 0) return null;
    let footLeft = canvas.width, footRight = -1;
    const band = Math.max(2, Math.round((bottom - top) * .09));
    for (let y = Math.max(top, bottom - band); y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] < 36) continue;
        footLeft = Math.min(footLeft, x);
        footRight = Math.max(footRight, x);
      }
    }
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = profile.color;
    c.fillRect(0, 0, canvas.width, canvas.height);
    const entry = {
      canvas,
      footX: (footLeft + footRight + 1) / (2 * canvas.width),
      footY: (bottom + .5) / canvas.height,
      footWidth: (footRight - footLeft + 1) / canvas.width,
    };
    if (!crops) crops = new Map();
    crops.set(key, entry);
    masks.delete(image);
    masks.set(image, crops);
    // Bound memory: at most 128 small sprite/crop masks across all actors.
    let count = 0;
    for (const entries of masks.values()) count += entries.size;
    while (count > limit) {
      const [oldImage, oldEntries] = masks.entries().next().value;
      oldEntries.delete(oldEntries.keys().next().value);
      count--;
      if (!oldEntries.size) masks.delete(oldImage);
    }
    return entry;
  }

  function clipGround(ctx) {
    // The renderer's world-width can expand for ultrawide screens.
    ctx.beginPath();
    ctx.rect(-10000, floor, 20000, 10000);
    ctx.clip();
  }

  function contactTile(color){
    if(contactTiles.has(color))return contactTiles.get(color);
    const tile=document.createElement('canvas');
    tile.width=tile.height=48;
    const context=tile.getContext('2d');
    const gradient=context.createRadialGradient(24,24,0,24,24,24);
    gradient.addColorStop(0,color);
    gradient.addColorStop(.50,color);
    gradient.addColorStop(1,color+'00');
    context.fillStyle=gradient;
    context.fillRect(0,0,48,48);
    contactTiles.set(color,tile);
    return tile;
  }

  function contact(ctx, x, y, width, lift) {
    if(frameActor)feet.set(frameActor,{x,y,frameId});
    const elevated = Math.max(0, Math.min(1, lift / 25));
    const rx = Math.max(8, Math.min(38, width * .75 + 4)) * (1 + elevated * .28);
    const ry = Math.max(3, rx * .24) * (1 + elevated * .18);
    ctx.save();
    ctx.translate(x, y + .8);
    ctx.scale(rx, ry);
    ctx.globalAlpha = .57 * (1 - elevated * .72);
    ctx.drawImage(contactTile(profile.color),-1,-1,2,2);
    ctx.restore();
    contacts++;
  }

  function fallback(ctx, actor) {
    if (!base) return;
    ctx.save();
    try {
      ctx.setTransform(base);
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowBlur = 0;
      ctx.filter = 'none';
      clipGround(ctx);
      const ground = window.BlazingArenaAnchors?.ground(actor) ?? { x: actor.x, y: actor.y + 13 };
      contact(ctx, ground.x, ground.y, 15, actor.lift || 0);
    } finally { ctx.restore(); }
  }

  function draw(ctx, actor, image, ...args) {
    if (!base || !image || !image.naturalWidth || !image.naturalHeight) return;
    let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;
    let dx, dy, dw, dh;
    if (args.length === 4) [dx, dy, dw, dh] = args;
    else if (args.length === 8) [sx, sy, sw, sh, dx, dy, dw, dh] = args;
    else return;
    if (![sx, sy, sw, sh, dx, dy, dw, dh].every(Number.isFinite) || sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) return;

    let mask;
    try { mask = maskFor(image, sx, sy, sw, sh); }
    catch { fallback(ctx, actor); return; }
    if (!mask) return;

    // Resolve the same transform (body scale, facing, recoil, rotation and lift)
    // that the live sprite uses. Work in world coordinates, not device pixels.
    const m = inverse.multiply(ctx.getTransform());
    const localX = dx + mask.footX * dw;
    const localY = dy + mask.footY * dh;
    const footX = m.a * localX + m.c * localY + m.e;
    const visibleFootY = m.b * localX + m.d * localY + m.f;
    const lift = Math.max(0, actor.lift || 0);
    const ground = window.BlazingArenaAnchors?.ground(actor);
    const groundX = ground?.x ?? footX;
    const groundY = ground?.y ?? visibleFootY + lift;
    const footWidth = Math.hypot(m.a, m.b) * dw * mask.footWidth;
    const px = profile.x*(profile.length??1), py = profile.y*(profile.length??1);
    // Flatten the upright alpha silhouette onto the plane along the light ray.
    // Grounded feet stay attached; elevated bodies project further away.
    const a = m.a - px * m.b;
    const b = -py * m.b;
    const c = m.c - px * m.d;
    const d = -py * m.d;
    const e = m.e + groundX - footX + px * (visibleFootY + lift - m.f);
    const f = groundY + py * (visibleFootY + lift - m.f);

    ctx.save();
    try {
      ctx.setTransform(base);
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      clipGround(ctx);
      ctx.save();
      const shade=window.BlazingArenaLighting?.shadeAt(groundX,groundY)||0;
      // Keep contact anchoring; if direct sunlight is already blocked, reduce
      // the projected silhouette rather than drawing a shadow on a shadow.
      ctx.globalAlpha = profile.alpha * (1 - .72*shade) * (1 - .20 * Math.min(1, lift / 25));
      ctx.transform(a, b, c, d, e, f);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(mask.canvas, dx, dy, dw, dh);
      ctx.restore();
      projected++;
      contact(ctx, groundX, groundY, ground ? 24 * (window.BlazingIronveil?.actorScale(actor.y) ?? 1) : footWidth, lift);
    } finally { ctx.restore(); }
  }

  // Basic enemies use cropped sprite sheets in their existing renderer.
  // Forward all of its transforms to the real world context while replacing
  // only the final image draw. No changes to enemy frame selection or artwork.
  function capture(ctx, actor) {
    return new Proxy(ctx, {
      get(target, key) {
        if (key === 'drawImage') return (image, ...args) => draw(target, actor, image, ...args);
        const value = Reflect.get(target, key, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, key, value) { return Reflect.set(target, key, value, target); },
    });
  }

  window.BlazingArenaShadows = Object.freeze({
    begin,
    bindActor(item){frameActor=item;},
    footFor(item){const foot=feet.get(item);return foot?.frameId===frameId?foot:null;}, draw, capture, fallback,
    get frameTime() { return frameTime || performance.now(); },
    snapshot() {
      let cached = 0;
      for (const entries of masks.values()) cached += entries.size;
      return { profile: { ...profile }, projected, contacts, cached, hits, misses };
    },
  });
})();
