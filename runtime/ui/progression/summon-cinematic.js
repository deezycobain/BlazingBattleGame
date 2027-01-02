(()=>{
'use strict';

const VERSION='6.18.0-treasury-collection';
const PORTAL_ROOT='assets/vfx/summon/portal-reveal';
const ITACHI_ROOT='assets/vfx/summon/legendary-itachi';
const ITACHI_CARD_ART_SRC='assets/characters/itachi/art/itachi_full_art.png';
const CARD_BACK_SRC='assets/ui/summon/reveal/summon_reveal_card_back.png';
const CARD_FRONT_FRAME_SRC='assets/ui/summon/reveal/summon_reveal_card_front_frame.png';
const ITACHI_STYLE_SRC='runtime/ui/progression/legendary-itachi-summon.css';
const TREASURY_STYLE_SRC='runtime/ui/progression/treasury-collection-summon.css';
const TREASURY_ROOT='assets/summons/treasury_collection/animation';
const TREASURY_VFX=Object.freeze({seal:`${TREASURY_ROOT}/treasury_seal_charge_atlas.png`,flip:`${TREASURY_ROOT}/treasury_blank_card_flip_atlas.png`,reveal:`${TREASURY_ROOT}/treasury_blank_final_reveal_atlas.png`,experimental:`${TREASURY_ROOT}/treasury_reveal_fx_experimental_atlas.png`});
const VFX=Object.freeze({
 portal:`${PORTAL_ROOT}/summon_portal_base.webp`,
 ornateRing:`${PORTAL_ROOT}/ring_ornate_cloud.webp`,
 outerRing:`${PORTAL_ROOT}/ring_outer_navy_gold.webp`,
 energyRing:`${PORTAL_ROOT}/ring_energy_gold.webp`,
 chargeImpact:`${PORTAL_ROOT}/reveal_impact_burst.webp`,
 motionCards:`${PORTAL_ROOT}/flip_motion_cards.webp`,
 shadowAfterimage:`${PORTAL_ROOT}/flip_shadow_afterimage.webp`,
 flipFrameBlue:`${PORTAL_ROOT}/flip_frame_blue_white.webp`,
 flipFrameCrimson:`${PORTAL_ROOT}/flip_frame_crimson_gold.webp`,
 flipSlash:`${PORTAL_ROOT}/flip_crimson_gold_slash.webp`,
 resolveImpact:`${PORTAL_ROOT}/flip_impact_burst.webp`,
 resolveFlash:`${PORTAL_ROOT}/flip_reveal_starburst.webp`,
 resolveParticles:`${PORTAL_ROOT}/flip_particles_gold_crimson.webp`
});
const ITACHI_VFX=Object.freeze({
 environment:`${ITACHI_ROOT}/itachi_environment_lotus_clouds.webp`,
 flame:`${ITACHI_ROOT}/itachi_ring_flame_halo.webp`,
 outer:`${ITACHI_ROOT}/itachi_ring_outer_compass.webp`,
 middle:`${ITACHI_ROOT}/itachi_ring_middle_enamel.webp`,
 inner:`${ITACHI_ROOT}/itachi_ring_inner_aperture.webp`,
 shadowLotus:`${ITACHI_ROOT}/itachi_fx_shadow_lotus.webp`,
 silhouette:`${ITACHI_ROOT}/itachi_silhouette.webp`,
 ravenBurst:`${ITACHI_ROOT}/itachi_fx_raven_burst.webp`,
 featherVortex:`${ITACHI_ROOT}/itachi_fx_feather_vortex.webp`,
 reveal:`${ITACHI_ROOT}/itachi_reveal.webp`,
 flash:`${ITACHI_ROOT}/itachi_fx_legendary_flash.webp`
});
const PRESENTATION_META=Object.freeze({
 crimson:{className:'ASSASSIN',origin:'BLAZING BATTLE',element:'Fire'},subzero:{className:'CONTROL',origin:'MORTAL KOMBAT',element:'Water',subtype:'Ice'},lebee:{className:'CASTER',origin:'BLAZING BATTLE',element:'Light'},senku:{className:'TACTICIAN',origin:'DR. STONE',element:'Nature'},tyler:{className:'BRUISER',origin:'BLAZING BATTLE',element:'Earth'},itachi:{className:'CONTROL',origin:'NARUTO',element:'Fire'},
 kakashi:{className:'TACTICIAN',origin:'NARUTO',element:'Lightning'},obito:{className:'BRUISER',origin:'NARUTO',element:'Fire'},jiraiya:{className:'BRAWLER',origin:'NARUTO',element:'Fire'},sasuke:{className:'DUELIST',origin:'NARUTO',element:'Lightning'},pain:{className:'CONTROL',origin:'NARUTO',element:'Dark'},scorpion:{className:'ASSASSIN',origin:'MORTAL KOMBAT',element:'Fire'},rock_lee:{className:'BRAWLER',origin:'NARUTO',element:'Wind'},mashle:{className:'BRAWLER',origin:'MASHLE',element:'Earth'},jackie_chan:{className:'COUNTER',origin:'DRUNKEN MASTER',element:'Wind'},gabimaru:{className:'ASSASSIN',origin:"HELL'S PARADISE",element:'Fire'},killua:{className:'ASSASSIN',origin:'HUNTER X HUNTER',element:'Lightning'},zabuza:{className:'BRUISER',origin:'NARUTO',element:'Water'},
 madara_uchiha:{className:'LEGEND',origin:'TREASURY COLLECTION I',element:'Fire'},hashirama_senju:{className:'LEGEND',origin:'TREASURY COLLECTION I',element:'Nature'},tsunade:{className:'LEGEND',origin:'TREASURY COLLECTION I',element:'Earth'},minato_namikaze:{className:'LEGEND',origin:'TREASURY COLLECTION I',element:'Lightning'}
});
const ELEMENT_SVG=Object.freeze({
 fire:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M34 5c4 13-8 15-4 27 2-7 8-9 10-16 10 9 14 20 8 31-4 8-11 12-20 12C15 59 7 50 8 39c1-11 9-18 18-28-1 11 3 13 8 17 1-8-2-13 0-23Z"/></svg>',
 nature:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M54 9C30 10 13 21 11 40c-1 9 5 15 14 15 19-1 29-18 29-46ZM18 49c7-11 16-19 29-29-9 12-17 21-29 29Z"/></svg>',
 earth:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m13 45 7-25 18-9 14 15-5 27H21L13 45Zm14-22-5 18 10 6 9-8 3-11-9-8-8 3Z"/></svg>',
 lightning:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M37 4 13 36h17l-5 24 26-35H34L37 4Z"/></svg>',
 water:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5C25 17 14 29 14 41a18 18 0 0 0 36 0C50 29 39 17 32 5Zm0 44c-7 0-11-5-11-11 0-4 4-10 11-20 7 10 11 16 11 20 0 6-4 11-11 11Z"/></svg>',
 wind:'<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M8 23h31c10 0 10-13 1-13-5 0-7 3-8 6M8 34h43c8 0 8 12 0 12-5 0-7-3-8-6M8 45h23"/></svg>',
 light:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m32 4 6 19 18-7-11 16 15 10-20-1-1 19-7-18-15 12 8-18-20-3 19-7L15 9l15 13 2-18Z"/></svg>',
 dark:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M49 46A24 24 0 1 1 40 8a19 19 0 1 0 9 38Z"/></svg>'
});
function resolveUnitMeta(pull){
 const norm=v=>String(v||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'');
 const registry=Object.values(window.BLAZING_UNIT_DATA||{}),wanted=norm(pull?.id||pull?.name||pull?.fighter),unit=registry.find(item=>norm(item?.id)===wanted||norm(item?.display_name)===wanted)||null,id=unit?.id||wanted,base=PRESENTATION_META[id]||{};
 const rawElement=String(unit?.element||base.element||'').trim(),element=(rawElement.toLowerCase()==='ice'?'Water':rawElement)||base.element||'Earth',subtype=rawElement.toLowerCase()==='ice'?'Ice':(unit?.element_subtype||base.subtype||'');
 const archetype=String(unit?.class||unit?.combat_class||base.className||unit?.archetype||'Fighter').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 return {id,element,subtype,className:String(base.className||archetype).toUpperCase(),origin:String(unit?.origin||base.origin||'BLAZING BATTLE').toUpperCase()};
}
const TIMELINES=Object.freeze({
 resonance:Object.freeze({portal:0,circleSlow:520,circleFast:980,cardEnter:1500,flip:2020,resolve:2670,done:3660}),
 new:Object.freeze({portal:0,circleSlow:520,circleFast:980,cardEnter:1500,flip:2020,resolve:2670,done:3660}),
 shiny:Object.freeze({portal:0,circleSlow:520,circleFast:980,cardEnter:1500,flip:2020,resolve:2670,done:3660}),
 itachi:Object.freeze({ignite:0,rings:420,orbit:980,stop:2580,silhouette:2980,reveal:3860,settle:4420,handoff:5200})
});
const REDUCED_MOTION=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
let cinematicRun=0;
let timelineTimers=[];
let blackoutCleanupTimer=0;

function revealKind(pull){if(isItachiLegendary(pull))return 'itachi';if(isTreasuryPull(pull))return 'treasury';if(pull?.shinyUnlock)return 'shiny';if(pull?.isNew)return 'new';return 'resonance'}
function isItachiLegendary(pull){const special=String(pull?.specialReveal||'').toLowerCase(),id=String(pull?.id||'').toLowerCase(),name=String(pull?.name||pull?.fighter||'').toLowerCase(),rarity=String(pull?.rarity||'').toLowerCase();return special==='legendary-itachi'||((id==='itachi'||name==='itachi'||name.includes('itachi'))&&rarity==='legendary')}
function isTreasuryPull(pull){return String(pull?.specialReveal||'').toLowerCase()==='treasury'||String(pull?.collection||'').toLowerCase()==='treasury'}
function sceneNode(){return document.getElementById('pullScene')||document.querySelector('#summonPullScreen .pullScene')}
function img(src,className,alt=''){const node=document.createElement('img');node.src=src||'';node.className=className;node.alt=alt;node.decoding='async';node.loading='eager';node.fetchPriority='high';node.draggable=false;node.addEventListener('error',()=>node.classList.add('bb-vfx-missing'));return node}
function clearTimeline(){timelineTimers.forEach(clearTimeout);timelineTimers=[]}
function schedule(scene,run,delay,fn){const timer=setTimeout(()=>{if(Number(scene.dataset.bbRevealRun)!==run)return;fn()},delay);timelineTimers.push(timer)}
function setStage(scene,stage){scene.dataset.bbRevealStage=stage}
function setItachiStage(scene,stage){scene.dataset.bbItachiStage=stage}
function paintedFrame(){return new Promise(resolve=>{const timer=setTimeout(resolve,240);requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);resolve()}))})}
function ensureItachiStyles(){if(document.querySelector('link[data-bb-itachi-summon]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href=ITACHI_STYLE_SRC+'?v='+VERSION;link.dataset.bbItachiSummon='1';document.head.append(link)}
function ensureTreasuryStyles(){if(document.querySelector('link[data-bb-treasury-summon]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href=TREASURY_STYLE_SRC+'?v='+VERSION;link.dataset.bbTreasurySummon='1';document.head.append(link)}
function ensureItachiBlackout(){const screen=document.getElementById('summonPullScreen');if(!screen)return null;let layer=screen.querySelector(':scope > .bb-itachi-blackout');if(!layer){layer=document.createElement('div');layer.className='bb-itachi-blackout';layer.setAttribute('aria-hidden','true');screen.append(layer)}return layer}
function activateItachiBlackout(){clearTimeout(blackoutCleanupTimer);const screen=document.getElementById('summonPullScreen'),layer=ensureItachiBlackout();screen?.classList.remove('bb-itachi-blackout-exiting');screen?.classList.add('bb-itachi-blackout-active');if(layer){layer.classList.remove('bb-exit','bb-active');void layer.offsetWidth;layer.classList.add('bb-active')}}
function fadeOutItachiBlackout(){clearTimeout(blackoutCleanupTimer);const screen=document.getElementById('summonPullScreen'),layer=screen?.querySelector(':scope > .bb-itachi-blackout');if(!screen||!layer)return;screen.classList.remove('bb-itachi-blackout-active');screen.classList.add('bb-itachi-blackout-exiting');layer.classList.remove('bb-active');void layer.offsetWidth;layer.classList.add('bb-exit');blackoutCleanupTimer=setTimeout(()=>{layer.classList.remove('bb-exit');screen.classList.remove('bb-itachi-blackout-exiting')},760)}
function deactivateItachiBlackout(){clearTimeout(blackoutCleanupTimer);const screen=document.getElementById('summonPullScreen'),layer=screen?.querySelector(':scope > .bb-itachi-blackout');layer?.classList.remove('bb-active','bb-exit');screen?.classList.remove('bb-itachi-blackout-active','bb-itachi-blackout-exiting')}
async function decodeImages(images){await Promise.all(images.map(async node=>{if(!node.complete)await new Promise(resolve=>{let timer;const finish=()=>{clearTimeout(timer);node.removeEventListener('load',finish);node.removeEventListener('error',finish);resolve()};node.addEventListener('load',finish);node.addEventListener('error',finish);timer=setTimeout(finish,5000);if(node.complete)finish()});if(node.naturalWidth&&node.decode)await Promise.race([node.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,240))])}));await paintedFrame()}
function cardImages(refs){
 return [...refs.flipper.querySelectorAll('.bb-card-back-art,.bb-card-front-frame,.summonedTradingCard')];
}
async function prepareVfx(refs){
 const images=[refs.portalFx,refs.chargeFx,refs.cardFx].flatMap(layer=>[...layer.querySelectorAll('img')]);
 await decodeImages([...cardImages(refs),...images]);
}
async function prepareTreasuryVfx(refs){await decodeImages([...cardImages(refs),...refs.treasuryFx.querySelectorAll('img')])}
async function prepareItachiVfx(refs){const images=[...refs.itachiFx.querySelectorAll('img')];await decodeImages([...cardImages(refs),...images]);const reveal=refs.itachiFx.querySelector('.bb-itachi-reveal'),ring=refs.itachiFx.querySelector('.bb-itachi-ring-outer');return !!(reveal&&!reveal.classList.contains('bb-vfx-missing')&&reveal.naturalWidth&&ring&&!ring.classList.contains('bb-vfx-missing')&&ring.naturalWidth)}
async function waitForPortalAnimation(refs){void refs.portalFx.offsetWidth;const animation=refs.portalFx.querySelector('.bb-summon-portal')?.getAnimations?.()[0];if(!animation?.ready){await paintedFrame();return}await Promise.race([animation.ready.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,240))])}
function ensureCardLabels(front){let name=front.querySelector('.bb-card-nameplate');if(!name){name=document.createElement('div');name.className='bb-card-nameplate';name.setAttribute('aria-hidden','true');front.append(name)}let rarity=front.querySelector('.bb-card-rarityplate');if(!rarity){rarity=document.createElement('div');rarity.className='bb-card-rarityplate';rarity.setAttribute('aria-hidden','true');front.append(rarity)}let element=front.querySelector('.bb-card-elementplate');if(!element){element=document.createElement('div');element.className='bb-card-elementplate';front.append(element)}let unitClass=front.querySelector('.bb-card-classplate');if(!unitClass){unitClass=document.createElement('div');unitClass.className='bb-card-classplate';front.append(unitClass)}let origin=front.querySelector('.bb-card-originplate');if(!origin){origin=document.createElement('div');origin.className='bb-card-originplate';front.append(origin)}return {name,rarity,element,unitClass,origin}}
function buildPortalFx(wrap){let fx=wrap.querySelector('.bb-portal-stage-vfx');if(fx?.dataset.bbVfxVersion===VERSION)return fx;fx?.remove();fx=document.createElement('div');fx.className='bb-portal-stage-vfx';fx.dataset.bbVfxVersion=VERSION;fx.setAttribute('aria-hidden','true');fx.append(img(VFX.portal,'bb-summon-portal'),img(VFX.ornateRing,'bb-portal-ring bb-portal-ring-ornate'));wrap.append(fx);return fx}
function buildChargeFx(wrap){let fx=wrap.querySelector('.bb-portal-charge-vfx');if(fx?.dataset.bbVfxVersion===VERSION)return fx;fx?.remove();fx=document.createElement('div');fx.className='bb-portal-charge-vfx';fx.dataset.bbVfxVersion=VERSION;fx.setAttribute('aria-hidden','true');fx.append(img(VFX.outerRing,'bb-portal-ring bb-portal-ring-outer'),img(VFX.energyRing,'bb-portal-ring bb-portal-ring-energy'),img(VFX.chargeImpact,'bb-charge-impact'),img(VFX.motionCards,'bb-flip-motion-cards'),img(VFX.shadowAfterimage,'bb-flip-shadow-afterimage'),img(VFX.resolveImpact,'bb-resolve-impact'),img(VFX.resolveFlash,'bb-portal-resolve-flash'));wrap.append(fx);return fx}
function buildCardFx(wrap){let fx=wrap.querySelector('.bb-card-stage-vfx');if(fx?.dataset.bbVfxVersion===VERSION)return fx;fx?.remove();fx=document.createElement('div');fx.className='bb-card-stage-vfx';fx.dataset.bbVfxVersion=VERSION;fx.setAttribute('aria-hidden','true');fx.append(img(VFX.flipFrameCrimson,'bb-flip-energy-frame'),img(VFX.flipSlash,'bb-flip-slash'),img(VFX.resolveParticles,'bb-resolve-particles'));wrap.append(fx);return fx}
function buildItachiFx(wrap){let fx=wrap.querySelector('.bb-itachi-stage-vfx');if(fx?.dataset.bbVfxVersion===VERSION)return fx;fx?.remove();fx=document.createElement('div');fx.className='bb-itachi-stage-vfx';fx.dataset.bbVfxVersion=VERSION;fx.setAttribute('aria-hidden','true');const entries=[['environment','bb-itachi-environment'],['flame','bb-itachi-ring bb-itachi-ring-flame'],['outer','bb-itachi-ring bb-itachi-ring-outer'],['middle','bb-itachi-ring bb-itachi-ring-middle'],['inner','bb-itachi-ring bb-itachi-ring-inner'],['shadowLotus','bb-itachi-shadow-lotus'],['silhouette','bb-itachi-character bb-itachi-silhouette'],['ravenBurst','bb-itachi-raven-burst'],['featherVortex','bb-itachi-feather-vortex'],['reveal','bb-itachi-character bb-itachi-reveal'],['flash','bb-itachi-flash']];const ringKeys=new Set(['flame','outer','middle','inner']);for(const [key,className] of entries){const node=img(ITACHI_VFX[key],className);if(ringKeys.has(key)){const shell=document.createElement('div');shell.className=`bb-itachi-ring-shell bb-itachi-ring-shell-${key}`;shell.append(node);fx.append(shell)}else fx.append(node)}wrap.append(fx);return fx}
function buildTreasuryFx(wrap){let fx=wrap.querySelector('.bb-treasury-stage-vfx');if(fx?.dataset.bbVfxVersion===VERSION)return fx;fx?.remove();fx=document.createElement('div');fx.className='bb-treasury-stage-vfx';fx.dataset.bbVfxVersion=VERSION;fx.setAttribute('aria-hidden','true');for(const [key,className] of [['seal','bb-treasury-seal'],['flip','bb-treasury-flip'],['experimental','bb-treasury-experimental'],['reveal','bb-treasury-reveal']]){const layer=document.createElement('i');layer.className=className;layer.style.backgroundImage=`url(${TREASURY_VFX[key]})`;fx.append(layer);const preload=img(TREASURY_VFX[key],'bb-treasury-preload','');preload.hidden=true;fx.append(preload)}wrap.append(fx);return fx}
function ensurePhysicalCard(){const wrap=document.getElementById('pullCardWrap'),scene=sceneNode();if(!wrap||!scene)return null;let flipper=wrap.querySelector('.bb-card-flipper'),front,back;if(!flipper){front=wrap.querySelector('.showcaseCard.pullHoloCard');if(!front)return null;flipper=document.createElement('div');flipper.className='bb-card-flipper';back=document.createElement('div');back.className='bb-card-face bb-card-back';const backArt=img(CARD_BACK_SRC,'bb-card-back-art','Blazing Battle card back'),fallback=document.createElement('div');fallback.className='bb-card-back-fallback';backArt.addEventListener('load',()=>back.classList.add('bb-card-back-loaded'),{once:true});backArt.addEventListener('error',()=>{backArt.hidden=true;back.classList.add('bb-card-back-fallback-only')},{once:true});back.append(backArt,fallback);front.classList.add('bb-card-face','bb-card-front');front.before(flipper);flipper.append(back,front);const frame=img(CARD_FRONT_FRAME_SRC,'bb-card-front-frame','');frame.hidden=true;frame.addEventListener('load',()=>{frame.hidden=false;front.classList.add('bb-has-card-frame')},{once:true});frame.addEventListener('error',()=>frame.remove(),{once:true});front.append(frame)}else{front=flipper.querySelector('.bb-card-front');back=flipper.querySelector('.bb-card-back')}const labels=front?ensureCardLabels(front):{};return {wrap,scene,flipper,front,back,...labels}}
function mountPortalEffects(refs,kind){
 refs.portalFx=buildPortalFx(refs.wrap);
 refs.chargeFx=buildChargeFx(refs.wrap);
 refs.cardFx=buildCardFx(refs.wrap);
 for(const layer of [refs.portalFx,refs.chargeFx,refs.cardFx])layer.dataset.bbRevealKind=kind;
 const flipFrame=refs.cardFx.querySelector('.bb-flip-energy-frame');
 const frameSrc=kind==='new'?VFX.flipFrameBlue:VFX.flipFrameCrimson;
 if(!flipFrame.src.endsWith(frameSrc))flipFrame.src=frameSrc;
}
function warmSummonLobby(){
 const refs=ensurePhysicalCard();
 if(refs)mountPortalEffects(refs,'resonance');
}
function warmSelectedBanner(event){
 const banner=event.target.closest('.bb-banner-tab')?.dataset.banner;
 if(banner!=='treasury'&&banner!=='itachi')return;
 const refs=ensurePhysicalCard();
 if(!refs)return;
 if(banner==='treasury')buildTreasuryFx(refs.wrap);
 else buildItachiFx(refs.wrap);
}
function syncCardLabels(refs,pull){const fighterName=String(pull?.name||pull?.fighter||pull?.id||'').trim(),meta=resolveUnitMeta(pull);if(refs.name)refs.name.textContent=fighterName.toUpperCase();if(refs.rarity){const rarity=String(pull?.rarity||'rare').toLowerCase();refs.rarity.textContent=rarity==='legendary'?'LEGENDARY':rarity==='super'?'SUPER RARE':rarity.toUpperCase()}if(refs.element){const key=String(meta.element||'earth').toLowerCase();refs.element.dataset.element=key;refs.element.dataset.subtype=String(meta.subtype||'').toLowerCase();refs.element.innerHTML=ELEMENT_SVG[key]||ELEMENT_SVG.earth;refs.element.setAttribute('aria-label',meta.subtype?`${meta.subtype} / ${meta.element} element`:`${meta.element} element`)}if(refs.unitClass)refs.unitClass.textContent=meta.className;if(refs.origin)refs.origin.textContent=meta.origin}
function finishReveal(scene,message,finalMessage){setStage(scene,'done');if(message){const status=message.dataset.bbFinalMessage||finalMessage;message.textContent=status;if(document.documentElement.hasAttribute('data-bb-v09-shell')){const rarity=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('span');rarity.className='bb-reveal-rarity';rarity.textContent=message.dataset.bbRevealRarity||'';name.className='bb-reveal-name';name.textContent=message.dataset.bbRevealTitle||'';detail.className='bb-reveal-status';detail.textContent=status;message.replaceChildren(rarity,name,detail)}}scene.classList.remove('bb-cinematic-running','bb-cinematic-preparing','bb-itachi-running')}
async function startGenericRevealTimeline(refs,pull,run){const {scene}=refs,kind=revealKind(pull)==='itachi'?'new':revealKind(pull),timeline=TIMELINES[kind]||TIMELINES.resonance;if(!isTreasuryPull(pull))scene.removeAttribute('data-bb-special-reveal');scene.removeAttribute('data-bb-itachi-stage');const message=document.getElementById('pullMessage'),finalMessage=pull.shinyUnlock?'SHINY AWAKENING!':pull.isNew?'NEW FIGHTER!':pull.progress||'RESONANCE';if(message){message.dataset.bbFinalMessage=finalMessage;message.textContent=''}if(REDUCED_MOTION){await decodeImages(cardImages(refs));if(Number(scene.dataset.bbRevealRun)!==run)return;scene.classList.remove('bb-cinematic-preparing');scene.classList.add('bb-cinematic-running');schedule(scene,run,40,()=>setStage(scene,'resolve'));schedule(scene,run,90,()=>finishReveal(scene,message,finalMessage));return}if(isTreasuryPull(pull)){
 refs.treasuryFx=buildTreasuryFx(refs.wrap);
 refs.treasuryFx.dataset.bbRevealKind='treasury';
 await prepareTreasuryVfx(refs);
}else{
 mountPortalEffects(refs,revealKind(pull));
 await prepareVfx(refs);
}if(Number(scene.dataset.bbRevealRun)!==run)return;void scene.offsetWidth;scene.classList.add('bb-cinematic-running');if(!isTreasuryPull(pull))await waitForPortalAnimation(refs);if(Number(scene.dataset.bbRevealRun)!==run)return;scene.classList.remove('bb-cinematic-preparing');setStage(scene,'portal');schedule(scene,run,timeline.circleSlow,()=>setStage(scene,'circle-slow'));schedule(scene,run,timeline.circleFast,()=>setStage(scene,'circle-fast'));schedule(scene,run,timeline.cardEnter,()=>setStage(scene,'card-enter'));schedule(scene,run,timeline.flip,()=>setStage(scene,'flip'));schedule(scene,run,timeline.resolve,()=>setStage(scene,'resolve'));schedule(scene,run,timeline.done,()=>finishReveal(scene,message,finalMessage))}
async function startItachiTimeline(refs,pull,run){const {scene}=refs,message=document.getElementById('pullMessage'),finalMessage='LEGENDARY ITACHI';if(message){message.dataset.bbFinalMessage=finalMessage;message.textContent=''}scene.dataset.bbSpecialReveal='itachi';setItachiStage(scene,'preparing');activateItachiBlackout();refs.itachiFx=buildItachiFx(refs.wrap);refs.itachiFx.dataset.bbRevealKind='itachi';const ready=await prepareItachiVfx(refs);if(Number(scene.dataset.bbRevealRun)!==run)return;if(!ready){deactivateItachiBlackout();console.warn('[Blazing Battle] Legendary Itachi VFX missing; falling back to standard reveal.');return startGenericRevealTimeline(refs,pull,run)}const art=refs.front?.querySelector('.summonedTradingCard');if(art){art.src=ITACHI_VFX.reveal;art.alt='Itachi summon art'}if(REDUCED_MOTION){scene.classList.remove('bb-cinematic-preparing');scene.classList.add('bb-cinematic-running','bb-itachi-running');setItachiStage(scene,'reveal');schedule(scene,run,180,()=>{if(art){art.src=ITACHI_CARD_ART_SRC;art.alt='Itachi card art'}setItachiStage(scene,'handoff');finishReveal(scene,message,finalMessage)});return}void scene.offsetWidth;scene.classList.remove('bb-cinematic-preparing');scene.classList.add('bb-cinematic-running','bb-itachi-running');setItachiStage(scene,'ignite');setStage(scene,'itachi');const t=TIMELINES.itachi;schedule(scene,run,t.rings,()=>setItachiStage(scene,'rings'));schedule(scene,run,t.orbit,()=>setItachiStage(scene,'orbit'));schedule(scene,run,t.stop,()=>setItachiStage(scene,'stop'));schedule(scene,run,t.silhouette,()=>setItachiStage(scene,'silhouette'));schedule(scene,run,t.reveal,()=>setItachiStage(scene,'reveal'));schedule(scene,run,t.settle,()=>setItachiStage(scene,'settle'));schedule(scene,run,t.handoff,()=>{if(art){art.src=ITACHI_CARD_ART_SRC;art.alt='Itachi card art'}setItachiStage(scene,'handoff');fadeOutItachiBlackout();finishReveal(scene,message,finalMessage)})}
async function startRevealTimeline(refs,pull,run){clearTimeline();const {scene}=refs;scene.classList.remove('bb-cinematic-running','bb-itachi-running');scene.classList.add('bb-cinematic-preparing');scene.removeAttribute('data-bb-reveal-stage');scene.removeAttribute('data-bb-special-reveal');scene.removeAttribute('data-bb-itachi-stage');if(isItachiLegendary(pull))return startItachiTimeline(refs,pull,run);if(isTreasuryPull(pull))scene.dataset.bbSpecialReveal='treasury';return startGenericRevealTimeline(refs,pull,run)}
function syncPhysicalCard(pull,index,total){const refs=ensurePhysicalCard();if(!refs||!pull)return;const {scene}=refs,kind=revealKind(pull),rarity=String(pull.rarity||'rare').toLowerCase(),run=++cinematicRun;scene.dataset.bbCinematic='v5';scene.dataset.bbRevealKind=kind;scene.dataset.bbCinematicRarity=rarity;scene.dataset.bbRevealRun=String(run);refs.wrap.dataset.bbRevealKind=kind;refs.wrap.dataset.bbRevealRun=String(run);refs.wrap.classList.toggle('bb-treasury-card',isTreasuryPull(pull));refs.wrap.style.setProperty('--bb-pull-index',String(index||0));syncCardLabels(refs,pull);const revealMessage=document.getElementById('pullMessage');if(revealMessage){revealMessage.dataset.bbRevealTitle=String(pull.name||pull.fighter||pull.id||'');revealMessage.dataset.bbRevealRarity=rarity==='super'?'SUPER RARE':rarity.toUpperCase()}const badge=document.getElementById('pullNewBadge');if(badge)badge.textContent=kind==='itachi'?'LEGENDARY':kind==='treasury'?'TREASURY':pull.shinyUnlock?'SHINY AWAKENED':pull.isNew?'NEW FIGHTER':pull.progress||'RESONANCE';const counter=document.getElementById('pullCounter')||document.querySelector('#summonPullScreen .largePullCounter');if(counter&&Number.isFinite(total)){counter.dataset.bbSequence=`${Number(index||0)+1}/${total}`;counter.dataset.bbSingle=String(total===1)}startRevealTimeline(refs,pull,run)}
function decorateResults(pulls){clearTimeline();cinematicRun+=1;deactivateItachiBlackout();const cards=[...document.querySelectorAll('#pullResultsGrid .pullCard')];cards.forEach((card,index)=>{const pull=pulls?.[index];card.style.setProperty('--bb-result-delay',`${index*38}ms`);card.style.setProperty('--bb-result-shine-delay',`${180+index*38}ms`);card.classList.toggle('bb-new-result-card',!!pull?.isNew);card.classList.toggle('bb-resonance-result-card',!!pull&&!pull.isNew&&!pull.shinyUnlock);card.classList.toggle('bb-legendary-itachi-result',isItachiLegendary(pull));card.classList.toggle('bb-treasury-card',isTreasuryPull(pull));card.dataset.bbRevealKind=pull?revealKind(pull):'resonance'});const scene=sceneNode();if(scene){scene.dataset.bbRevealRun=String(cinematicRun);scene.classList.remove('bb-cinematic-running','bb-cinematic-preparing','bb-itachi-running');scene.removeAttribute('data-bb-reveal-stage');scene.removeAttribute('data-bb-reveal-kind');scene.removeAttribute('data-bb-cinematic-rarity');scene.removeAttribute('data-bb-special-reveal');scene.removeAttribute('data-bb-itachi-stage')}}
function installTapGuard(){const tap=document.getElementById('pullTapArea');if(!tap||tap.dataset.bbCinematicGuard==='1')return;tap.dataset.bbCinematicGuard='1';tap.addEventListener('click',event=>{const scene=sceneNode();if(!scene?.classList.contains('bb-cinematic-running')&&!scene?.classList.contains('bb-cinematic-preparing'))return;event.preventDefault();event.stopImmediatePropagation()},true)}
function launchItachiDevTest(){if(typeof launchSummonSequence!=='function'){console.warn('[Blazing Battle] Summon sequence is not ready.');return}launchSummonSequence([{name:'Itachi',id:'itachi',rarity:'legendary',specialReveal:'legendary-itachi',isNew:true,progress:'LEGENDARY'}])}
function installItachiDevButton(){const actions=document.getElementById('bbSummonActions');if(!actions||document.getElementById('bbTestLegendaryItachi'))return false;const button=document.createElement('button');button.id='bbTestLegendaryItachi';button.type='button';button.className='bb-itachi-dev-summon';button.innerHTML='<strong>TEST LEGENDARY ITACHI</strong><span>SPECIAL SUMMON CINEMATIC</span>';button.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();launchItachiDevTest()},true);actions.append(button);return true}
function install(){ensureItachiStyles();ensureTreasuryStyles();document.getElementById('summonsBtn')?.addEventListener('click',warmSummonLobby);document.getElementById('summonScreen')?.addEventListener('click',warmSelectedBanner);installTapGuard();if(typeof setupPullCard==='function'){const previousSetup=setupPullCard;setupPullCard=function(pull,index,total){previousSetup(pull,index,total);syncPhysicalCard(pull,index,total)}}if(typeof renderDedicatedResults==='function'){const previousResults=renderDedicatedResults;renderDedicatedResults=function(pulls){previousResults(pulls);requestAnimationFrame(()=>decorateResults(pulls))}}if(!installItachiDevButton()){let tries=0;const retry=setInterval(()=>{tries+=1;if(installItachiDevButton()||tries>30)clearInterval(retry)},200)}}
install();
window.BlazingSummonCinematic=Object.freeze({version:VERSION,refresh:ensurePhysicalCard,vfx:VFX,itachiVfx:ITACHI_VFX,treasuryVfx:TREASURY_VFX,itachiCardArt:ITACHI_CARD_ART_SRC,timeline:TIMELINES,cardBack:CARD_BACK_SRC,cardFrontFrame:CARD_FRONT_FRAME_SRC,testItachi:launchItachiDevTest});
})();

