(() => {
  'use strict';

  const root = document.documentElement;
  const { qa, arena } = window.BlazingPreview;
  const arenaRoute = qa ? 'ironveil-qa.html' : 'ironveil-layered.html';
  const viewport = window.visualViewport;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const hasFullscreen = () => document.fullscreenEnabled === true && typeof root.requestFullscreen === 'function';

  const settings = document.createElement('dialog');
  settings.id = 'bbWidescreenSettings';
  settings.setAttribute('aria-labelledby', 'bbDisplayTitle');
  const displayControls = `${arena ? '' : '<button type="button" data-display-toggle>Enter fullscreen</button>'}
    <p id="bbDisplayStatus" role="status"></p>
    <p class="bb-standalone-help">On iPhone, you can also use Safari’s Share → Add to Home Screen and launch from there to play without Safari’s toolbar.</p>`;
  const previewControls = `<p id="bbPreviewQaStatus" ${qa ? '' : 'hidden'}>QA mode uses an isolated save. Available roster units are unlocked and summons are unlimited. The Arena QA has the newer combat and map picker.</p>
    <a id="bbPreviewQaToggle" href="${arena ? (qa ? 'ironveil-layered.html' : 'ironveil-qa.html') : (qa ? 'widescreen.html' : 'widescreen-qa.html')}">${qa ? 'Exit QA mode' : 'Enter QA mode'}</a>
    ${arena ? '' : `<a href="${arenaRoute}">${qa ? "Arena QA — select battlefield" : "Ironveil layered battlefield"}</a>`}
    ${arena && qa ? '<a href="widescreen-qa.html">Full-game QA menu</a>' : ''}`;
  settings.innerHTML = `
    <form method="dialog">
      <button class="collectionBack" aria-label="Close settings">×</button>
      <h2 id="bbDisplayTitle">Display settings</h2>
    </form>
    ${arena ? displayControls + previewControls : `
      <section class="bb-settings-column" aria-label="Display"><h3>Display</h3>${displayControls}</section>
      <section class="bb-settings-column" aria-label="Test environments"><h3>Test environments</h3>${previewControls}</section>`}`;
  document.body.append(settings);
  if (root.hasAttribute('data-bb-v09-shell')) {
    const rotate = document.createElement('div');
    rotate.id = 'bbLandscapeRotate';
    rotate.setAttribute('role', 'status');
    rotate.innerHTML = '<strong>Landscape mode</strong><span>Rotate your device to continue.</span>';
    document.body.append(rotate);
  }

  const status = settings.querySelector('#bbDisplayStatus');
  let fallbackMessage = '';
  let immersive = false;

  function syncDisplay() {
    const fullscreen = Boolean(document.fullscreenElement);
    const label = fullscreen ? 'Exit fullscreen'
      : arena && !hasFullscreen() ? 'Home Screen options'
      : immersive ? 'Exit Immersive View'
      : hasFullscreen() ? 'Enter fullscreen' : 'Immersive View';
    for (const button of document.querySelectorAll('[data-display-toggle]')) {
      button.textContent = label;
      button.setAttribute('aria-pressed', String(fullscreen || immersive));
    }
    root.toggleAttribute('data-bb-immersive', immersive || isStandalone());
    status.textContent = fullscreen ? 'Browser fullscreen is active.'
      : isStandalone() ? 'Running from the Home Screen.'
      : fallbackMessage || (arena
        ? 'Open Ironveil from your Home Screen for standalone play.'
        : hasFullscreen() ? 'Use fullscreen to hide browser controls.'
        : 'This browser does not offer page fullscreen. Immersive View expands the game layout. Browser controls may remain visible.');
  }

  async function toggleDisplay() {
    fallbackMessage = '';
    if (arena) return;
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
      settings.showModal();
    }
  }

  document.addEventListener('click', event => {
    if (event.target.closest('[data-display-toggle]')) toggleDisplay();
  });
  document.addEventListener('fullscreenchange', () => {
    syncDisplay();
    fitViewport();
  });
  document.addEventListener('bb:display-controls-ready', syncDisplay);

  function attachHomeControls() {
    const home = document.getElementById('bbHomeApproved');
    if (!home || (arena && !qa)) return;
    const modes = home.querySelector('.bb-home-v4-modes');
    if (qa && !arena && root.hasAttribute('data-bb-v09-shell') && modes && !modes.querySelector('[data-qa-arena]')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'bb-home-v4-mode bb-home-v4-mode--arena';
      button.dataset.qaArena = '';
      button.innerHTML = '<small>COMBAT QA</small><strong>SELECT MAP</strong><span>Choose a landscape battlefield and test team.</span>';
      button.addEventListener('click', () => location.assign(arenaRoute));
      modes.append(button);
    }
    if (home.querySelector('#bbHomeDisplay')) return;
    const controls = document.createElement('div');
    controls.id = 'bbHomeDisplay';
    if (!arena) controls.innerHTML = '<button type="button" data-display-toggle></button>';
    if (qa) {
      const link = document.createElement('a');
      link.href = arena ? 'ironveil-layered.html' : 'widescreen.html';
      link.textContent = 'Exit QA mode';
      link.className = 'bb-qa-exit';
      controls.append(link);
    }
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
    if (root.hasAttribute('data-bb-v09-shell')) {
      const width = viewport && viewport.scale === 1 ? viewport.width : window.innerWidth;
      root.style.setProperty('--bb-wide-width', Math.floor(width) + 'px');
    }
  }
  window.addEventListener('resize', fitViewport, {passive: true});
  viewport?.addEventListener('resize', fitViewport, {passive: true});
  if (root.hasAttribute('data-bb-v09-shell')) {
    window.addEventListener('orientationchange', fitViewport, {passive: true});
    window.addEventListener('pageshow', fitViewport, {passive: true});
  }
  fitViewport();
  const canvas = document.getElementById('game');
  let lastBattleArt;
  function syncBattleBackdrop() {
    const field = document.getElementById('bbBattleField');
    const art = !arena && canvas?.style.backgroundImage;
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

