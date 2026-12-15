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

  function fitViewport() {
    const visible = viewport?.scale === 1 ? viewport : window;
    document.documentElement.style.setProperty('--bb-ironveil-viewport-width',
      Math.floor(visible.width ?? visible.innerWidth) + 'px');
  }

  function fit() {
    if (!field) return;
    // The field is the flex space remaining after the dock and safe-area padding.
    const { width, height } = field.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(width / 960, height / 540);
    const combatWidth = 960 * scale;
    const wingWidth = Math.min((width - combatWidth) / 2, 870 * scale);
    field.style.setProperty('--bb-ironveil-width', combatWidth + 'px');
    field.style.setProperty('--bb-ironveil-height', 540 * scale + 'px');
    field.style.setProperty('--bb-ironveil-wing', Math.max(0, wingWidth) + 'px');
  }

  const resize = new ResizeObserver(fit);
  function sync() {
    launcher.hidden = battle.classList.contains('active') || team.style.display === 'block';
    start.disabled = !artReady || !landscape.matches || !window.BlazingBattleEntry?.startRoad;
    if (!field) {
      field = document.getElementById('bbBattleField');
      if (field) resize.observe(field);
    }
  }

  start.addEventListener('click', () => {
    if (!start.disabled) window.BlazingBattleEntry.startRoad();
  });
  const observer = new MutationObserver(sync);
  observer.observe(battle, { attributes: true, attributeFilter: ['class'] });
  observer.observe(team, { attributes: true, attributeFilter: ['style', 'class'] });
  landscape.addEventListener('change', sync);
  window.addEventListener('resize', fitViewport, { passive: true });
  viewport?.addEventListener('resize', fitViewport, { passive: true });
  fitViewport();
  window.addEventListener('load', sync, { once: true });
  window.BlazingIronveil.ready.then(mode => {
    const { masterURL } = window.BlazingIronveil;
    if (masterURL) {
      battle.style.setProperty('--bb-ironveil-master', `url("${masterURL}")`);
      battle.setAttribute('data-ironveil-master', '');
    }
    artReady = true;
    battle.toggleAttribute('data-ironveil-fallback', mode === 'fallback');
    status.textContent = mode === 'fallback' ? 'Layered art unavailable. The original map will load.'
      : mode === 'partial' ? 'Some foreground art is unavailable.'
      : !masterURL ? 'Master artwork unavailable. Using the previous layered artwork.' : '';
    sync();
  });
  sync();
})();
