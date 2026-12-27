// Original procedural UI art for Blazing Battle. No raster reference is sampled.
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');
const out = process.argv[2] || path.join(__dirname, '../assets/ui/combat/lacquer-rail-v1');
fs.mkdirSync(out, { recursive: true });
function art(name, w, h, draw) {
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  fs.writeFileSync(path.join(out, name + '.png'), canvas.toBuffer('image/png'));
}
const gradient = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0,y0,x1,y1);
  stops.forEach(([at,col]) => g.addColorStop(at,col));
  return g;
};
const metal = (ctx,h,tone) => gradient(ctx,0,0,0,h, tone==='gold' ? [
  [0,'#f4dda5'],[.14,'#80613a'],[.45,'#b39664'],[.68,'#52402a'],[.95,'#e5ba73'],[1,'#f0d49a']
] : tone==='cyan' ? [
  [0,'#d1fbff'],[.2,'#539aa6'],[.48,'#2e5e6c'],[.83,'#6ddbea'],[1,'#c4f4ef']
] : [
  [0,'#8e8170'],[.12,'#514d46'],[.5,'#373b3d'],[.8,'#655e50'],[1,'#9a8565']
]);
function grain(ctx,w,h,strength=.032){
  let t=12703;const rnd=()=>((t=(t*1664525+1013904223)>>>0)/4294967296);
  const data=ctx.getImageData(0,0,w,h);
  for(let i=0;i<data.data.length;i+=4){
    if(!data.data[i+3])continue;
    const n=(rnd()-.5)*255*strength;
    for(let k=0;k<3;k++)data.data[i+k]=Math.max(0,Math.min(255,data.data[i+k]+n));
  }
  ctx.putImageData(data,0,0);
}
art('lacquer',512,128,(c,w,h)=>{
  c.fillStyle=gradient(c,0,0,0,h,[[0,'#191b1e'],[.05,'#101215'],[.22,'#080a0c'],[.5,'#16181b'],[.79,'#08090b'],[1,'#141517']]);c.fillRect(0,0,w,h);
  grain(c,w,h,.047);
});
art('ripple-engraving',480,132,(c,w,h)=>{
  const step=96, rise=29;
  c.lineCap='round';
  // Staggered overlapping shell-shaped waves, with each front shell clearing
  // the arcs behind it. Delicate recess and warm metallic catchlight.
  for(let row=-1;row<=5;row++){
    const y=34+row*rise, offset=(row%2+2)%2?step/2:0;
    for(let x=-step;x<=w+step;x+=step){
      const cx=x+offset;
      c.save();c.globalCompositeOperation='destination-out';c.fillStyle='#fff';c.beginPath();c.arc(cx,y,step/2,Math.PI,2*Math.PI);c.lineTo(cx+step/2,y+1);c.lineTo(cx-step/2,y+1);c.closePath();c.fill();c.restore();
      for(let k=0;k<5;k++){
        const rad=step/2-k*8.4;
        c.beginPath();c.arc(cx,y+1.1,rad,Math.PI*1.04,Math.PI*1.96);c.strokeStyle='rgba(0,0,0,.66)';c.lineWidth=2.8;c.stroke();
        c.beginPath();c.arc(cx,y,rad,Math.PI*1.04,Math.PI*1.96);
        c.strokeStyle=gradient(c,cx-rad,y-rad,cx+rad,y,[[0,'rgba(169,130,70,.18)'],[.46,'rgba(235,198,137,.69)'],[.72,'rgba(113,85,49,.45)'],[1,'rgba(180,151,103,.23)']]);c.lineWidth=1.45;c.stroke();
      }
    }
  }
});
function seatPath(c,w,h){
  c.beginPath();c.moveTo(5,h-6);c.bezierCurveTo(36,h-6,48,h-13,68,h-43);c.bezierCurveTo(87,25,115,5,151,5);
  c.lineTo(w-5,5);c.bezierCurveTo(w-56,5,w-65,h-8,w-122,h-6);c.closePath();
}
for(const tone of ['normal','gold','cyan']){
  art('seat-'+tone,512,112,(c,w,h)=>{
    c.save();seatPath(c,w,h);
    c.fillStyle=gradient(c,0,0,0,h,[[0,tone==='cyan'?'#294048':tone==='gold'?'#28251e':'#202126'],[.07,'#161719'],[.18,'#101113'],[.55,'#090b0d'],[.86,'#101214'],[1,'#1b1a19']]);c.fill();
    c.shadowColor=tone==='gold'?'#f1c57c72':tone==='cyan'?'#77dcef62':'transparent';c.shadowBlur=tone==='normal'?0:5;
    c.strokeStyle=metal(c,h,tone);c.lineWidth=tone==='normal'?1.7:2.5;c.stroke();c.shadowBlur=0;c.restore();
    // Fine inner upper highlight, narrowing away from the focal portrait.
    c.save();seatPath(c,w,h);c.clip();
    c.beginPath();c.moveTo(150,8);c.lineTo(w-10,8);c.strokeStyle=gradient(c,145,0,w,0,[[0,tone==='gold'?'#ebce91bb':tone==='cyan'?'#92dfedaa':'#d1c5af55'],[.75,'#8c755a44'],[1,'#ffffff00']]);c.lineWidth=1;c.stroke();c.restore();
    grain(c,w,h,.026);
  });
}
function portraitPath(c,w,h){
  c.beginPath();c.moveTo(4,h-4);c.bezierCurveTo(24,h-6,32,h-37,44,h-75);c.bezierCurveTo(53,25,65,4,91,4);
  c.lineTo(w-4,4);c.bezierCurveTo(w-14,26,w-24,68,w-44,96);c.bezierCurveTo(w-55,h-8,w-82,h-4,w-103,h-4);c.closePath();
}
art('portrait-mask',192,128,(c,w,h)=>{portraitPath(c,w,h);c.fillStyle='#fff';c.fill()});
for(const tone of ['normal','gold','cyan']){
  art('portrait-rim-'+tone,192,128,(c,w,h)=>{
    portraitPath(c,w,h);c.strokeStyle=metal(c,h,tone);c.lineWidth=tone==='normal'?2:3;c.stroke();
    c.save();portraitPath(c,w,h);c.clip();c.beginPath();c.moveTo(88,8);c.lineTo(w-9,8);c.strokeStyle=tone==='gold'?'#e8c995a0':tone==='cyan'?'#bcecf2a0':'#ffffff55';c.lineWidth=1;c.stroke();c.restore();
  });
}
function actionPath(c,w,h){
  c.beginPath();c.moveTo(w*.25,5);c.quadraticCurveTo(w*.19,5,w*.14,h*.22);c.lineTo(5,h*.78);c.quadraticCurveTo(0,h-5,w*.09,h-5);
  c.lineTo(w*.75,h-5);c.quadraticCurveTo(w*.86,h-5,w*.91,h*.68);c.lineTo(w-5,h*.21);c.quadraticCurveTo(w+2,5,w*.9,5);c.closePath();
}
for(const tone of ['normal','gold','cyan']){
  art('jutsu-'+tone,288,116,(c,w,h)=>{
    actionPath(c,w,h);c.fillStyle=gradient(c,0,0,0,h,[[0,tone==='cyan'?'#45818c':tone==='gold'?'#4b4231':'#343435'],[.09,tone==='cyan'?'#294951':tone==='gold'?'#2d2720':'#252526'],[.22,tone==='cyan'?'#183840':'#161719'],[.8,tone==='cyan'?'#244954':'#0b0d10'],[1,'#222325']]);c.fill();
    c.strokeStyle=metal(c,h,tone);c.lineWidth=3;c.stroke();
    c.save();actionPath(c,w,h);c.clip();c.beginPath();c.moveTo(w*.26,10);c.lineTo(w*.88,10);c.strokeStyle=tone==='normal'?'#b4aba070':'#f6dfae80';c.lineWidth=1.2;c.stroke();c.restore();
    grain(c,w,h,.03);
  });
}
art('turn-tab',256,48,(c,w,h)=>{
  c.beginPath();c.moveTo(3,h-3);c.bezierCurveTo(29,h-3,21,5,78,5);
  c.lineTo(w-4,5);c.bezierCurveTo(w-30,5,w-22,h-4,w-58,h-4);c.closePath();
  c.fillStyle=gradient(c,0,0,0,h,[[0,'#f2da9d'],[.18,'#d7b373'],[.55,'#e0c18a'],[1,'#9e7545']]);c.fill();
  c.strokeStyle='#eacb94';c.lineWidth=1.4;c.stroke();grain(c,w,h,.025);
});
art('utility-shell',112,112,(c,w,h)=>{
  c.beginPath();c.moveTo(24,4);c.lineTo(w-7,4);c.quadraticCurveTo(w-3,4,w-3,11);c.lineTo(w-3,h-26);c.lineTo(w-27,h-4);c.lineTo(8,h-4);c.quadraticCurveTo(4,h-4,4,h-9);c.lineTo(4,24);c.closePath();
  c.fillStyle=gradient(c,0,0,0,h,[[0,'#282a2d'],[.07,'#18191b'],[.7,'#0d0f12'],[1,'#232023']]);c.fill();
  c.strokeStyle=metal(c,h,'normal');c.lineWidth=2.2;c.stroke();grain(c,w,h,.025);
});
console.log('Authored '+fs.readdirSync(out).filter(f=>f.endsWith('.png')).length+' original lacquer HUD art assets.');
