(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = '#101522';
  const tau = Math.PI * 2;

  function wave(now, period, reduced) {
    return reduced ? .5 : .5 + .5 * Math.sin(tau * now / period);
  }

  // Four lightweight strokes share the exact path used for collision preview.
  function stroke(ctx, color, edge, contrast, glow = 0, level = 1) {
    const alpha = ctx.globalAlpha;
    if (glow > 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * glow * (.22 + .2 * level);
      ctx.lineWidth = edge + contrast * 2 + 4 * glow;
      ctx.stroke();
    }
    if (contrast > 0) {
      ctx.strokeStyle = dark;
      ctx.globalAlpha = alpha * .9;
      ctx.lineWidth = edge + contrast * 2;
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * (.72 + .28 * level);
    ctx.lineWidth = edge;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = alpha * (.53 + .25 * level);
    ctx.lineWidth = Math.max(.7, edge * .28);
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  function boundary(ctx, profile, now, reduced) {
    const level = 1 - profile.pulse * (1 - wave(now, profile.duration, reduced));
    ctx.fillStyle = profile.color;
    ctx.globalAlpha = profile.opacity * level;
    ctx.fill('evenodd');
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'round';
    stroke(ctx, profile.color, profile.thickness, profile.contrast, profile.glow, level);
  }

  function controllable(state) {
    return state?.phase === 'player' && state.ready?.kind === 'pair'
      && !state.bbPaused && !window.BlazingBattlePause?.isPaused?.()
      && !window.BlazingRoadCamera?.isCombatLocked?.() && (!state.anim || !!state.anim.settle)
      ? state.ready.ref : null;
  }

  function activeProfile(unit, id) {
    const lab = window.BlazingDesignLab;
    return unit?.hp > 0 && lab?.enabled() ? lab.get('active', id) : null;
  }

  function activeSignal(profile) {
    const now = window.BlazingBattlePause?.activeTime?.() ?? performance.now();
    return wave(now, profile.speed, motion.matches);
  }

  function aura(ctx, ring, profile, signal) {
    if (!ring || profile.style === 'Active Crown') return;
    const expansion = 1 + .14 * signal * profile.intensity;
    const rx = ring.width * .386 + 5 * profile.size * expansion;
    const ry = ring.height * .29 + 4 * profile.size * expansion;
    ctx.save();
    ctx.globalAlpha = profile.opacity * (.72 + .28 * signal);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [start, end] of [[.18, 2.98], [3.36, 5.73]]) {
      ctx.moveTo(ring.x + rx * Math.cos(start), ring.y + ry * Math.sin(start));
      ctx.ellipse(ring.x, ring.y, rx, ry, 0, start, end);
    }
    stroke(ctx, profile.color, 2.5 * profile.size, 1.1, profile.intensity * .8, signal);
    ctx.restore();
  }

  function crown(ctx, x, top, profile, signal) {
    if (profile.style === 'Active Aura') return;
    const size = 8 * profile.size;
    const y = top - profile.height - 3 * profile.intensity * signal;
    ctx.save();
    ctx.globalAlpha = profile.opacity * (.73 + .27 * signal);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x, y + size * .57);
    ctx.lineTo(x + size, y);
    stroke(ctx, profile.color, 3, 1.4, profile.intensity * .7, signal);
    ctx.restore();
  }

  function syncPortrait(portrait, profile) {
    if (!profile) {
      if (portrait.hasAttribute('data-bb-active-signal')) portrait.removeAttribute('data-bb-active-signal');
      return;
    }
    if (!portrait.hasAttribute('data-bb-active-signal')) portrait.setAttribute('data-bb-active-signal', '');
    const alpha = Math.round(profile.opacity * (.68 + .32 * profile.intensity * activeSignal(profile)) * 16) / 16;
    const style = portrait.style;
    if (style.getPropertyValue('--bb-active-signal-color') !== profile.color)
      style.setProperty('--bb-active-signal-color', profile.color);
    if (style.getPropertyValue('--bb-active-signal-alpha') !== String(alpha))
      style.setProperty('--bb-active-signal-alpha', alpha);
  }

  window.BlazingCombatReadability = Object.freeze({stroke, boundary, controllable, activeProfile, activeSignal, aura, crown, syncPortrait});
})();
