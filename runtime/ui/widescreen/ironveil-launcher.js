(() => {
  'use strict';

  const launcher = document.getElementById('bbIronveilLauncher');
  const start = document.getElementById('bbIronveilStart');
  const status = document.getElementById('bbIronveilStatus');
  const battle = document.getElementById('battleScreen');
  const team = document.getElementById('teamScreen');
  const viewport = window.visualViewport;
  const landscape = matchMedia('(orientation: landscape)');
  const steam = launcher.querySelector('input');
  const picker = document.getElementById('bbArenaSelect');
  const arena = window.BlazingIronveil;
  document.getElementById('bbIronveilTitle').textContent = arena.selectedMap.title;
  for (const map of arena.maps) {
    // A real touch button avoids native select popovers, which may not open
    // reliably in iOS standalone landscape mode.
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.arenaMap = map.id;
    option.textContent = map.title;
    option.setAttribute('aria-pressed', String(map.id === arena.selectedMap.id));
    option.addEventListener('click', () => {
      if (map.id === arena.selectedMap.id) return;
      status.textContent = 'Loading ' + map.title + '…';
      arena.chooseMap(map.id);
    });
    picker.append(option);
  }
  if (arena.selectedMap.layers) {
    document.getElementById('bbArenaEffectsLabel').textContent = 'Atmosphere effects';
  } else if (arena.selectedMap.id !== 'ironveil') {
    steam.closest('label').hidden = true;
  }
  const steamKey = 'steam';
  let artReady = false;
  let battleArtFailed = false;
  let field;

  const qaLink = launcher.querySelector('[data-ironveil-qa]');
  const qa = window.BlazingPreview.qa;
  const lightControl=document.getElementById('bbArenaLightControl');
  const lightToggle=document.getElementById('bbArenaLightToggle');
  if(arena.selectedMap.lighting&&lightControl&&lightToggle){
    lightControl.hidden=!qa;
    lightToggle.checked=!qa||localStorage.getItem('bbArenaLighting')!=='off';
    window.BlazingArenaLighting.setEnabled(lightToggle.checked);
    lightToggle.addEventListener('change',()=>{
      window.BlazingArenaLighting.setEnabled(lightToggle.checked);
      localStorage.setItem('bbArenaLighting',lightToggle.checked?'on':'off');
    });
  }

  if (qa) {
    qaLink.href = 'ironveil-layered.html';
    qaLink.textContent = 'Exit QA mode';
  }
  const menu = document.createElement('a');
  menu.href = qa ? 'widescreen-qa.html' : 'widescreen.html';
  menu.textContent = qa ? 'Full-game QA menu' : 'Main menu';
  menu.className = qa ? 'bb-arena-qa-menu' : 'bb-arena-menu';
  qaLink.before(menu);
  if (qa) {
    const edit = launcher.querySelector('[data-ironveil-team]');
    edit.hidden = false;
    edit.addEventListener('click', () => window.showTeamScreen());
  }

  steam.checked = localStorage.getItem(steamKey) !== 'off';
  window.BlazingIronveil.setAtmosphere(steam.checked);
  steam.addEventListener('change', () => {
    window.BlazingIronveil.setAtmosphere(steam.checked);
    localStorage.setItem(steamKey, steam.checked ? 'on' : 'off');
  });

  function fitViewport() {
    const visible = viewport?.scale === 1 ? viewport : window;
    document.documentElement.style.setProperty('--bb-ironveil-viewport-width',
      Math.floor(visible.width ?? visible.innerWidth) + 'px');
  }

  const resize = new ResizeObserver(([{ contentRect }]) => {
    window.BlazingIronveil.measure(field, contentRect);
    battle.style.setProperty('--bb-ironveil-field-height', contentRect.height + 'px');
  });
  function sync() {
    launcher.hidden = battle.classList.contains('active') || team.style.display === 'block';
    start.disabled = !artReady || !landscape.matches || !window.BlazingBattleEntry?.startRoad;
    if (!field) {
      field = document.getElementById('bbBattleField');
      if (field) resize.observe(field);
    }
  }

  window.addEventListener('bb:arena-assets-failed', () => {
    battleArtFailed = true;
    status.textContent = 'Required battle art failed to load. Reload to retry this battlefield.';
    start.textContent = 'Reload to retry';
    sync();
  });
  start.addEventListener('click', () => {
    if (start.disabled) return;
    if (battleArtFailed) location.reload();
    else window.BlazingBattleEntry.startRoad();
  });
  const observer = new MutationObserver(sync);
  observer.observe(battle, { attributes: true, attributeFilter: ['class'] });
  observer.observe(team, { attributes: true, attributeFilter: ['style', 'class'] });
  landscape.addEventListener('change', sync);
  window.addEventListener('resize', fitViewport, { passive: true });
  viewport?.addEventListener('resize', fitViewport, { passive: true });
  document.addEventListener('fullscreenchange', fitViewport);
  fitViewport();
  window.addEventListener('load', sync, { once: true });
  window.BlazingIronveil.ready.then(mode => {
    const { masterURL, flatURL } = window.BlazingIronveil;
    if (flatURL) {
      battle.style.setProperty('--bb-flat-arena-plate', `url("${flatURL}")`);
      launcher.style.setProperty('--bb-arena-launcher-art', `url("${flatURL}")`);
      battle.setAttribute('data-ironveil-flat', '');
    }
    if (masterURL) {
      battle.style.setProperty('--bb-ironveil-master', `url("${masterURL}")`);
      battle.setAttribute('data-ironveil-master', '');
    }
    artReady = true;
    battle.toggleAttribute('data-ironveil-fallback', mode === 'fallback');
    status.textContent = mode === 'flat' || mode === 'cinematic' ? '' : mode === 'fallback' ? 'Battlefield art unavailable. A landscape backup will load.'
      : mode === 'partial' ? 'Some foreground art is unavailable.'
      : !masterURL ? 'Master artwork unavailable. Using the previous layered artwork.' : '';
    sync();
  });
  sync();
})();


