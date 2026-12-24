// Body animation, camera, particles and damage are independent concerns.
// The combat driver alone owns the single impact callback.
(function(root){
 'use strict';
 const TIMING=Object.freeze({charge:700,travel:200,hold:700,fade:400,total:2000});
 const clamp=x=>Math.max(0,Math.min(1,x));
 const bounded=(x,a,b)=>Math.min(b,Math.max(a,x));
 const smooth=x=>{const k=clamp(x);return k*k*(3-2*k)};
 const ease=x=>1-Math.pow(1-clamp(x),3);
 const mix=(a,b,k)=>a+(b-a)*k;
 const TAU=Math.PI*2;
 function sample(elapsed,reduced=false){
  const t=Math.max(0,elapsed),release=t-TIMING.charge,impact=t-TIMING.charge-TIMING.travel;
  const pulse=reduced?1:1+.30*Math.sin(release*TAU/280)+.075*Math.sin(release*TAU/113);
  const opacity=1-smooth((t-TIMING.charge-TIMING.travel-TIMING.hold)/TIMING.fade);
  return {phase:t<TIMING.charge?'charge':release<TIMING.travel?'travel':impact<TIMING.hold?'hold':t<TIMING.total?'fade':'done',
   charge:ease(t/TIMING.charge),extension:ease(release/TIMING.travel),pulse,opacity,impact:impact>=0?clamp(impact/(TIMING.hold+TIMING.fade)):0,hit:impact>=0};
 }
 // Pure, bounded two-subject shot. Camera changes only the rendering transform,
 // never a world coordinate, range, walk boundary or pointer calculation.
 function camera(fx,now,view,reduced=false){
  const t=now-fx.start;
  if(t<0||t>=TIMING.total||reduced||!view||!fx.actor||!fx.target)return null;
  const a=fx.actor,b=fx.target,H=view.height||540,W=view.width,L=view.left;
  if(![a.x,a.y,b.x,b.y,H,W,L].every(Number.isFinite)||H<=0||W<=0)return null;
  const top=Math.min(a.y-128,b.y-120),bottom=Math.max(a.y+34,b.y+34);
  const left=Math.min(a.x,b.x)-78,right=Math.max(a.x,b.x)+78;
  const maxZoom=Math.max(1,Math.min(1.93,W/(right-left),H/(bottom-top)));
  // Smooth push-in during charge, brisk second push at release, held shot,
  // then restore exactly before the action hands control back to the player.
  const settle=smooth(t/420);
  const release=smooth((t-TIMING.charge)/150);
  const returnBlend=1-smooth((t-TIMING.charge-TIMING.travel-TIMING.hold)/TIMING.fade);
  const blend=settle*(.83+.17*release)*returnBlend;
  const zoom=1+(maxZoom-1)*blend;
  const cx=mix(L+W/2,(left+right)/2,blend),cy=mix(H/2,(top+bottom)/2,blend);
  // Stay inside the existing art span, including reflected viewport wings.
  const halfW=W/(2*zoom),halfH=H/(2*zoom);
  const age=t-TIMING.charge-TIMING.travel;
  const tremor=age>=0&&age<225?Math.sin(age*.073)*3.2*(1-age/225)*blend:0;
  return {zoom,x:bounded(cx+tremor,L+halfW,L+W-halfW),y:bounded(cy+tremor*.35,halfH,H-halfH),darken:.29*blend};
 }
 function line(ctx,x1,y1,x2,y2,width,color){
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 function sphere(ctx,x,y,r,alpha){
  if(!(r>0)||alpha<=0)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r*2.35);
  g.addColorStop(0,'rgba(255,255,255,0.99)');g.addColorStop(.23,'rgba(209,255,255,.98)');
  g.addColorStop(.43,'rgba(30,223,255,.81)');g.addColorStop(.72,'rgba(4,119,255,.28)');g.addColorStop(1,'rgba(0,81,255,0)');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.35,0,TAU);ctx.fill();
  ctx.fillStyle='#efffff';ctx.beginPath();ctx.arc(x,y,r*.56,0,TAU);ctx.fill();
 }
 function drawCharge(ctx,fx,t,s,reduced){
  const x=fx.charge.x,y=fx.charge.y;
  // Let the orb build in the hand pocket rather than instantly covering the body.
  const r=(2+17*s.charge)*(reduced?1:1+.15*Math.sin(t/56));
  const light=smooth(t/170);
  sphere(ctx,x,y,r,.98*light);
  ctx.lineCap='round';
  // Two rotating energy arcs and individually converging motes.
  for(let i=0;i<3;i++){
   const angle=i*TAU/3+(reduced?0:t*.008);
   ctx.globalAlpha=(.30+.44*s.charge)*light;ctx.strokeStyle=i===1?'#ffffff':'#69deff';ctx.lineWidth=1.2+i*.45;
   ctx.beginPath();ctx.arc(x,y,r*(1.12+i*.26),angle,angle+Math.PI*(.68+i*.09));ctx.stroke();
  }
  for(let i=0;i<24;i++){
   const a=i*2.39996+(reduced?0:t*.0020);
   const q=reduced?.55:((t/450+i*.193)%1);
   const d=r*(1.08+2.6*(1-q)),c=Math.cos(a),n=Math.sin(a);
   ctx.globalAlpha=(.28+.62*q)*light;
   line(ctx,x+c*d,y+n*d,x+c*(d+3+9*(1-q)),y+n*(d+3+9*(1-q)),.85+(i%3)*.62,i%4===0?'#ffffff':'#69e7ff');
  }
 }
 // The energy envelope opens from the caster's palms and expands into a
 // rippling blast. Tapered geometry keeps the caster's face/torso readable.
 function envelope(ctx,x,y,dx,dy,ux,uy,width,color,t,reduced,alpha){
  if(width<.1)return;
  const segments=12;
  const half=(k)=>width*.5*(.42+.58*smooth(k/.28))*(reduced?1:1+.105*Math.sin(k*TAU*2-t*.024));
  ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();
  for(let i=0;i<=segments;i++){
   const k=i/segments,w=half(k);
   const px=x+dx*k-uy*w,py=y+dy*k+ux*w;
   if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  for(let i=segments;i>=0;i--){const k=i/segments,w=half(k);ctx.lineTo(x+dx*k+uy*w,y+dy*k-ux*w)}
  ctx.closePath();ctx.fill();
 }
 function drawBeam(ctx,fx,t,s,reduced){
  // During the thrust frame, bridge the short initial hand motion into the
  // fully extended palm coordinates. The effect remains independent of art.
  const power=smooth((t-TIMING.charge)/120);
  const palm=fx.thrust||fx.from;
  const x=mix(palm.x,fx.from.x,power),y=mix(palm.y,fx.from.y,power),dx=fx.to.x-x,dy=fx.to.y-y;
  const length=Math.hypot(dx,dy),ux=length>0.01?dx/length:1,uy=length>0.01?dy/length:0;
  const endX=x+dx*s.extension,endY=y+dy*s.extension;
  const ex=endX-x,ey=endY-y;
  const w=(26+11*s.charge)*s.pulse*(.34+.66*s.opacity)*(.64+.36*power);
  ctx.lineCap='round';ctx.lineJoin='round';
  const fade=s.opacity;
  // Deep blue edge, charged cyan envelope, hot compressed core. The outer
  // glow is wider but translucent, preserving readability of nearby units.
  envelope(ctx,x,y,ex,ey,ux,uy,w*2.46,'#0958ed',t,reduced,.12*fade);
  envelope(ctx,x,y,ex,ey,ux,uy,w*1.72,'#086df9',t,reduced,.34*fade);
  envelope(ctx,x,y,ex,ey,ux,uy,w*1.23,'#0fbaff',t,reduced,.91*fade);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.78,'#7cf6ff',t,reduced,.97*fade);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.43,'#eaffff',t,reduced,fade);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.18,'#ffffff',t,reduced,fade);
  sphere(ctx,x,y,w*.42,.88*fade);
  // Intertwined flowing streams travel around the core; no sprite baking.
  for(let i=0;i<3;i++){
   ctx.globalAlpha=(i===1?.66:.41)*fade;ctx.strokeStyle=i===1?'#fff':'#71eeff';ctx.lineWidth=1.4+i*.36;
   ctx.beginPath();
   for(let j=0;j<=16;j++){
    const k=j/16,angle=k*TAU*2+i*TAU/3-(reduced?0:t*.021);
    const offset=Math.sin(angle)*w*(.34+.27*smooth(k/.3));
    const px=x+ex*k-uy*offset,py=y+ey*k+ux*offset;
    if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
   }
   ctx.stroke();
  }
  // Compressed wavefronts racing down the stream visibly swell and pulse.
  ctx.strokeStyle='#e9ffff';ctx.lineWidth=2;
  for(let i=0;i<7;i++){
   const k=reduced?(i+1)/8:((t-TIMING.charge)/265+i/7)%1;
   if(k<0||k>s.extension||length*k<8)continue;
   const cx=x+dx*k,cy=y+dy*k,rr=w*(.38+.43*Math.sin(k*Math.PI));
   ctx.globalAlpha=(.22+.42*Math.sin(k*Math.PI))*fade;
   ctx.beginPath();ctx.moveTo(cx-uy*rr,cy+ux*rr);ctx.quadraticCurveTo(cx+ux*rr*.82,cy+uy*rr*.82,cx+uy*rr,cy-ux*rr);ctx.stroke();
  }
  // Deterministic, bounded sparks give mobile-friendly detail without a
  // per-frame simulation, random allocations, or additional damage checks.
  for(let i=0;i<38;i++){
   const k=reduced?(i+.5)/39:((t/(280+i%4*45)+i*.6180339)%1);
   if(k>s.extension)continue;
   const side=i%2?1:-1,edge=side*w*(.67+(i%7)*.115);
   const drift=reduced?0:Math.sin(t*.013+i)*w*.20;
   const px=x+dx*k-uy*(edge+drift),py=y+dy*k+ux*(edge+drift);
   ctx.globalAlpha=(.26+.60*Math.sin(k*Math.PI))*fade;
   const tail=6+i%6*2.2;
   line(ctx,px,py,px-ux*tail-uy*side*3,py-uy*tail+ux*side*3,.9+(i%4)*.55,i%3===0?'#ffffff':'#64eaff');
  }
  if(s.hit){
   const age=t-TIMING.charge-TIMING.travel;
   sphere(ctx,fx.to.x,fx.to.y,w*(.55+.14*(1-s.impact)),fade*.91);
   for(let i=0;i<3;i++){
    const p=reduced?.42:((age/365+i/3)%1);
    ctx.globalAlpha=(1-p)*.63*fade;ctx.strokeStyle=i%2?'#dcffff':'#43dfff';ctx.lineWidth=2.4*(1-p)+.7;
    ctx.beginPath();ctx.arc(fx.to.x,fx.to.y,w*(.40+p*1.45),0,TAU);ctx.stroke();
   }
   for(let i=0;i<18;i++){
    const a=i*2.39996,ageP=reduced?.36:((age/(390+i%4*42)+i*.079)%1);
    const c=Math.cos(a),n=Math.sin(a),r=w*(.20+ageP*1.55);
    ctx.globalAlpha=(1-ageP)*.90*fade;
    line(ctx,fx.to.x+c*r,fx.to.y+n*r,fx.to.x+c*(r+4+(i%5)*2),fx.to.y+n*(r+4+(i%5)*2),1.1+(i%3)*.48,i%3?'#6feaff':'#ffffff');
   }
  }
 }
 function draw(ctx,fx,now,reduced=false){
  const t=now-fx.start;if(t<0||t>=TIMING.total)return;
  const s=sample(t,reduced);ctx.save();
  try{
   if(s.phase==='charge')drawCharge(ctx,fx,t,s,reduced);
   else drawBeam(ctx,fx,t,s,reduced);
  }finally{ctx.restore()}
 }
 root.BlazingNioBeam=Object.freeze({timing:TIMING,sample,camera,draw});
})(typeof window==='object'?window:globalThis);
