// Body animation, camera, particles and damage are independent concerns.
// The combat driver owns damage; the shared beat clock aligns visuals to it.
(function(root){
 'use strict';
 const TIMING=Object.freeze({charge:700,travel:200,hold:700,fade:400,total:2000});
 // Four distinct beats within the existing held beam; 205 ms exceeds the
 // engine's 130 ms recoil. Recovery and total cast time stay unchanged.
 const PULSE_OFFSETS=Object.freeze([0,205,410,615].map(ms=>TIMING.charge+TIMING.travel+ms));
 const clamp=x=>Math.max(0,Math.min(1,x));
 const bounded=(x,a,b)=>Math.min(b,Math.max(a,x));
 const smooth=x=>{const k=clamp(x);return k*k*(3-2*k)};
 const ease=x=>1-Math.pow(1-clamp(x),3);
 const mix=(a,b,k)=>a+(b-a)*k;
 const TAU=Math.PI*2;
 function sample(elapsed,reduced=false){
  const t=Math.max(0,elapsed),release=t-TIMING.charge,impact=t-TIMING.charge-TIMING.travel;
  const pulseIndex=PULSE_OFFSETS.reduce((index,beat,i)=>t>=beat?i:index,-1);
  const hitAge=pulseIndex>=0?t-PULSE_OFFSETS[pulseIndex]:Infinity;
  const interval=PULSE_OFFSETS[1]-PULSE_OFFSETS[0];
  const last=PULSE_OFFSETS.at(-1);
  // The four crests land on the impact beats; stop oscillating after the
  // final crest so the recovery cannot look like a fifth damage event.
  const strength=t<=last?1:1-smooth((t-last)/interval);
  const pulse=reduced?1:1+.35*Math.cos((t-PULSE_OFFSETS[0])*TAU/interval)*strength;
  const opacity=1-smooth((t-TIMING.charge-TIMING.travel-TIMING.hold)/TIMING.fade);
  return {phase:t<TIMING.charge?'charge':release<TIMING.travel?'travel':impact<TIMING.hold?'hold':t<TIMING.total?'fade':'done',
   charge:ease(t/TIMING.charge),extension:ease(release/TIMING.travel),pulse,opacity,
   impact:impact>=0?clamp(impact/(TIMING.hold+TIMING.fade)):0,hit:pulseIndex>=0,pulseIndex,hitAge};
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
  const age='hitCount' in fx?(Number.isFinite(fx.lastImpactAt)?now-fx.lastImpactAt:Infinity):sample(t).hitAge;
  const tremor=age>=0&&age<130?Math.sin(age*.095)*2.6*(1-age/130)*blend:0;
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
 // Feather the longitudinal end of each layer; no opaque polygon edge at
 // the collision point. The same ramp works at every aim angle and range.
 function tipGradient(ctx,x,y,endX,endY,color,start){
  const g=ctx.createLinearGradient(x,y,endX,endY);
  g.addColorStop(0,color);g.addColorStop(start,color);
  g.addColorStop(mix(start,1,.58),color+'70');g.addColorStop(1,color+'00');
  return g;
 }
 function impactBloom(ctx,x,y,w,alpha){
  if(!(w>0)||!(alpha>0))return;
  const r=w*1.72;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,255,255,1)');
  g.addColorStop(.15,'rgba(225,255,255,.95)');
  g.addColorStop(.35,'rgba(100,237,255,.70)');
  g.addColorStop(.62,'rgba(14,174,255,.34)');
  g.addColorStop(.83,'rgba(9,100,255,.10)');
  g.addColorStop(1,'rgba(0,81,255,0)');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 }
 function envelope(ctx,x,y,dx,dy,ux,uy,width,color,t,reduced,alpha,tipStart){
  if(width<.1||Math.hypot(dx,dy)<.01)return;
  const segments=24;
  // Each envelope closes at a single rounded nose, NOT a transverse edge.
  // The longitudinal transparency and the radial cap overlap this geometry
  // throughout travel, including the brief interval before hitCount updates.
  const half=(k)=>{
   const q=clamp((k-tipStart)/(1-tipStart));
   const rounded=Math.sqrt(Math.max(0,1-q*q));
   return width*.5*(.42+.58*smooth(k/.28))*(reduced?1:1+.105*Math.sin(k*TAU*2-t*.024))*rounded;
  };
  ctx.globalAlpha=alpha;ctx.fillStyle=tipGradient(ctx,x,y,x+dx,y+dy,color,tipStart);ctx.beginPath();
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
  // Fade over approximately one beam width, capped for short casts so the
  // palm remains readable. No changes to actual range or collision.
  const tipStart=1-Math.min(.68,Math.max(.18,w*1.10/Math.max(1,Math.hypot(ex,ey))));
  const tipVisibility=k=>smooth((1-k)/(1-tipStart));
  // Deep blue edge, charged cyan envelope, hot compressed core. The outer
  // glow is wider but translucent, preserving readability of nearby units.
  envelope(ctx,x,y,ex,ey,ux,uy,w*2.46,'#0958ed',t,reduced,.12*fade,tipStart);
  envelope(ctx,x,y,ex,ey,ux,uy,w*1.72,'#086df9',t,reduced,.34*fade,tipStart);
  envelope(ctx,x,y,ex,ey,ux,uy,w*1.23,'#0fbaff',t,reduced,.91*fade,tipStart);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.78,'#7cf6ff',t,reduced,.97*fade,tipStart);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.43,'#eaffff',t,reduced,fade,tipStart);
  envelope(ctx,x,y,ex,ey,ux,uy,w*.18,'#ffffff',t,reduced,fade,tipStart);
  const kick=s.hit&&!reduced?1-smooth(s.hitAge/105):0;
  impactBloom(ctx,endX,endY,w*(1+.12*kick),fade*smooth(s.extension/.14)*(.76+.22*kick));
  sphere(ctx,x,y,w*.42,.88*fade);
  // Intertwined flowing streams travel around the core; no sprite baking.
  for(let i=0;i<3&&Math.hypot(ex,ey)>=.01;i++){
   ctx.globalAlpha=(i===1?.66:.41)*fade;ctx.strokeStyle=tipGradient(ctx,x,y,endX,endY,i===1?'#ffffff':'#71eeff',tipStart);ctx.lineWidth=1.4+i*.36;
   ctx.beginPath();
   for(let j=0;j<=16;j++){
    const k=j/16,angle=k*TAU*2+i*TAU/3-(reduced?0:t*.021);
    const offset=Math.sin(angle)*w*(.34+.27*smooth(k/.3))*Math.sqrt(tipVisibility(k));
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
   ctx.globalAlpha=(.22+.42*Math.sin(k*Math.PI))*fade*tipVisibility(k/Math.max(.001,s.extension));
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
   ctx.globalAlpha=(.26+.60*Math.sin(k*Math.PI))*fade*tipVisibility(k/Math.max(.001,s.extension));
   const tail=6+i%6*2.2;
   line(ctx,px,py,px-ux*tail-uy*side*3,py-uy*tail+ux*side*3,.9+(i%4)*.55,i%3===0?'#ffffff':'#64eaff');
  }
  if(s.hit){
   const age=s.hitAge,k=clamp(age/205);
   // Each real hit restarts a short radial burst, rather than the old
   // continuous independent ring cycles. The final hit fades to silence.
   if(age<205){
    for(let i=0;i<3;i++){
     const p=reduced?.46:clamp((age-i*18)/205);
     if(!reduced&&age<i*18)continue;
     ctx.globalAlpha=(1-k)*(.65-i*.11)*fade;ctx.strokeStyle=i%2?'#dcffff':'#43dfff';ctx.lineWidth=2.4*(1-p)+.7;
     ctx.beginPath();ctx.arc(fx.to.x,fx.to.y,w*(.38+p*1.50+i*.09),0,TAU);ctx.stroke();
    }
    for(let i=0;i<18;i++){
     const a=i*2.39996+(s.pulseIndex%4)*.33,ageP=reduced?.36:clamp(age/(155+i%4*14));
     const c=Math.cos(a),n=Math.sin(a),r=w*(.22+ageP*1.68);
     ctx.globalAlpha=(1-ageP)*.94*fade;
     line(ctx,fx.to.x+c*r,fx.to.y+n*r,fx.to.x+c*(r+5+(i%5)*2),fx.to.y+n*(r+5+(i%5)*2),1.1+(i%3)*.48,i%3?'#6feaff':'#ffffff');
    }
   }
  }
 }
 function draw(ctx,fx,now,reduced=false){
  const t=now-fx.start;if(t<0||t>=TIMING.total)return;
  const s=sample(t,reduced);
  // Runtime effects use actual accepted impact callbacks (including timer
  // jitter and KO cancellation); pure previews use the scheduled clock.
  if('hitCount' in fx){
   s.hit=fx.hitCount>0;s.pulseIndex=fx.hitCount-1;
   s.hitAge=Number.isFinite(fx.lastImpactAt)?Math.max(0,now-fx.lastImpactAt):Infinity;
  }
  ctx.save();
  try{
   if(s.phase==='charge')drawCharge(ctx,fx,t,s,reduced);
   else drawBeam(ctx,fx,t,s,reduced);
  }finally{ctx.restore()}
 }
 root.BlazingNioBeam=Object.freeze({timing:TIMING,pulseOffsets:PULSE_OFFSETS,sample,camera,draw});
})(typeof window==='object'?window:globalThis);


