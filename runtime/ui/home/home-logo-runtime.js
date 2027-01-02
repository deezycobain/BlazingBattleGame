(()=>{
'use strict';
const SHELL_ID='bbHomeApproved';
const STYLE_ID='bb-main-logo-style';
const SLOT_CLASS='bb-main-logo-slot';
const ART=Object.freeze({
  logo:'assets/ui/home/branding/blazing-battle-logo-v2.png',
  wallpaper:'assets/ui/home/backgrounds/home-wallpaper-v2.png',
  battle:'assets/ui/home/navigation/battle.png',
  summon:'assets/ui/home/navigation/summon-scroll-v2.png',
  units:'assets/ui/home/navigation/units.png',
  forge:'assets/ui/home/navigation/forge-scroll-v2.png'
});
const LOGO=ART.logo;
const WIDE_WALLPAPER='assets/ui/home/backgrounds/obsidian-ember-sanctuary.webp';
const WIDE_LOGO='assets/ui/home/branding/blazing-battle-obsidian-ember.png';
function syncWideBrand(slot){
  if(!slot.querySelector('.bb-cinematic-wordmark')){
    slot.innerHTML='<img class="bb-cinematic-wordmark" src="'+WIDE_LOGO+'" alt="Blazing Battle" draggable="false">';
    slot.setAttribute('role','img');
  }
  const rootStyle=document.documentElement.style;
  const wallpaper='url("'+new URL(WIDE_WALLPAPER,document.baseURI).href+'")';
  if(rootStyle.getPropertyValue('--bb-home-wallpaper')!==wallpaper)rootStyle.setProperty('--bb-home-wallpaper',wallpaper);
  const menu=document.getElementById('menuScreen');
  if(menu&&!menu.querySelector('.bb-ember-scene')){
    const scene=document.createElement('div');
    scene.className='bb-ember-scene';
    scene.setAttribute('aria-hidden','true');
    const layer=(cls,name)=>'<i class="'+cls+'"'+(name?' style="--texture:url(assets/ui/home/atmosphere/'+name+')"':'')+'></i>';
    scene.innerHTML=layer('bb-ember-bloom')+
      layer('bb-ember-mist bb-ember-mist-a')+
      layer('bb-ember-mist bb-ember-mist-b')+
      layer('bb-ember-ripple bb-ember-ripple-a')+
      layer('bb-ember-ripple bb-ember-ripple-b')+
      layer('bb-ember-branch bb-ember-left','maple-left.webp')+
      layer('bb-ember-branch bb-ember-right','maple-right.webp')+
      Array.from({length:6},(_,i)=>layer('bb-ember-leaf bb-ember-leaf-'+i,'leaf-0'+(i+1)+'.png')).join('')+
      Array.from({length:8},(_,i)=>layer('bb-ember-spark bb-ember-spark-'+i)).join('');
    menu.prepend(scene);
  }
}
document.addEventListener('visibilitychange',()=>{
  document.documentElement.toggleAttribute('data-bb-menu-paused',document.hidden);
});

function ensureStyle(){
  if(document.getElementById(STYLE_ID))return;
  const style=document.createElement('style');
  style.id=STYLE_ID;
  style.textContent=`
html body #menuScreen.bb-home-theme.bb-home-v4:before{
  background-image:linear-gradient(180deg,rgba(10,8,13,.03) 0%,rgba(10,8,13,.02) 44%,rgba(9,7,12,.28) 72%,rgba(7,6,10,.72) 100%),url("${ART.wallpaper}")!important;
  background-size:cover!important;background-repeat:no-repeat!important;background-position:center 45%!important;
  filter:saturate(1.06) contrast(1.03)!important;
}
#${SHELL_ID} .bb-home-v4-brand,
#menuScreen.bb-home-theme .bb-home-title,
#menuScreen.bb-home-theme .bb-home-kicker{display:none!important}
#${SHELL_ID} .${SLOT_CLASS}{
  position:absolute;z-index:9;left:50%;top:clamp(64px,9.5vh,92px);
  width:min(68vw,620px);height:min(31vh,285px);transform:translateX(-50%);
  display:grid;place-items:center;pointer-events:none;isolation:isolate;
  filter:drop-shadow(0 13px 18px rgba(0,0,0,.34));
}
#${SHELL_ID} .${SLOT_CLASS}:before{
  content:'';position:absolute;z-index:-1;left:50%;top:50%;width:116%;height:86%;
  transform:translate(-50%,-50%) rotate(-1deg);
  background:radial-gradient(ellipse at center,rgba(235,218,177,.78) 0 30%,rgba(225,202,157,.48) 48%,rgba(42,28,28,.16) 66%,transparent 76%);
  filter:blur(10px);opacity:.86;pointer-events:none;
}
#${SHELL_ID} .${SLOT_CLASS} img{
  display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;
  image-rendering:auto;-webkit-user-drag:none;user-select:none;
}
#${SHELL_ID} .bb-home-v4-nav[data-nav] img{image-rendering:auto!important;-webkit-user-drag:none;user-select:none}
@media(max-width:620px){
  html body #menuScreen.bb-home-theme.bb-home-v4:before{background-position:center 43%!important}
  #${SHELL_ID} .${SLOT_CLASS}{top:max(62px,calc(env(safe-area-inset-top) + 55px));width:min(76vw,390px);height:min(24vh,190px)}
  #${SHELL_ID} .${SLOT_CLASS}:before{width:122%;height:92%}
}
@media(max-height:700px){
  #${SHELL_ID} .${SLOT_CLASS}{top:max(57px,calc(env(safe-area-inset-top) + 50px));height:min(22vh,165px);width:min(62vw,470px)}
}
`;
  document.head.appendChild(style);
}

function syncNav(shell){
  const map={battle:ART.battle,summon:ART.summon,units:ART.units,forge:ART.forge};
  shell.querySelectorAll('.bb-home-v4-nav[data-nav]').forEach(btn=>{
    const src=map[btn.dataset.nav];
    const img=btn.querySelector('img');
    if(!src||!img)return;
    if(img.getAttribute('src')!==src)img.setAttribute('src',src);
    if(img.getAttribute('alt')!=='')img.setAttribute('alt','');
    if(img.getAttribute('draggable')!=='false')img.setAttribute('draggable','false');
  });
}

function install(){
  ensureStyle();
  const shell=document.getElementById(SHELL_ID);
  if(!shell)return false;
  const wide=document.documentElement.hasAttribute('data-bb-v09-shell');
  let slot=shell.querySelector('.'+SLOT_CLASS);
  if(!slot){
    slot=document.createElement('div');
    slot.className=SLOT_CLASS;
    slot.setAttribute('aria-label','Blazing Battle');
    if(!wide)slot.innerHTML=`<img src="${LOGO}" alt="Blazing Battle" draggable="false">`;
    shell.appendChild(slot);
  }
  if(wide)syncWideBrand(slot);
  else {
    const img=slot.querySelector('img');
    if(img&&img.getAttribute('src')!==LOGO)img.setAttribute('src',LOGO);
  }
  syncNav(shell);
  const branding=wide?'obsidian-ember-v102':'scroll-v2';
  if(shell.dataset.bbMainLogo!==branding)shell.dataset.bbMainLogo=branding;
  if(shell.dataset.bbMainMenuArt!=='scroll-v2')shell.dataset.bbMainMenuArt='scroll-v2';
  return true;
}

let queued=false;
const queue=()=>{
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{
    queued=false;
    if(document.documentElement.hasAttribute('data-bb-v09-shell')&&document.getElementById('menuScreen')?.style.display==='none')return;
    install();
  });
};
function start(){
  queue();
  const menu=document.getElementById('menuScreen');
  if(document.documentElement.hasAttribute('data-bb-v09-shell')&&menu){
    // The widescreen menu is a persistent DOM root. Do not wake the branding
    // installer for battle HUD mutations, summon reveals or unrelated screens.
    new MutationObserver(records=>{
      if(menu.style.display==='none')return;
      if(records.some(record=>record.type==='childList'||record.target===menu))queue();
    }).observe(menu,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
  }else{
    // Preserve the existing portrait/legacy installation lifecycle.
    new MutationObserver(queue).observe(document.documentElement,{childList:true,subtree:true});
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
window.BlazingMainLogo={install,syncNav,asset:LOGO,art:ART};
})();
