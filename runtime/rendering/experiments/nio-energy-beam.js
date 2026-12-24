// Nio's body-only casting frames and the independently rendered energy effect
// share this timing contract. Only the combat driver can apply damage.
(function(root){
 'use strict';
 const TIMING=Object.freeze({charge:500,travel:180,hold:520,fade:300,total:1500});
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>1-Math.pow(1-clamp(x),3);
 function sample(elapsed,reduced=false){
  const t=Math.max(0,elapsed),release=t-TIMING.charge,impact=t-TIMING.charge-TIMING.travel;
  const pulse=reduced?1:1+0.16*Math.sin(release*Math.PI*2/210)+0.045*Math.sin(release*Math.PI*2/83);
  const opacity=1-clamp((t-TIMING.charge-TIMING.travel-TIMING.hold)/TIMING.fade);
  return {phase:t<TIMING.charge?'charge':release<TIMING.travel?'travel':impact<TIMING.hold?'hold':t<TIMING.total?'fade':'done',
   charge:ease(t/TIMING.charge),extension:ease(release/TIMING.travel),pulse,opacity,impact:impact>=0?clamp(impact/(TIMING.hold+TIMING.fade)):0,hit:impact>=0};
 }
 function line(ctx,x1,y1,x2,y2,width,color){
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 function sphere(ctx,x,y,r,alpha){
  if(!(r>0)||alpha<=0)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r*2.45);
  g.addColorStop(0,'rgba(255,255,255,0.96)');g.addColorStop(.26,'rgba(208,255,255,.92)');g.addColorStop(.53,'rgba(20,211,255,.54)');g.addColorStop(1,'rgba(20,125,255,0)');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.45,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#efffff';ctx.beginPath();ctx.arc(x,y,r*.64,0,Math.PI*2);ctx.fill();
 }
 function drawCharge(ctx,fx,t,s,reduced){
  const x=fx.charge.x,y=fx.charge.y;
  const r=(3+9*s.charge)*(reduced?1:1+.08*Math.sin(t/45));
  sphere(ctx,x,y,r,.95*s.opacity);
  // Inward converging sparks independent from the pose sheet.
  ctx.lineCap='round';ctx.globalAlpha=.8;
  for(let i=0;i<9;i++){
   const a=i*2.39996+(reduced?0:t*.0018);
   const q=reduced?.55:((t/420+i*.193)%1);
   const d=r*(1.1+2.2*(1-q));
   line(ctx,x+Math.cos(a)*d,y+Math.sin(a)*d,x+Math.cos(a)*(d+4),y+Math.sin(a)*(d+4),1.2,'#a5f8ff');
  }
 }
 function drawBeam(ctx,fx,t,s,reduced){
  const x=fx.from.x,y=fx.from.y,dx=fx.to.x-x,dy=fx.to.y-y;
  const length=Math.hypot(dx,dy),ux=length>0.01?dx/length:1,uy=length>0.01?dy/length:0;
  const endX=x+dx*s.extension,endY=y+dy*s.extension;
  const w=(13+5*s.charge)*s.pulse*(.55+.45*s.opacity);
  ctx.lineCap='round';ctx.lineJoin='round';
  // Saturated outer aura, luminous envelope, hot white core; all independent of the sprite.
  ctx.globalAlpha=.13*s.opacity;line(ctx,x,y,endX,endY,w*2.8,'#1678e8');
  ctx.globalAlpha=.34*s.opacity;line(ctx,x,y,endX,endY,w*1.85,'#149dff');
  ctx.globalAlpha=.85*s.opacity;line(ctx,x,y,endX,endY,w*1.15,'#19dcff');
  ctx.globalAlpha=.98*s.opacity;line(ctx,x,y,endX,endY,w*.6,'#c9ffff');
  line(ctx,x,y,endX,endY,w*.29,'#ffffff');
  sphere(ctx,x,y,w*.48,.86*s.opacity);
  // Repeated wave-front arcs pulse down the beam; no gameplay collision or extra damage.
  ctx.strokeStyle='#d4ffff';ctx.lineWidth=1.4;
  for(let i=0;i<5;i++){
   const k=reduced?(i+1)/6:((t-TIMING.charge)/235+i*.20)%1;
   if(k<0||k>s.extension||length*k<8)continue;
   const cx=x+dx*k,cy=y+dy*k,rr=w*(.55+.42*Math.sin(k*Math.PI));
   ctx.globalAlpha=(.20+.22*Math.sin(k*Math.PI))*s.opacity;
   ctx.beginPath();ctx.moveTo(cx-uy*rr,cy+ux*rr);ctx.quadraticCurveTo(cx+ux*rr*.6,cy+uy*rr*.6,cx+uy*rr,cy-ux*rr);ctx.stroke();
  }
  // Deterministic bounded particles. No allocation-heavy random simulation per frame.
  for(let i=0;i<16;i++){
   const k=reduced?(i+.5)/17:((t/370+i*.6180339)%1);
   if(k>s.extension)continue;
   const edge=(i%2?1:-1)*(w*(.8+(i%4)*.15));
   const px=x+dx*k-uy*edge,py=y+dy*k+ux*edge;
   ctx.globalAlpha=(.22+.48*Math.sin(k*Math.PI))*s.opacity;
   line(ctx,px,py,px-ux*(4+i%5),py-uy*(4+i%5),1+(i%3)*.5,'#b4f4ff');
  }
  if(s.hit){
   sphere(ctx,fx.to.x,fx.to.y,w*(.62+.18*(1-s.impact)),s.opacity*.82);
   const age=t-TIMING.charge-TIMING.travel;
   for(let i=0;i<2;i++){
    const p=reduced? .42 : ((age/305+i*.5)%1);
    ctx.globalAlpha=(1-p)*.39*s.opacity;ctx.strokeStyle='#a8faff';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.arc(fx.to.x,fx.to.y,w*(.55+p*1.65),0,Math.PI*2);ctx.stroke();
   }
  }
 }
 function draw(ctx,fx,now,reduced=false){
  const t=now-fx.start;if(t<0||t>=TIMING.total)return;
  const s=sample(t,reduced);
  ctx.save();
  try{
   if(s.phase==='charge')drawCharge(ctx,fx,t,s,reduced);
   else drawBeam(ctx,fx,t,s,reduced);
  }finally{ctx.restore()}
 }
 root.BlazingNioBeam=Object.freeze({timing:TIMING,sample,draw});
})(typeof window==='object'?window:globalThis);
