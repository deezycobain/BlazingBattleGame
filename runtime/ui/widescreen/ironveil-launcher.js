(() => {
  'use strict';

  const launcher = document.getElementById('bbIronveilLauncher');
  const start = document.getElementById('bbIronveilStart');
  const status = document.getElementById('bbIronveilStatus');
  const battle = document.getElementById('battleScreen');
  const team = document.getElementById('teamScreen');
  const landscape = matchMedia('(orientation: landscape)');
  const steam = launcher.querySelector('input');
  const steamKey = 'steam';
  let artReady = false;
  let field;

  if (window.BlazingPreview.qa) {
    launcher.querySelector('[data-ironveil-return]').href = 'widescreen.html?qa=1';
    const qaLink = launcher.querySelector('[data-ironveil-qa]');
    qaLink.href = 'ironveil-layered.html';
    qaLink.textContent = 'Exit QA mode';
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

  function fit() {
    if (!field) return;
    const { width, height } = field.getBoundingClientRect();
    const w = Math.min(width, height * 16 / 9);
    if (!w) return;
    field.style.setProperty('--bb-ironveil-width', w + 'px');
    field.style.setProperty('--bb-ironveil-height', w * 9 / 16 + 'px');
  }

  const resize = new ResizeObserver(fit);
  function sync() {
    launcher.hidden = battle.classList.contains('active') || team.style.display === 'block';
    start.disabled = !artReady || !landscape.matches || !window.BlazingBattleEntry?.startRoad;
    if (!field) {
      field = document.getElementById('bbBattleField');
      if (field) resize.observe(field);
    }
    fit();
  }

  start.addEventListener('click', () => {
    if (!start.disabled) window.BlazingBattleEntry.startRoad();
  });
  const observer = new MutationObserver(sync);
  observer.observe(battle, { attributes: true, attributeFilter: ['class'] });
  observer.observe(team, { attributes: true, attributeFilter: ['style', 'class'] });
  landscape.addEventListener('change', sync);
  window.addEventListener('load', sync, { once: true });
  window.BlazingIronveil.ready.then(mode => {
    artReady = true;
    status.textContent = mode === 'fallback' ? 'Layered art unavailable. The original map will load.'
      : mode === 'partial' ? 'Some foreground art is unavailable.' : '';
    sync();
  });
  sync();
})();
