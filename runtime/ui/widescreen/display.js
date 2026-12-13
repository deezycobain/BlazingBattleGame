(() => {
  'use strict';

  const root = document.documentElement;
  const viewport = window.visualViewport;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const hasFullscreen = () => document.fullscreenEnabled === true && typeof root.requestFullscreen === 'function';

  const settings = document.createElement('dialog');
  settings.id = 'bbWidescreenSettings';
  settings.setAttribute('aria-labelledby', 'bbDisplayTitle');
  settings.innerHTML = `
    <form method="dialog">
      <button class="collectionBack" aria-label="Close settings">×</button>
      <h2 id="bbDisplayTitle">Display settings</h2>
    </form>
    <button type="button" data-display-toggle>Enter fullscreen</button>
    <p id="bbDisplayStatus" role="status"></p>
    <p class="bb-standalone-help">On iPhone, you can also use Safari’s Share → Add to Home Screen and launch from there to play without Safari’s toolbar.</p>
    <a href="landscape.html">Ironveil Bridge combat preview</a>`;
  document.body.append(settings);

  const status = settings.querySelector('#bbDisplayStatus');
  let fallbackMessage = '';
  let immersive = false;

  function syncDisplay() {
    const fullscreen = Boolean(document.fullscreenElement);
    const label = fullscreen ? 'Exit fullscreen'
      : immersive ? 'Exit Immersive View'
      : hasFullscreen() ? 'Enter fullscreen' : 'Immersive View';
    for (const button of document.querySelectorAll('[data-display-toggle]')) {
      button.textContent = label;
      button.setAttribute('aria-pressed', String(fullscreen || immersive));
    }
    root.toggleAttribute('data-bb-immersive', immersive);
    status.textContent = fullscreen ? 'Browser fullscreen is active.'
      : isStandalone() ? 'Running from the Home Screen.'
      : fallbackMessage || (hasFullscreen() ? 'Use fullscreen to hide browser controls.'
        : 'This browser does not offer page fullscreen. Immersive View expands the game layout. Browser controls may remain visible.');
  }

  async function toggleDisplay() {
    fallbackMessage = '';
    if (immersive) {
      immersive = false;
    } else {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (hasFullscreen()) await root.requestFullscreen();
        else immersive = true;
      } catch {
        immersive = !document.fullscreenElement;
        fallbackMessage = immersive ? 'Fullscreen was unavailable. Immersive View is active. Browser controls may remain visible.'
          : 'The browser could not exit fullscreen.';
      }
    }
    syncDisplay();
    if (immersive && !settings.open && !document.fullscreenElement) {
      document.querySelector('#bbHomeDisplayStatus').textContent = status.textContent;
    }
  }

  settings.querySelector('[data-display-toggle]').addEventListener('click', toggleDisplay);
  document.addEventListener('fullscreenchange', syncDisplay);

  function attachHomeControls() {
    const home = document.getElementById('bbHomeApproved');
    if (!home || home.querySelector('#bbHomeDisplay')) return;
    const controls = document.createElement('div');
    controls.id = 'bbHomeDisplay';
    controls.innerHTML = '<button type="button" data-display-toggle></button><span id="bbHomeDisplayStatus" role="status"></span>';
    const button = controls.querySelector('button');
    button.addEventListener('click', toggleDisplay);
    home.append(controls);
    syncDisplay();
  }
  document.addEventListener('click', event => {
    const trigger = event.target.closest('#bbHomeApproved [data-util="settings"]');
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    syncDisplay();
    if (!settings.open) settings.showModal();
  }, true);

  // Measure the visible viewport at normal zoom. Keep pinch zoom user-controlled.
  function fitViewport() {
    const height = viewport && viewport.scale === 1 ? viewport.height : window.innerHeight;
    root.style.setProperty('--bb-wide-height', Math.floor(height) + 'px');
  }
  window.addEventListener('resize', fitViewport, {passive: true});
  viewport?.addEventListener('resize', fitViewport, {passive: true});
  fitViewport();
  const canvas = document.getElementById('game');
  let lastBattleArt;
  function syncBattleBackdrop() {
    const field = document.getElementById('bbBattleField');
    const art = canvas?.style.backgroundImage;
    if (!field || !art || art === lastBattleArt) return;
    field.style.setProperty('--bb-wide-battle-backdrop', art);
    lastBattleArt = art;
  }
  if (canvas) new MutationObserver(syncBattleBackdrop).observe(canvas, {attributes: true, attributeFilter: ['style']});
  new MutationObserver(() => {
    attachHomeControls();
    syncBattleBackdrop();
  }).observe(document.body, {childList: true, subtree: true});
  attachHomeControls();
  syncDisplay();
})();
