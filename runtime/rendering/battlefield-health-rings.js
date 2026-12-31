(()=>{
'use strict';
const config=window.BB_HEALTH_RING_CONFIG;
const root='assets/ui/combat/whisper-ink-ring/';
const assets={};
const names=['base_player','base_enemy','fill_player','fill_enemy','fill_low','fill_ghost',
 'light_player_arc1','light_player_arc2','light_player_arc3','light_enemy_arc1','light_enemy_arc2','light_enemy_arc3',
 'light_low_arc1','light_low_arc2','light_low_arc3','gold_hairline'];
const cells=Object.fromEntries(names.map((name,index)=>[name,index]));
const tau=Math.PI*2,start=config.geometry.arc_start_deg*Math.PI/180;
const clamp=(value)=>Math.min(1,Math.max(0,value));
const smooth=value=>value*value*(3-2*value);
const mix=(a,b,t)=>a+(b-a)*t;
const timing=config.timings_ms;
const states=new Map();
let memory=new WeakMap(),battle,phaseIndex=0,clock=0,last=0,paused=false,reduced=false,mapId;

// Grade only the team fill cells once. Retain the alpha, authored shading,
// hairlines and pearl artwork in the original shared atlases.
function gradeAtlas(image){
 const canvas=document.createElement('canvas');
 canvas.width=image.naturalWidth;
 canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0);
 const width=canvas.width/4,height=canvas.height/4;
 const colors=[[22,167,101],[170,18,43]];
 for(let i=0;i<colors.length;i++){
  const x=(i+2)*width;
  const pixels=ctx.getImageData(x,0,width,height);
  const data=pixels.data,tone=colors[i];
  for(let j=0;j<data.length;j+=4){
   if(!data[j+3])continue;
   const light=i===0?data[j+1]:data[j],shade=.32+light/290;
   const highlight=clamp((light-170)/85)*(i===0?.44:.13);
   for(let k=0;k<3;k++)data[j+k]=tone[k]*shade+(255-tone[k])*highlight;
  }
  ctx.putImageData(pixels,x,0);
 }
 return canvas;
}

function preload(){
 for(const name of ['ring','ring_elite','pearl_cap','pearl_cap_ring']){
  if(assets[name])continue;
  const image=new Image();
  assets[name]=image;
  if(name==='ring'||name==='ring_elite')image.addEventListener('load',()=>{
   assets[name]=gradeAtlas(image);
  },{once:true});
  image.src=root+name+'.webp';
 }
}
function begin(scope,now,isPaused,reduceMotion,map){
 if(mapId!==map){mapId=map;states.clear()}
 if(scope!==battle){
  battle=scope;
  memory=new WeakMap();
  phaseIndex=0;
  clock=0;
  last=now;
 }
 if(!paused&&!isPaused)clock+=Math.max(0,now-last);
 last=now;
 paused=isPaused;
 reduced=reduceMotion;
}
function stateFor(hp,enemy,active,targeted){
 const low=hp<=config.states.low_hp.threshold;
 const state=enemy?(targeted?'enemy_targeted':'enemy'):active?'active_ally':
  hp>=1?'inactive_full_ally':low?'inactive_low_ally':'inactive_damaged_ally';
 const key=state+(low?':low':'');
 if(!states.has(key)){
  const values=config.states[state];
  states.set(key,{...values,opacity:config.map_visibility_overrides?.[mapId]?.[state]??values.opacity,
   fill:low?'low':enemy?'enemy':'player',
   pulse_ms:low&&values.pulse_ms?config.states.low_hp.pulse_ms:values.pulse_ms});
 }
 return states.get(key);
}
function phaseFor(unit){
 const id=String(unit.id??unit.canonical_id??unit.bbBasicEnemyId??unit.name??'unit');
 let hash=2166136261;
 for(const char of id)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return ((hash>>>0)/4294967296+(++phaseIndex)*.618033988749895)%1;
}
function sample(unit,enemy,active,targeted){
 if(unit.hp<=0||!(unit.maxHp>0)){
  memory.delete(unit);
  return null;
 }
 const hp=clamp(unit.hp/unit.maxHp),state=stateFor(hp,enemy,active,targeted);
 let data=memory.get(unit);
 if(!data){
  data={hp,from:hp,changed:-Infinity,opacity:state.opacity,opacityFrom:state.opacity,
   opacityChanged:-Infinity,ghost:hp,damage:-Infinity,heal:-Infinity,
   phase:phaseFor(unit)};
  memory.set(unit,data);
 }
 const displayed=()=>reduced?data.hp:mix(data.from,data.hp,smooth(clamp((clock-data.changed)/timing.hp_tween)));
 if(hp!==data.hp){
  const previous=data.hp;
  data.from=displayed();
  data.hp=hp;
  data.changed=clock;
  if(hp<previous){
   const prior=clock-data.damage<timing.damage_flash?data.ghost:0;
   data.ghost=Math.max(prior,previous,data.from);
   data.damage=clock;
  }else{
   data.heal=clock;
   if(hp>=data.ghost)data.damage=-Infinity;
  }
 }
 const damageAge=clock-data.damage;
 const opacity=damageAge<timing.damage_flash?Math.max(state.opacity,.92):state.opacity;
 const currentOpacity=()=>mix(data.opacityFrom,data.opacity,smooth(clamp((clock-data.opacityChanged)/timing.state_crossfade)));
 if(opacity!==data.opacity){
  data.opacityFrom=damageAge<timing.damage_flash?opacity:currentOpacity();
  data.opacity=opacity;
  data.opacityChanged=clock;
 }
 const alpha=reduced?opacity:currentOpacity();
 if(alpha<=0)return null;
 const phase=data.phase+(state.pulse_ms?clock/state.pulse_ms:0);
 const pulse=state.pulse_ms?(reduced?.5:smooth(.5+.5*Math.sin(tau*phase-Math.PI/2))):0;
 return {state,alpha,pulse,hp:displayed(),actual:hp,ghost:data.ghost,damageAge,healAge:clock-data.heal,prominent:active||targeted};
}
function layer(ctx,g,key,alpha=1){
 if(!(alpha>0))return;
 const image=g.image,cell=cells[key],width=g.nativeWidth,height=g.nativeHeight;
 ctx.globalAlpha=g.alpha*alpha;
 ctx.drawImage(image,(cell%4)*width,Math.floor(cell/4)*height,width,height,-g.width/2,-g.height/2,g.width,g.height);
}
function segment(ctx,g,from,to,draw){
 if(to<=from)return;
 if(from<=0&&to>=1){draw();return}
 ctx.save();
 // Create the wedge in unit-ellipse coordinates so the cap and arc agree.
 const rx=g.width*.386,ry=g.height*.29;
 ctx.scale(rx,ry);
 ctx.beginPath();
 ctx.moveTo(0,0);
 ctx.arc(0,0,2,start+tau*from,start+tau*to);
 ctx.closePath();
 ctx.clip();
 ctx.scale(1/rx,1/ry);
 draw();
 ctx.restore();
}
// Stable tracks and fill sectors share one bounded surface. Pulsing bands,
// flashes, ghosts and pearl caps remain independent animated layers.
const tiles=new Map(), tileWidth=224,tileHeight=104,tileColumns=4,tileCapacity=32;
let tileSheet=null,tileContext=null;
function staticFill(ctx,g,enemy,elite){
 const fraction=Math.round(g.v.hp*512)/512;
 const key=[enemy,elite,g.v.state.fill,fraction].join('/');
 let index=tiles.get(key);
 if(index!==undefined){
  tiles.delete(key);
 }else{
  if(!tileSheet){
   tileSheet=document.createElement('canvas');
   tileSheet.width=tileColumns*tileWidth;
   tileSheet.height=tileCapacity/tileColumns*tileHeight;
   tileContext=tileSheet.getContext('2d');
  }
  index=tiles.size;
  if(index===tileCapacity){
   const [oldKey,oldIndex]=tiles.entries().next().value;
   tiles.delete(oldKey);
   index=oldIndex;
  }
  const x=index%tileColumns*tileWidth,y=Math.floor(index/tileColumns)*tileHeight;
  tileContext.clearRect(x,y,tileWidth,tileHeight);
  tileContext.save();
  tileContext.translate(x+tileWidth/2,y+tileHeight/2);
  const tile={...g,width:tileWidth,height:tileHeight,alpha:1};
  layer(tileContext,tile,enemy?'base_enemy':'base_player',.68);
  segment(tileContext,tile,0,fraction,()=>layer(tileContext,tile,'fill_'+g.v.state.fill));
  tileContext.restore();
 }
 tiles.set(key,index);
 ctx.globalAlpha=g.alpha;
 ctx.drawImage(tileSheet,index%tileColumns*tileWidth,Math.floor(index/tileColumns)*tileHeight,
  tileWidth,tileHeight,-g.width/2,-g.height/2,g.width,g.height);
}
function draw(ctx,unit,foot,{enemy=false,active=false,targeted=false,elite=false,scale=1}={}){
 const v=sample(unit,enemy,active,targeted);
 if(!v)return null;
 const image=assets[elite?'ring_elite':'ring'];
 if(!(image?.naturalWidth||image?.width))return null;
 const [w,h]=config.geometry[elite?'elite_px':'normal_px'];
 const size=scale*v.state.scale;
 const g={x:foot.x,y:foot.y,width:w*size,height:h*size,image,nativeWidth:w*4,nativeHeight:h*4,alpha:v.alpha,v};
 ctx.save();
 ctx.translate(g.x,g.y);
 ctx.globalCompositeOperation='source-over';
 ctx.filter='none';
 ctx.shadowBlur=0;
 const wake=[.35+.65*v.pulse,clamp((v.pulse-.25)/.75),clamp((v.pulse-.55)/.45)];
 segment(ctx,g,0,v.hp,()=>{
  for(let i=v.state.light_arcs-1;i>=0;i--)layer(ctx,g,'light_'+v.state.fill+'_arc'+(i+1),wake[i]);
 });
 if(v.damageAge>=timing.damage_flash&&v.hp===v.actual){
  staticFill(ctx,g,enemy,elite);
 }else{
  layer(ctx,g,enemy?'base_enemy':'base_player',.68);
  const ghostAlpha=1-clamp((v.damageAge-timing.ghost_arc_hold)/(timing.damage_flash-timing.ghost_arc_hold));
  if(ghostAlpha>0)segment(ctx,g,v.actual,v.ghost,()=>layer(ctx,g,'fill_ghost',.58*ghostAlpha));
  segment(ctx,g,0,v.hp,()=>{
   layer(ctx,g,'fill_'+v.state.fill);
   if(v.damageAge<timing.damage_flash&&(!reduced||v.damageAge<timing.hp_tween))
    layer(ctx,g,'fill_ghost',.40*(1-v.damageAge/timing.damage_flash));
  });
 }
 if(elite||v.prominent||v.healAge<timing.hp_tween)
  layer(ctx,g,'gold_hairline',Math.max((52+(v.prominent?110*v.pulse:0))/255,.70*(1-clamp(v.healAge/timing.hp_tween))));
 ctx.restore();
 return g;
}
function capBehind(g){
 return !!g&&Math.sin(start+tau*g.v.hp)<0;
}
function cap(ctx,g){
 if(!g||!(g.v.hp>0&&g.v.hp<1))return;
 const {v}=g;
 const a=start+tau*v.hp,x=g.x+g.width*.386*Math.cos(a),y=g.y+g.height*.29*Math.sin(a);
 const width=g.width*.087;
 ctx.save();
 if(assets.pearl_cap_ring?.naturalWidth){
  const size=width*(1+.2*v.pulse);
  ctx.globalAlpha=g.alpha*(40+85*v.pulse)/255;
  ctx.drawImage(assets.pearl_cap_ring,x-size/2,y-size/2,size,size);
 }
 if(assets.pearl_cap?.naturalWidth){
  ctx.globalAlpha=g.alpha;
  ctx.drawImage(assets.pearl_cap,x-width/2,y-width/2,width,width);
 }
 ctx.restore();
}
preload();
window.BlazingHealthRings=Object.freeze({begin,draw,cap,capBehind,stateFor});
})();
