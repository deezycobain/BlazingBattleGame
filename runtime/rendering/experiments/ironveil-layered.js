(() => {
  'use strict';

  const path = 'assets/maps/experiments/ironveil-layered-v1/';
  const config = JSON.parse(document.getElementById('bbIronveilManifest').textContent);
  const [width, height] = config.logicalSize;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const base = new Image();
  const pipes = config.foreground.map(prop => ({ ...prop, image: new Image(), mask: [], opacity: 1 }));
  let loadState = 'loading';
  let atmosphere = true;
  let previousFrame = null;
  let steamTime = 0;
  const actors = [];
  const aims = [];
  const locks = [];

  async function load(image, file) {
    image.src = path + file;
    try {
      await image.decode();
      return image.naturalWidth > 0;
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

  const ready = Promise.all([
    load(base, config.base.file),
    ...pipes.map(async pipe => {
      if (!await load(pipe.image, pipe.file)) return false;
      sampleMask(pipe);
      return true;
    }),
  ]).then(([hasBase, ...hasPipes]) => {
    loadState = !hasBase ? 'fallback' : hasPipes.every(Boolean) ? 'layered' : 'partial';
    return loadState;
  });

  function drawBackground(ctx) {
    actors.length = 0;
    aims.length = 0;
    locks.length = 0;
    if (loadState !== 'layered' && loadState !== 'partial') return false;
    ctx.drawImage(base, 0, 0, width, height);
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
      && (loadState === 'layered' || loadState === 'partial');
  }

  function drawAtmosphere(ctx, dt) {
    if (!atmosphereActive()) return;
    steamTime += dt;
    ctx.save();
    ctx.fillStyle = '#d4e1d5';
    for (const pipe of pipes) {
      if (!pipe.mask.length) continue;
      const right = pipe.x > width / 2;
      for (let i = 0; i < 5; i++) {
        const age = (steamTime / 2800 + i / 5) % 1;
        const x = (right ? width - 24 : 24) + (right ? -1 : 1) * (age * 34 + Math.sin(i * 2) * age * 6);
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
    ready, drawBackground, protectActor, trackAim, trackTargetLock, drawForeground, drawAtmosphere, drawIndicators,
    setAtmosphere(enabled) { atmosphere = Boolean(enabled); },
    snapshot() {
      return {
        loadState, steamTime, atmosphere: Boolean(atmosphereActive()),
        props: pipes.map(pipe => ({ file: pipe.file, ready: pipe.mask.length > 0, opacity: pipe.opacity })),
      };
    },
  });
})();
