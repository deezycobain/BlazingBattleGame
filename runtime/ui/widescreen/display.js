(() => {
  'use strict';

  const root = document.documentElement;
  const { qa, arena, unified } = window.BlazingPreview;
  const arenaRoute = qa ? 'ironveil-qa.html' : 'ironveil-layered.html';
  const viewport = window.visualViewport;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const hasFullscreen = () => document.fullscreenEnabled === true && typeof root.requestFullscreen === 'function';

  const settings = document.createElement('dialog');
  settings.id = 'bbWidescreenSettings';
  settings.setAttribute('aria-labelledby', 'bbDisplayTitle');
  const displayControls = `${arena && !unified ? '' : '<button type="button" data-display-toggle>Enter fullscreen</button>'}
    <p id="bbDisplayStatus" role="status"></p>
    <p class="bb-standalone-help">On iPhone, you can also use Safari’s Share → Add to Home Screen and launch from there to play without Safari’s toolbar.</p>`;
  const previewControls = unified ? '<p id="bbPreviewQaStatus">QA privileges are active. Summons are unlimited and the playable roster is unlocked.</p>' : `<p id="bbPreviewQaStatus" ${qa ? '' : 'hidden'}>QA mode uses an isolated save. Available roster units are unlocked and summons are unlimited. The Arena QA has the newer combat and map picker.</p>
    <a id="bbPreviewQaToggle" href="${arena ? (qa ? 'ironveil-layered.html' : 'ironveil-qa.html') : (qa ? 'widescreen.html' : 'widescreen-qa.html')}">${qa ? 'Exit QA mode' : 'Enter QA mode'}</a>
    ${arena ? '' : `<a href="${arenaRoute}">${qa ? "Arena QA — select battlefield" : "Landscape arena (separate preview save)"}</a>`}
    ${arena && qa ? '<a href="widescreen-qa.html">Full-game QA menu</a>' : ''}`;
  settings.innerHTML = `
    <form method="dialog">
      <button class="collectionBack" aria-label="Close settings">×</button>
      <h2 id="bbDisplayTitle">Display settings</h2>
    </form>
    ${arena && !unified ? displayControls + previewControls : `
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


  function syncDisplay() {
    const fullscreen = Boolean(document.fullscreenElement);
    const supported = hasFullscreen() && (!arena || unified);
    for (const button of document.querySelectorAll('[data-display-toggle]')) {
      button.hidden = !supported && !fullscreen;
      button.textContent = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
      button.setAttribute('aria-pressed', String(fullscreen));
    }
    root.toggleAttribute('data-bb-immersive', isStandalone());
    status.textContent = fullscreen ? 'Browser fullscreen is active.'
      : isStandalone() ? 'Running from the Home Screen.'
      : fallbackMessage || (supported
        ? 'Use fullscreen to hide browser controls.'
        : 'Fullscreen is unavailable in this browser. Use Add to Home Screen in Safari for standalone play.');
  }

  async function toggleDisplay() {
    fallbackMessage = '';
    if ((arena && !unified) || !hasFullscreen()) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      fallbackMessage = 'Fullscreen was unavailable. Your display has not changed.';
    }
    syncDisplay();
    fitViewport();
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
    if ((!arena || unified) && root.hasAttribute('data-bb-v09-shell') && modes) {
      // Legacy campaign coordinates remain archived in the canonical build;
      // this landscape shell never exposes their launch buttons.
      if (!unified) modes.querySelectorAll('[data-mode="road"],[data-mode="castle"]').forEach(button => button.remove());
      if (!modes.querySelector('[data-landscape-arena]')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bb-home-v4-mode bb-home-v4-mode--arena';
        button.dataset.landscapeArena = '';
        if (qa) button.dataset.qaArena = '';
        button.innerHTML = '<strong>LANDSCAPE BATTLEFIELDS</strong><span>' + (qa ? 'Select a map and test the current combat.' : 'Select a map • separate arena preview save.') + '</span>';
        button.addEventListener('click', () => {
          if (unified) window.BlazingArenaLauncher.open();
          else location.assign(arenaRoute);
        });
        modes.append(button);
      }
    }
    // Display and QA switches belong in Settings, never across the Home art.
    home.querySelector('#bbHomeDisplay')?.remove();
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
  const menu = document.getElementById('menuScreen');
  if (menu) new MutationObserver(records => {
    if (menu.style.display !== 'none' && records.some(record => record.type === 'childList' || record.target === menu)) attachHomeControls();
  }).observe(menu, {childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class']});
  // The backdrop may be created after the canvas. Watch its own battle
  // subtree for field insertion instead of every menu/HUD change on the page.
  const battle = document.getElementById('battleScreen');
  if (battle && !arena) new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes].some(node =>
      node.nodeType === 1 && (node.id === 'bbBattleField' || node.querySelector?.('#bbBattleField'))))) {
      lastBattleArt = undefined;
      syncBattleBackdrop();
    }
  }).observe(battle, {childList: true, subtree: true});
  syncBattleBackdrop();
  attachHomeControls();
  syncDisplay();
})();

