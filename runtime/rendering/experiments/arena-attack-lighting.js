(()=>{
'use strict';
const profiles=Object.freeze({
 amaterasu:Object.freeze({color:'#84385f',radius:102,intensity:.22,ignition:160,dissipation:350,gains:[1.32,1.04,1.22]}),
 beam:Object.freeze({color:'#a6e6ff',radius:112,intensity:.24,ignition:140,dissipation:400,gains:[1.07,1.24,1.36]}),
 projectile:Object.freeze({color:'#b6ffcb',radius:78,intensity:.21,ignition:75,dissipation:350,gains:[1.08,1.31,1.12]})
});
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const v=clamp(x);return v*v*(3-2*v)};
const lights=[],tiles=new Map();
function emit(profile,anchor,age,duration){
 if(!anchor||age<0||age>=duration)return;
 const strength=profile.intensity*smooth(age/profile.ignition)*smooth((duration-age)/profile.dissipation);
 if(strength>.002)lights.push({profile,x:anchor.x,y:anchor.y,strength});
}
function begin(now,ultimate,beam,projectile,beamTiming,ballTiming){
 lights.length=0;
 if(ultimate){
  const elapsed=ultimate.elapsed??now-ultimate.start;
  for(const [index,target] of ultimate.targets.entries()){
   const foot=window.BlazingUltimate.engulfGeometry(target,index===0);
   emit(profiles.amaterasu,foot,elapsed-ultimate.timing.arrival-ultimate.timing.stagger(index),ultimate.timing.engulf);
  }
 }
 if(beam&&beamTiming){
  const age=now-beam.start,active=age-beamTiming.charge;
  if(active<0)emit(profiles.beam,beam.actor,age,beamTiming.charge+150);
  else{
   const progress=clamp(active/beamTiming.travel);
   const x=beam.actor.x+(beam.target.x-beam.actor.x)*progress;
   const y=beam.actor.y+(beam.target.y-beam.actor.y)*progress;
   emit(profiles.beam,{x,y},active,beamTiming.total-beamTiming.charge);
  }
 }
 if(projectile&&ballTiming)
  emit(profiles.projectile,projectile.groundTarget,now-projectile.start-ballTiming.impact,
   Math.min(ballTiming.total-ballTiming.impact,profiles.projectile.ignition+profiles.projectile.dissipation));
}
function at(x,y){
 let brightest=null,strength=0;
 for(const light of lights){
  const distance=Math.hypot(x-light.x,(y-light.y)*1.5)/light.profile.radius;
  const value=light.strength*(1-smooth(distance));
  if(value>strength){brightest=light.profile;strength=value}
 }
 return brightest?{profile:brightest,strength}:null;
}
function tile(profile){
 if(tiles.has(profile))return tiles.get(profile);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),ramp=ctx.createRadialGradient(32,32,0,32,32,32);
 ramp.addColorStop(0,profile.color);
 ramp.addColorStop(.4,profile.color+'90');
 ramp.addColorStop(1,profile.color+'00');
 ctx.fillStyle=ramp;ctx.fillRect(0,0,64,64);
 tiles.set(profile,canvas);
 return canvas;
}
function drawGround(ctx,floor){
 if(!lights.length)return;
 ctx.save();
 ctx.beginPath();
 ctx.rect(-10000,floor,20000,10000);
 ctx.clip();
 ctx.globalCompositeOperation='screen';
 for(const {profile,x,y,strength} of lights){
  const r=profile.radius;
  ctx.globalAlpha=strength*.74;
  ctx.drawImage(tile(profile),x-r,y-r*.48,r*2,r*.96);
 }
 ctx.restore();
}
window.BlazingArenaAttackLighting=Object.freeze({begin,at,drawGround});
})();
