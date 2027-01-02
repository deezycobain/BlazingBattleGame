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
  const floating=document.documentElement.hasAttribute('data-bb-floating-tactical');
  const title=document.getElementById('bbIronveilTitle');
  title.textContent=arena.selectedMap.title;
  let focusedMap=arena.selectedMap,previewTimer,mapNavigating=false;
  let centerSelection;
  const mapArt=map=>map.file?'assets/maps/experiments/'+(map.lighting&&map.wide?map.wide.file:map.file):'assets/maps/experiments/ironveil-layered-v1/ironveil_base.webp';
  function selectMap(map){
    if(mapNavigating)return;
    if(map.id===arena.selectedMap.id){
      focusedMap=map;title.textContent=map.title;
      launcher.style.setProperty('--bb-arena-launcher-art',`url("${arena.flatURL||mapArt(map)}")`);
      sync();return;
    }
    mapNavigating=true;start.disabled=true;
    status.textContent='Loading '+map.title+'…';
    arena.chooseMap(map.id);
    // Storage denial must not permanently lock the launcher.
    setTimeout(()=>{mapNavigating=false;sync()},1000);
  }
  for (const map of arena.maps) {
    // A real touch button avoids native select popovers, which may not open
    // reliably in iOS standalone landscape mode.
    const option = document.createElement('button');
    option.type = 'button';
    option.dataset.arenaMap = map.id;
    option.textContent = map.title;
    option.setAttribute('aria-pressed', String(map.id === arena.selectedMap.id));
    option.addEventListener('click', () => {
      clearTimeout(previewTimer);
      selectMap(map);
    });
    picker.append(option);
  }
  if(floating){
    picker.setAttribute('aria-label','Swipe or scroll to preview; tap a battlefield to select');
    const instruction=launcher.querySelector('.bb-ironveil-panel > p');
    if(instruction)instruction.textContent='Swipe to browse · tap to select';
    const options=[...picker.querySelectorAll('button')];
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let wheelFrame=0;
    // Measure untransformed row positions so visual perspective never affects
    // selection, snap distances or the actual scroll target.
    function paintWheel(){
      wheelFrame=0;
      if(launcher.hidden)return;
      const center=picker.scrollTop+picker.clientHeight/2;
      const row=options[0]?.offsetHeight||44;
      let nearest=null,distance=Infinity;
      for(const button of options){
        const offset=(button.offsetTop+button.offsetHeight/2-center)/row;
        const depth=Math.min(2.5,Math.abs(offset));
        if(depth<distance){nearest=button;distance=depth;}
        button.style.setProperty('--wheel-scale',String(reduce.matches?1:Math.max(.72,1-depth*.15)));
        button.style.setProperty('--wheel-tilt',reduce.matches?'0deg':Math.max(-44,Math.min(44,-offset*28))+'deg');
        button.style.setProperty('--wheel-opacity',String(Math.max(.25,1-depth*.30)));
      }
      options.forEach(button=>button.toggleAttribute('data-wheel-centered',button===nearest));
      return nearest;
    }
    function queueWheelPaint(){if(!wheelFrame)wheelFrame=requestAnimationFrame(paintWheel);}

    function previewMap(map){
      if(!map||map.id===focusedMap.id)return;
      focusedMap=map;
      title.textContent=map.title;
      options.forEach(button=>button.dataset.preview=String(button.dataset.arenaMap===map.id));
      const url=map.id===arena.selectedMap.id?(arena.flatURL||mapArt(map)):mapArt(map);
      launcher.style.setProperty('--bb-arena-launcher-art',`url("${url}")`);
      sync();
    }
    function previewCentered(){
      if(mapNavigating||launcher.hidden)return;
      const closest=paintWheel();
      previewMap(arena.maps.find(map=>map.id===closest?.dataset.arenaMap));
    }
    picker.addEventListener('scroll',()=>{
      queueWheelPaint();
      clearTimeout(previewTimer);
      previewTimer=setTimeout(previewCentered,220);
    },{passive:true});
    // Center the committed map on reload; no navigation is triggered by scrolling.
    centerSelection=()=>requestAnimationFrame(()=>{
      const active=options.find(button=>button.dataset.arenaMap===arena.selectedMap.id);
      if(!active)return;
      picker.scrollTop=active.offsetTop+active.offsetHeight/2-picker.clientHeight/2;
      paintWheel();
    });
    centerSelection();
    const wheelResize=new ResizeObserver(queueWheelPaint);
    wheelResize.observe(picker);
    reduce.addEventListener('change',queueWheelPaint);

  }
  if (arena.selectedMap.layers) {
    document.getElementById('bbArenaEffectsLabel').textContent = 'Atmosphere effects';
  } else if (arena.selectedMap.id !== 'ironveil') {
    steam.closest('label').hidden = true;
  }
  const steamKey = 'steam';
  let artReady = false;
  let artRequested = false;
  let battleArtFailed = false;
  let field;

  const qaLink = launcher.querySelector('[data-ironveil-qa]');
  const { qa, unified } = window.BlazingPreview;
  const route = '#battlefields';
  function closePicker() {
    if (location.hash === route) history.replaceState(null, '', location.pathname + location.search);
    sync();
  }
  if (unified) {
    window.BlazingArenaLauncher = Object.freeze({open() { location.hash = route; sync(); }});
    window.addEventListener('hashchange', sync);
    qaLink.remove();
  }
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

  if (qa && !unified) {
    qaLink.href = 'ironveil-layered.html';
    qaLink.textContent = 'Exit QA mode';
  }
  const menu = document.createElement('a');
  menu.href = unified ? '/' : qa ? 'widescreen-qa.html' : 'widescreen.html';
  menu.textContent = unified ? 'Main menu' : qa ? 'Full-game QA menu' : 'Main menu';
  menu.className = qa ? 'bb-arena-qa-menu' : 'bb-arena-menu';
  if (unified) launcher.querySelector('.bb-ironveil-panel').append(menu);
  else qaLink.before(menu);
  if (unified) menu.addEventListener('click', event => { event.preventDefault(); closePicker(); });
  if (qa) {
    const edit = launcher.querySelector('[data-ironveil-team]');
    edit.hidden = false;
    edit.addEventListener('click', () => {
      if (unified) closePicker();
      window.showTeamScreen();
    });
  }

  steam.checked = localStorage.getItem(steamKey) !== 'off';
  window.BlazingIronveil.setAtmosphere(steam.checked);
  steam.addEventListener('change', () => {
    window.BlazingIronveil.setAtmosphere(steam.checked);
    localStorage.setItem(steamKey, steam.checked ? 'on' : 'off');
  });

  function fitViewport() {
    const root=document.documentElement;
    const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
    const visible=viewport?.scale===1?viewport:null;
    const w=standalone?Math.max(window.innerWidth,root.clientWidth,visible?.width||0):visible?.width||window.innerWidth;
    const h=standalone?Math.max(window.innerHeight,root.clientHeight,visible?.height||0):visible?.height||window.innerHeight;
    root.style.setProperty('--bb-ironveil-viewport-width',Math.ceil(w)+'px');
    root.style.setProperty('--bb-ironveil-viewport-height',Math.ceil(h)+'px');
  }

  const resize = new ResizeObserver(([{ contentRect }]) => {
    window.BlazingIronveil.measure(field, contentRect);
    battle.style.setProperty('--bb-ironveil-field-height', contentRect.height + 'px');
  });
  function sync() {
    const wasHidden = launcher.hidden;
    launcher.hidden = (unified && location.hash !== route) || battle.classList.contains('active') || team.style.display === 'block';
    if (!launcher.hidden && !artRequested) {
      artRequested = true;
      arena.ready.catch(() => {
        status.textContent = 'Battlefield art failed to load. Reload to retry.';
      });
    }
    if (unified && wasHidden && !launcher.hidden) {
      centerSelection?.();
      window.BlazingCombatPresentation.warmTeam(window.getActiveTeam());
    }
    const pending=floating&&focusedMap.id!==arena.selectedMap.id;
    start.disabled=mapNavigating||!landscape.matches||(!pending&&(!artReady||!window.BlazingBattleEntry?.startRoad));
    if(!battleArtFailed)start.textContent=pending?'Load '+focusedMap.title:(unified?'Start battle':'Start test battle');
    if (!field) {
      field = document.getElementById('bbBattleField');
      if (field) resize.observe(field);
    }
  }

  window.addEventListener('bb:arena-assets-failed', () => {
    battleArtFailed = true;
    status.textContent = 'Required battle art failed to load. Reload to retry this battlefield.';
    start.textContent = 'Reload to retry';
    if (unified) window.BlazingArenaLauncher.open();
    sync();
  });
  start.addEventListener('click', () => {
    if (start.disabled) return;
    if(floating&&focusedMap.id!==arena.selectedMap.id){selectMap(focusedMap);return;}
    if (battleArtFailed) location.reload();
    else if (unified) { closePicker(); window.BlazingBattleEntry.startArena(); }
    else window.BlazingBattleEntry.startRoad();
  });
  const observer = new MutationObserver(sync);
  observer.observe(battle, { attributes: true, attributeFilter: ['class'] });
  observer.observe(team, { attributes: true, attributeFilter: ['style', 'class'] });
  let fitTimer;
  function refreshViewport(){
    fitViewport(); requestAnimationFrame(fitViewport);
    clearTimeout(fitTimer);fitTimer=setTimeout(fitViewport,300);
  }
  landscape.addEventListener('change',()=>{refreshViewport();sync()});
  window.addEventListener('orientationchange',refreshViewport);
  window.addEventListener('pageshow',refreshViewport);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshViewport()});
  window.addEventListener('resize', fitViewport, { passive: true });
  viewport?.addEventListener('resize', fitViewport, { passive: true });
  document.addEventListener('fullscreenchange', refreshViewport);
  fitViewport();
  window.addEventListener('load', sync, { once: true });
  window.addEventListener('bb:arena-art-ready', ({detail:mode}) => {
    const { masterURL, flatURL } = window.BlazingIronveil;
    if (flatURL) {
      battle.style.setProperty('--bb-flat-arena-plate', `url("${flatURL}")`);
      if(focusedMap.id===arena.selectedMap.id)launcher.style.setProperty('--bb-arena-launcher-art', `url("${flatURL}")`);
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
  }, {once:true});
  sync();
})();


