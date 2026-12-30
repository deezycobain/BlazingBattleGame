(()=>{
'use strict';

const displayValue=value=>Math.max(0,Math.min(8,Math.trunc(value)||0));
const offsets=[[-.465,.405],[-.179,.589],[.179,.589],[.465,.405]];
const level=(value,index)=>value>=5+index?2:value>index?1:0;
const spentIndex=before=>before>4?before-5:before-1;
const frameAt=(now,index)=>(Math.floor(now*12/1000)+index*6)%24;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mounted=new Set();
const seats=new WeakMap();
let clock=0;
let idleTimer=0;

function preview(value,cost){
 const result=new Map();
 if(!Number.isInteger(cost)||cost<=0||cost>value)return result;
 for(let before=value;before>value-cost;before--){
  if(before>8)continue; // Capacity perks can bank charges above the four sockets.
  const index=spentIndex(before),entry=result.get(index)||{blue:0,crimson:0};
  entry[before>4?'crimson':'blue']++;
  result.set(index,entry);
 }
 return result;
}
function attr(node,key,value){
 if(value===null){if(node.hasAttribute(key))node.removeAttribute(key)}
 else if(node.getAttribute(key)!==String(value))node.setAttribute(key,value);
}
function visible(node,on){attr(node,'data-visible',on?'':null)}
function svg(parent,tag,cls,attrs={}){
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 node.classList.add(cls);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
 return parent.appendChild(node);
}
const size=(x,y,w,h=w)=>({x:x-w/2,y:y-h/2,width:w,height:h});

function create(seat,unit,scope){
 const portrait=seat.querySelector('.bb-dock-portrait'),art=window.BB_CHAKRA_ART;
 const view={viewBox:'-.5 -.5 1 1','aria-hidden':'true'};
 const back=svg(portrait,'svg','bb-chakra-back',view);
 svg(back,'image','bb-chakra-shadow',{...size(0,.601,1.625,1.016),href:art.shadow});
 const haloRoot=svg(back,'g','bb-chakra-halo-pivot');
 const haloSize=size(0,.589,1.625,1.016);
 const oldHalo=svg(haloRoot,'image','bb-chakra-halo-outgoing',haloSize);
 const halo=svg(haloRoot,'image','bb-chakra-ready-halo',haloSize);
 const ring=svg(portrait,'svg','bb-chakra-ring',{...view,'data-style':'orbs'});
 const frameGlow=svg(ring,'image','bb-chakra-frame-glow',{...size(0,0,1.067),href:art.frameGlow});
 svg(ring,'image','bb-chakra-icon-frame',{...size(0,0,1.067),href:art.frame});
 const slots=[];
 for(const index of [0,3,1,2]){
  const [x,y]=offsets[index],bounds=size(x,y,.392);
  const group=svg(ring,'g','bb-chakra-art-slot',{'data-rank':index});
  const marker=svg(group,'circle','bb-chakra-state',{cx:x,cy:y,r:.001});
  svg(group,'image','bb-chakra-art-socket',{...bounds,href:art.socket});
  const orb=svg(group,'svg','bb-chakra-art-orb',{...bounds,viewBox:'0 0 256 256'});
  const atlas=svg(orb,'image','bb-chakra-live-atlas',{width:1536,height:1024});
  const still=svg(orb,'image','bb-chakra-still',{width:256,height:256});
  const exit=svg(group,'svg','bb-chakra-orb-exit',{...bounds,viewBox:'0 0 256 256'});
  const exitImage=svg(exit,'image','bb-chakra-exit-atlas',{width:1536,height:1024});
  const rose=svg(group,'image','bb-chakra-art-ultimate',{...bounds,href:art.ultimateRim});
  const next=svg(group,'image','bb-chakra-art-next',bounds);
  const cost=svg(group,'image','bb-chakra-art-preview',{...bounds,href:art.costRim});
  const spark=svg(group,'path','bb-chakra-spark',{d:`M${x} ${y-.04}l.018 .04-.018 .04-.018-.04z`});
  slots[index]={group,marker,orb,atlas,still,exit,exitImage,rose,next,cost,spark};
 }
 const fizzle=svg(ring,'path','bb-chakra-spark',{d:'M0 .87l.022 .05-.022 .05-.022-.05z'});
 const hud={seat,unit,scope,art,back,ring,haloRoot,oldHalo,halo,frameGlow,slots,fizzle,
  queue:[],animations:new Map(),target:unit.chakra,value:displayValue(unit.chakra),
  cost:Infinity,previewCost:0,time:0,due:0};
 hud.unobserve=window.BlazingChakra.observe(unit,(before,after,overflow)=>{
  if(!seat.isConnected)return;
  enqueue(hud,before,false);
  enqueue(hud,after,overflow);
  render(hud);
  wake();
 });
 seats.set(seat,hud);
 mounted.add(hud);
 return hud;
}

function animate(hud,node,frames,options){
 hud.animations.get(node)?.cancel();
 if(reduced.matches)return;
 const animation=node.animate(frames,options);
 if(hud.paused&&!hud.clearingReady)animation.pause();
 hud.animations.set(node,animation);
}
function reset(hud){
 hud.queue.length=0;
 for(const animation of hud.animations.values())animation.cancel();
 hud.animations.clear();
 hud.target=hud.unit.chakra;
 hud.value=displayValue(hud.target);
 hud.due=hud.time;
 hud.haloKey=null;
 hud.readyBlocked=false;
 hud.lastRender=null;
 delete hud.seat.dataset.chakraChange;
 attr(hud.oldHalo,'href',null);
}
function destroy(hud){
 reset(hud);
 hud.unobserve();
 hud.back.remove();
 hud.ring.remove();
 mounted.delete(hud);
 seats.delete(hud.seat);
}
function enqueue(hud,value,overflow){
 if(hud.target===value&&!overflow)return;
 const previous=displayValue(hud.target),next=displayValue(value);
 if(hud.target>=hud.cost&&value<hud.cost)hud.readyBlocked=true;
 hud.target=value;
 if(hud.dead||reduced.matches){
  reset(hud);
  return;
 }
 const direction=Math.sign(next-previous);
 for(let current=previous;current!==next;current+=direction)hud.queue.push(current+direction);
 if(overflow)hud.queue.push(null);
 if(direction)hud.seat.dataset.chakraChange=direction>0?'gain':'spend';
}
function setHalo(hud,stage,ready){
 const key=stage?'halo'+stage+(ready?'Ready':'Charging'):null;
 if(key===hud.haloKey)return;
 const previous=hud.haloKey;
 hud.haloKey=key;
 attr(hud.oldHalo,'href',previous?hud.art[previous]:null);
 attr(hud.halo,'href',key?hud.art[key]:null);
 if(previous)animate(hud,hud.oldHalo,[{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
 if(key&&previous)animate(hud,hud.halo,[{opacity:0},{opacity:1}],{duration:180});
}
function render(hud){
 const {art,value,target,slots}=hud;
 const key=[value,target,hud.cost,hud.previewCost,hud.dead,hud.readyBlocked].join('/');
 if(key===hud.lastRender)return;
 hud.lastRender=key;
 const stage=Math.max(0,value-4);
 if(value<hud.cost)hud.readyBlocked=false;
 const ready=!hud.dead&&!hud.readyBlocked&&value>=hud.cost&&target>=hud.cost;
 const affected=preview(target,hud.previewCost);
 hud.clearingReady=hud.ready&&!ready;
 setHalo(hud,stage,ready);
 if(hud.ready!==ready){
  if(hud.ready!==undefined){
   const opacity=ready?[0,1]:[1,0];
   animate(hud,hud.frameGlow,opacity.map(opacity=>({opacity})),200);
   if(ready)animate(hud,hud.haloRoot,[
    {transform:'scale(.96)'},{transform:'scale(1.03)',filter:'brightness(1.25)',offset:120/350},
    {transform:'scale(1)',filter:'none'}
   ],350);
   else hud.animations.get(hud.haloRoot)?.cancel();
  }
  hud.ready=ready;
 }
 visible(hud.frameGlow,ready);
 attr(hud.haloRoot,'data-ready',ready?'':null);
 attr(hud.halo,'data-stage',stage);
 visible(hud.halo,stage>0);
 for(const [index,slot] of slots.entries()){
  const tier=level(value,index),spend=affected.get(index),red=tier===2;
  const showRose=ready&&red&&!spend;
  attr(slot.group,'data-tier',['empty','blue','charged'][tier]);
  attr(slot.marker,'class','bb-chakra-state'+(tier?' filled':'')+(red?' charged':''));
  visible(slot.orb,tier>0);
  if(tier){
   attr(slot.atlas,'href',art[red?'crimsonAtlas':'blueAtlas']);
   attr(slot.still,'href',art[red?'crimsonStill':'blueStill']);
  }
  if(hud.clearingReady&&slot.rose.hasAttribute('data-visible'))animate(hud,slot.rose,[{opacity:1},{opacity:0}],200);
  if(showRose&&!slot.rose.hasAttribute('data-visible'))animate(hud,slot.rose,[{opacity:0},{opacity:1}],200);
  visible(slot.rose,showRose);
  const showNext=!hud.dead&&!affected.size&&value<8&&index===(value<4?value:value-4);
  if(showNext)attr(slot.next,'href',art[value<4?'nextGold':'nextCrimson']);
  visible(slot.next,showNext);
  visible(slot.cost,!!spend);
  attr(slot.group,'data-spend',spend?'':null);
  attr(slot.group,'data-dim',spend?'':null);
  attr(slot.group,'data-spend-blue',spend?.blue||null);
  attr(slot.group,'data-spend-crimson',spend?.crimson||null);
 }
 hud.clearingReady=false;
 attr(hud.ring,'data-chakra',value);
}
function advance(hud){
 const next=hud.queue.shift();
 if(next===null){
  animate(hud,hud.fizzle,[{opacity:1,fill:'#ffe5ad'},{opacity:0,fill:'#ffe5ad'}],180);
  hud.due=hud.time+100;
  return;
 }
 const before=hud.value,gain=next>before;
 const slot=hud.slots[gain?(before<4?before:before-4):spentIndex(before)];
 if(!gain||before>=4){
  attr(slot.exitImage,'href',slot.atlas.getAttribute('href'));
  setFrame(slot.exitImage,frameAt(hud.time,Number(slot.group.dataset.rank)));
  animate(hud,slot.exit,gain?
   [{opacity:1},{opacity:1,filter:'brightness(2.5)'},{opacity:0,filter:'brightness(2.5)'}]:
   [{opacity:1,transform:'scale(1)'},{opacity:0,transform:`scale(${before>4?.88:.85})`}],gain?90:160);
 }
 hud.value=next;
 render(hud);
 if(gain){
  animate(hud,slot.spark,[{opacity:1,fill:before<4?'#c6f7ff':'#ff947e'},{opacity:0}],120);
  animate(hud,slot.orb,[{opacity:0,transform:`scale(${before<4?1.12:1.15})`},{opacity:1,transform:'scale(1)'}],
   {delay:before<4?120:90,duration:before<4?160:210,fill:'backwards',easing:'ease-out'});
 }else if(before>4){
  animate(hud,slot.orb,[{opacity:0},{opacity:1}],160);
 }
 hud.due=hud.time+(gain?110:70);
}
function setFrame(atlas,frame){
 if(atlas.dataset.frame===String(frame))return;
 atlas.dataset.frame=String(frame);
 atlas.setAttribute('transform',`translate(${-256*(frame%6)} ${-256*Math.floor(frame/6)})`);
}
function wake(){
 if(idleTimer){clearTimeout(idleTimer);idleTimer=0}
 if(!clock&&mounted.size)clock=requestAnimationFrame(tick);
}
function tick(now){
 clock=0;
 for(const hud of mounted){
  if(!hud.seat.isConnected||!hud.seat.closest('#battleScreen')?.classList.contains('active')){
   destroy(hud);
   continue;
  }
  const delta=now-(hud.lastTime??now);
  hud.lastTime=now;
  if(hud.paused||hud.dead)continue;
  hud.time+=delta;
  if(hud.queue.length&&hud.time>=hud.due)advance(hud);
  if(!hud.queue.length&&hud.time>=hud.due+220)delete hud.seat.dataset.chakraChange;
  if(!reduced.matches){
   for(const [index,slot] of hud.slots.entries()){
    if(level(hud.value,index))setFrame(slot.atlas,frameAt(hud.time,index));
    if(hud.animations.get(slot.exit)?.playState==='running')setFrame(slot.exitImage,frameAt(hud.time,index));
   }
  }
 }
 if([...mounted].some(hud=>!hud.paused&&!hud.dead&&hud.queue.length))wake();
 else if(mounted.size)idleTimer=setTimeout(()=>{
  idleTimer=0;
  tick(performance.now());
 },1000/12);
}
function sync(seat,unit,scope,cost,previewCost,paused,dead){
 let hud=seats.get(seat);
 if(hud&&(hud.unit!==unit||hud.scope!==scope)){destroy(hud);hud=null}
 hud??=create(seat,unit,scope);
 if(hud.paused!==paused){
  hud.paused=paused;
  attr(seat,'data-chakra-paused',paused?'':null);
  for(const animation of hud.animations.values()){
   if(paused&&animation.playState==='running')animation.pause();
   else if(!paused&&animation.playState==='paused')animation.play();
  }
 }
 if(hud.dead!==dead){
  hud.dead=dead;
  if(dead)reset(hud);
 }
 hud.cost=cost;
 hud.previewCost=previewCost;
 enqueue(hud,unit.chakra,false);
 render(hud);
 if(!clock&&!idleTimer||hud.queue.length&&!paused)wake();
}

window.BlazingChakraHud=Object.freeze({sync,preview,level,frameAt});
})();
