// Loaded only by the widescreen shell, before the legacy combat scripts.
window.BBViewport = (() => {
  const combat = Object.freeze({ width: 960, height: 540,
    bounds: Object.freeze({ left: 30, right: 930, top: 275, bottom: 512 }) });
  const root = document.documentElement;
  const view = window.visualViewport;
  let field;
  const observer = new ResizeObserver(fit);

  function fit() {
    const next = document.getElementById('bbBattleField');
    if (next !== field) {
      observer.disconnect();
      field = next;
      if (field) observer.observe(field);
    }
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const scale = Math.min(rect.width / combat.width, rect.height / combat.height);
    if (scale <= 0) return;
    field.style.setProperty('--bb-landscape-w', combat.width * scale + 'px');
    field.style.setProperty('--bb-landscape-h', combat.height * scale + 'px');
  }

  function resize() {
    const width = view?.width || innerWidth;
    const height = view?.height || innerHeight;
    root.style.setProperty('--bb-view-width', width + 'px');
    root.style.setProperty('--bb-view-height', height + 'px');
    root.dataset.bbOrientation = width >= height ? 'landscape' : 'portrait';
    fit();
  }

  window.addEventListener('resize', resize);
  view?.addEventListener('resize', resize);
  window.addEventListener('pageshow', resize);
  window.addEventListener('orientationchange', () => requestAnimationFrame(resize));
  resize();
  return Object.freeze({ combat, fit });
})();
