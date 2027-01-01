(() => {
  'use strict';
  const cache = new Map();
  const limit = 80;
  const imageIds = new WeakMap();
  let nextImageId = 0;
  const directions = Array.from({length: 8}, (_, index) => {
    const angle = index * Math.PI / 4;
    return [Math.cos(angle), Math.sin(angle)];
  });

  function silhouette(image, width, height, thickness, color, glow, contrast, [sx, sy, sw, sh]) {
    if (!image?.naturalWidth || width <= 0 || height <= 0 || sw <= 0 || sh <= 0) return null;
    const ratio = 160 / Math.max(sw, sh);
    const w = Math.max(1, Math.round(sw * ratio));
    const h = Math.max(1, Math.round(sh * ratio));
    const stroke = Math.max(1, Math.round(thickness * w / width));
    const under = Math.round(contrast * w / width);
    const halo = Math.round(glow * 4 * w / width);
    if (!imageIds.has(image)) imageIds.set(image, nextImageId++);
    const key = [imageIds.get(image), sx, sy, sw, sh, stroke, color, glow, under, halo].join(':');
    const previous = cache.get(key);
    if (previous) {
      cache.delete(key);
      cache.set(key, previous);
      return previous;
    }
    const tile = document.createElement('canvas');
    const pad = stroke + under + halo + 2;
    tile.width = w + pad * 2;
    tile.height = h + pad * 2;
    const context = tile.getContext('2d');
    const layer = document.createElement('canvas');
    layer.width = tile.width;
    layer.height = tile.height;
    const mask = layer.getContext('2d');
    const stamp = (radius, tint) => {
      mask.globalCompositeOperation = 'source-over';
      mask.clearRect(0, 0, layer.width, layer.height);
      for (const [x, y] of directions)
        mask.drawImage(image, sx, sy, sw, sh, pad + x * radius, pad + y * radius, w, h);
      mask.globalCompositeOperation = 'source-in';
      mask.fillStyle = tint;
      mask.fillRect(0, 0, layer.width, layer.height);
      context.drawImage(layer, 0, 0);
    };
    if (halo) {
      context.globalAlpha = .32 * glow;
      stamp(stroke + under + halo, color);
      context.globalAlpha = 1;
    }
    if (under) stamp(stroke + under, '#101522');
    stamp(stroke, color);
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(image, sx, sy, sw, sh, pad, pad, w, h);
    const entry = {tile, w, h, pad};
    cache.set(key, entry);
    if (cache.size > limit) cache.delete(cache.keys().next().value);
    return entry;
  }

  function opacity(config, primary, now, reduced) {
    const pulse = reduced ? 1 : 1 - config.pulse * (.5 + .5 * Math.sin(now / 220));
    return config.opacity * (primary ? 1 : .64) * pulse;
  }

  function outline(ctx, image, x, y, width, height, lock, crop = [0, 0, image.naturalWidth, image.naturalHeight]) {
    const {config, color, primary, now, reduced} = lock;
    if (config.style === 'Crescent Lock') return;
    const mask = silhouette(image, width, height, config.thickness * (primary ? 1 : .68), color, config.glow, config.contrast, crop);
    if (!mask) return;
    const {tile, w, h, pad} = mask;
    ctx.save();
    ctx.globalAlpha *= opacity(config, primary, now, reduced) * (config.style === 'Hybrid' ? .87 : 1);
    ctx.drawImage(tile, x - pad * width / w, y - pad * height / h, tile.width * width / w, tile.height * height / h);
    ctx.restore();
  }

  function outlineSprite(ctx, image, args, lock) {
    if (args.length === 4) outline(ctx, image, ...args, lock);
    else if (args.length === 8) {
      const [sx, sy, sw, sh, x, y, width, height] = args;
      outline(ctx, image, x, y, width, height, lock, [sx, sy, sw, sh]);
    }
  }

  function ground(ctx, foot, radius, {config, color, primary, now, reduced}) {
    if (config.style === 'Chakra Outline') return;
    const width = Math.max(23, radius + (primary ? 14 : 11));
    const height = width * .36;
    const span = primary ? .83 : .49;
    ctx.save();
    ctx.globalAlpha = opacity(config, primary, now, reduced);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const center of [0, Math.PI]) {
      const start = center - span;
      ctx.moveTo(foot.x + width * Math.cos(start), foot.y + height * Math.sin(start));
      ctx.ellipse(foot.x, foot.y, width, height, 0, start, center + span);
    }
    window.BlazingCombatReadability.stroke(ctx, color, config.thickness * (primary ? 1 : .72), config.contrast, config.glow);
    ctx.restore();
  }

  function marker(ctx, {head, lock}) {
    const {config, color, now, reduced} = lock;
    if (!config.marker) return;
    const size = config.markerSize, y = head.y - config.markerHeight;
    ctx.save();
    ctx.globalAlpha = opacity(config, true, now, reduced);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(head.x - size, y);
    ctx.lineTo(head.x, y + size * .55);
    ctx.lineTo(head.x + size, y);
    window.BlazingCombatReadability.stroke(ctx, color, config.thickness, config.contrast, config.glow);
    ctx.restore();
  }

  window.BlazingTargetConfirmationLab = Object.freeze({ground, outline, outlineSprite, marker});
})();
