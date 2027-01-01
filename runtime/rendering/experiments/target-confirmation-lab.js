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

  function silhouette(image, width, height, thickness, color, glow, [sx, sy, sw, sh]) {
    if (!image?.naturalWidth || width <= 0 || height <= 0 || sw <= 0 || sh <= 0) return null;
    const ratio = 160 / Math.max(sw, sh);
    const w = Math.max(1, Math.round(sw * ratio));
    const h = Math.max(1, Math.round(sh * ratio));
    const stroke = Math.max(1, Math.round(thickness * w / width));
    if (!imageIds.has(image)) imageIds.set(image, nextImageId++);
    const key = [imageIds.get(image), sx, sy, sw, sh, stroke, color, glow].join(':');
    const previous = cache.get(key);
    if (previous) {
      cache.delete(key);
      cache.set(key, previous);
      return previous;
    }
    const tile = document.createElement('canvas');
    const pad = stroke + Math.ceil(glow * 6) + 2;
    tile.width = w + pad * 2;
    tile.height = h + pad * 2;
    const context = tile.getContext('2d');
    for (const [x, y] of directions) context.drawImage(image, sx, sy, sw, sh, pad + x * stroke, pad + y * stroke, w, h);
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = color;
    context.fillRect(0, 0, tile.width, tile.height);
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(image, sx, sy, sw, sh, pad, pad, w, h);
    let painted = tile;
    if (glow > 0) {
      // The softened edge belongs to the cached sprite crop. Applying a
      // canvas shadow during every body pass is costly on mobile WebKit.
      painted = document.createElement('canvas');
      painted.width = tile.width;
      painted.height = tile.height;
      const paint = painted.getContext('2d');
      paint.shadowColor = color + '88';
      paint.shadowBlur = glow * 5;
      paint.drawImage(tile, 0, 0);
    }
    const entry = {tile: painted, w, h, pad};
    cache.set(key, entry);
    if (cache.size > limit) cache.delete(cache.keys().next().value);
    return entry;
  }

  function opacity(config, primary, now, reduced) {
    const pulse = reduced ? 1 : 1 - config.pulse * (.5 + .5 * Math.sin(now / 220));
    return config.opacity * (primary ? 1 : .58) * pulse;
  }

  function outline(ctx, image, x, y, width, height, lock, crop = [0, 0, image.naturalWidth, image.naturalHeight]) {
    const {config, primary, now, reduced} = lock;
    if (config.style === 'Crescent Lock') return;
    const mask = silhouette(image, width, height, config.thickness, config.color, config.glow, crop);
    if (!mask) return;
    const {tile, w, h, pad} = mask;
    ctx.save();
    ctx.globalAlpha *= opacity(config, primary, now, reduced) * (config.style === 'Hybrid' ? .7 : 1);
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

  function ground(ctx, foot, radius, {config, primary, now, reduced}) {
    if (config.style === 'Chakra Outline') return;
    const width = Math.max(19, radius + 9);
    const height = width * .35;
    const gap = config.style === 'Hybrid' && !primary ? .53 : .23;
    ctx.save();
    ctx.strokeStyle = config.color;
    ctx.globalAlpha = opacity(config, primary, now, reduced);
    ctx.lineWidth = config.thickness * (primary ? 1 : .75);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y, width, height, 0, -.7 + gap, .7 - gap);
    ctx.moveTo(foot.x + width * Math.cos(Math.PI - .7 + gap), foot.y + height * Math.sin(Math.PI - .7 + gap));
    ctx.ellipse(foot.x, foot.y, width, height, 0, Math.PI - .7 + gap, Math.PI + .7 - gap);
    if (config.glow > 0) {
      ctx.save();
      ctx.globalAlpha *= config.glow * .4;
      ctx.lineWidth += 3 * config.glow;
      ctx.stroke();
      ctx.restore();
    }
    ctx.stroke();
    ctx.restore();
  }

  function marker(ctx, {head, lock}) {
    const {config, now, reduced} = lock;
    if (config.style !== 'Hybrid' || !config.marker) return;
    ctx.save();
    ctx.globalAlpha = opacity(config, true, now, reduced);
    ctx.strokeStyle = config.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(head.x - 4, head.y - 10);
    ctx.lineTo(head.x, head.y - 6);
    ctx.lineTo(head.x + 4, head.y - 10);
    ctx.stroke();
    ctx.restore();
  }

  window.BlazingTargetConfirmationLab = Object.freeze({ground, outline, outlineSprite, marker});
})();
