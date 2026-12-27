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
    ${arena ? '' : `<a href="${arenaRoute}">${qa ? "Arena QA — select battlefield" : "Landscape arena (separate preview save)"}</a>`}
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


  function syncDisplay() {
    const fullscreen = Boolean(document.fullscreenElement);
    const supported = hasFullscreen() && !arena;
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
    if (arena || !hasFullscreen()) return;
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
    if (!arena && root.hasAttribute('data-bb-v09-shell') && modes) {
      // Legacy campaign coordinates remain archived in the canonical build;
      // this landscape shell never exposes their launch buttons.
      modes.querySelectorAll('[data-mode="road"],[data-mode="castle"]').forEach(button => button.remove());
      if (!modes.querySelector('[data-landscape-arena]')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bb-home-v4-mode bb-home-v4-mode--arena';
        button.dataset.landscapeArena = '';
        if (qa) button.dataset.qaArena = '';
        button.innerHTML = '<strong>LANDSCAPE BATTLEFIELDS</strong><span>' + (qa ? 'Select a map and test the current combat.' : 'Select a map • separate arena preview save.') + '</span>';
        button.addEventListener('click', () => location.assign(arenaRoute));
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

  // One viewport owner for every widescreen route. Ignore pinch-zoom changes.
  // The standalone override is an explicit QA experiment, not a permanent iOS fix.
  let mode = new URLSearchParams(location.search).get('viewportHeight');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;overflow:hidden';
  const units = Object.fromEntries(['vh','dvh','lvh'].map(unit => {
    const el=document.createElement('div'); el.style.height='100'+unit; probe.append(el); return [unit,el];
  }));
  const safe = document.createElement('div');
  safe.style.cssText='padding-bottom:var(--wide-safe-bottom,0px);width:0;height:0;box-sizing:content-box';
  probe.append(safe); document.body.append(probe);
  let current = null;
  function fitViewport() {
    const visible=viewport?.scale===1?viewport:null;
    const standalone=isStandalone();
    const unitHeight=Object.fromEntries(Object.entries(units).map(([unit,el])=>[unit,el.getBoundingClientRect().height]));
    const width=visible?.width||window.innerWidth;
    const height=standalone&&mode==='vh'&&unitHeight.vh>0 ? unitHeight.vh : visible?.height||window.innerHeight;
    const next={width:Math.round(width),height:Math.round(height),standalone,
      safeBottom:safe.getBoundingClientRect().height,unitHeight};
    current=next;
    root.style.setProperty('--bb-wide-height',next.height+'px');
    root.style.setProperty('--bb-wide-width',next.width+'px');
    // Legacy regression tools read these aliases; they have the same owner.
    root.style.setProperty('--bb-ironveil-viewport-width',next.width+'px');
    root.style.setProperty('--bb-ironveil-viewport-height',next.height+'px');
    window.dispatchEvent(new Event('bb:viewport-measured'));
  }
  window.BlazingViewport=Object.freeze({get safeBottom(){return current?.safeBottom||0},get current(){return current&&{...current,unitHeight:{...current.unitHeight}};}});
  let frame=0,settleTimer;
  function queueFit(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;fitViewport()});}
  function refreshViewport(){queueFit();clearTimeout(settleTimer);settleTimer=setTimeout(queueFit,300);}
  window.addEventListener('resize',queueFit,{passive:true});
  viewport?.addEventListener('resize',queueFit,{passive:true});
  window.addEventListener('orientationchange',refreshViewport,{passive:true});
  window.addEventListener('pageshow',refreshViewport,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshViewport()});
  fitViewport();

  // QA-only identity and opt-in readout. No per-frame polling.
  if(qa){
    const build=document.querySelector('meta[name="bb-build"]')?.content||'unknown build';
    const toggle=document.createElement('button');
    toggle.type='button';toggle.id='bbViewportDebugToggle';toggle.textContent=build+' · Viewport';
    toggle.style.cssText='position:fixed;z-index:2147483646;top:max(4px,env(safe-area-inset-top));left:max(4px,env(safe-area-inset-left));padding:4px 8px;border:1px solid #bea474;border-radius:4px;background:#17151de8;color:#fff;font:11px system-ui;pointer-events:auto';
    const panel=document.createElement('pre');panel.id='bbViewportDebug';panel.hidden=true;
    panel.style.cssText='position:fixed;z-index:2147483645;top:calc(max(4px,env(safe-area-inset-top)) + 54px);left:max(4px,env(safe-area-inset-left));max-width:90vw;max-height:75%;overflow:auto;margin:0;padding:8px;background:#000e;color:#fff;font:11px/1.25 monospace;pointer-events:none;white-space:pre-wrap';
    const experiment=document.createElement('button');
    experiment.type='button';experiment.id='bbViewportHeightExperiment';experiment.hidden=true;
    experiment.style.cssText='position:fixed;z-index:2147483646;top:calc(max(4px,env(safe-area-inset-top)) + 28px);left:max(4px,env(safe-area-inset-left));padding:4px 8px;background:#17151d;color:#fff;font:11px system-ui';
    experiment.addEventListener('click',()=>{mode=mode==='vh'?null:'vh';fitViewport();});
    document.body.append(toggle,experiment,panel);
    let debugTimer=0;
    const rect=id=>{const r=document.getElementById(id)?.getBoundingClientRect();return r?Math.round(r.width)+'×'+Math.round(r.height)+' @ '+Math.round(r.x)+','+Math.round(r.y):'n/a';};
    function renderDebug(){
      if(panel.hidden)return;
      const v=current, vv=window.visualViewport;
      experiment.hidden=!isStandalone();
      experiment.textContent=mode==='vh'?'Use visible viewport':'Test 100vh';
      panel.textContent=[build+' · '+(isStandalone()?'standalone':'browser'),
        'policy '+(mode==='vh'&&isStandalone()?'100vh test':'visible viewport'),
        'inner '+innerWidth+'×'+innerHeight,
        'visual '+(vv?vv.width.toFixed(1)+'×'+vv.height.toFixed(1)+' @ '+vv.offsetLeft.toFixed(1)+','+vv.offsetTop.toFixed(1)+' scale '+vv.scale:'n/a'),
        'client '+root.clientWidth+'×'+root.clientHeight,
        'screen '+screen.width+'×'+screen.height+' DPR '+devicePixelRatio,
        '100vh/dvh/lvh '+Object.values(v.unitHeight).map(n=>Math.round(n)).join('/'),
        'owned '+v.width+'×'+v.height+' safe bottom '+v.safeBottom,
        'launcher '+rect('bbIronveilLauncher'),'field '+rect('bbBattleField'),'canvas '+rect('game'),
        'team HUD '+(document.querySelector('#bbBattleDock .bb-dock-team')?.getBoundingClientRect().height||0).toFixed(1),
        'map '+(window.BlazingIronveil?.selectedMap?.id||'n/a')
      ].join('\n');
    }
    function refreshDebug(){if(!panel.hidden){renderDebug();clearTimeout(debugTimer);debugTimer=setTimeout(refreshDebug,500);}}
    toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(panel.hidden){clearTimeout(debugTimer);experiment.hidden=true;}else refreshDebug();});
    window.addEventListener('bb:viewport-measured',renderDebug);
    if(new URLSearchParams(location.search).get('viewportDebug')==='1')toggle.click();
  }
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

