import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const file=path.join(process.cwd(),'dist','index.html');
let html=await fs.readFile(file,'utf8');
const fail=message=>{throw new Error('Animation quality: '+message)};

const runtime=String.raw`
const BB_ANIMATION_QUALITY_RUNTIME=(()=>{
 const specs=Object.freeze({
   Scorpion:Object.freeze({
     idle:{root:'assets/characters/scorpion/sprites/runtime/idle',count:6},
     run:{root:'assets/characters/scorpion/sprites/runtime/run',count:12},
     attack:{root:'assets/characters/scorpion/sprites/runtime/attack/basic',count:6},
     recoil:{root:'assets/characters/scorpion/sprites/runtime/v2/recoil',count:12}
   }),
   Mashle:Object.freeze({
     idle:{root:'assets/characters/mashle/sprites/runtime/v2/idle',count:12},
     run:{root:'assets/characters/mashle/sprites/runtime/v2/run',count:12},
     attack:{root:'assets/characters/mashle/sprites/runtime/v2/attack',count:12},
     recoil:{root:'assets/characters/mashle/sprites/runtime/v2/recoil',count:12}
   })
 });
 const cache=new Map();
 const paths=(name,kind)=>{
   const spec=specs[name]?.[kind];if(!spec)return [];
   return Array.from({length:spec.count},(_,index)=>spec.root+'/frame_'+String(index+1).padStart(2,'0')+'.png?motionQuality=v4');
 };
 const ready=frame=>frame?.complete&&frame.naturalWidth>0&&frame.naturalHeight>0;
 const median=values=>{const list=[...values].sort((a,b)=>a-b);if(!list.length)return 0;const mid=Math.floor(list.length/2);return list.length%2?list[mid]:(list[mid-1]+list[mid])/2;};
 const loadImage=src=>new Promise(resolve=>{const image=new Image();image.decoding='async';image.addEventListener('load',()=>resolve(image),{once:true});image.addEventListener('error',()=>resolve(null),{once:true});image.src=src;});
 const measure=(source,name,kind,index)=>{
   const width=source.naturalWidth||512,height=source.naturalHeight||768;
   const probe=document.createElement('canvas');probe.width=width;probe.height=height;
   const pctx=probe.getContext('2d',{willReadFrequently:true});pctx.drawImage(source,0,0,width,height);
   const imageData=pctx.getImageData(0,0,width,height),pixels=imageData.data,columns=new Uint32Array(width),runs=[];
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){const p=(y*width+x)*4;if(pixels[p+3]>12)columns[x]++;}
   let x=0;while(x<width){while(x<width&&columns[x]===0)x++;if(x>=width)break;const start=x;let mass=0;while(x<width&&columns[x]>0){mass+=columns[x];x++;}runs.push({start,end:x-1,mass});}
   const main=runs.length?runs.reduce((best,run)=>run.mass>best.mass?run:best,runs[0]):null;
   const junk=main?runs.filter(run=>run!==main&&(run.start<=Math.max(3,width*.04)||run.end>=width-1-Math.max(3,width*.04))&&run.mass<main.mass*.14&&(run.end-run.start+1)<width*.14):[];
   for(const run of junk)for(let y=0;y<height;y++)for(let cx=run.start;cx<=run.end;cx++){const p=(y*width+cx)*4;pixels[p]=pixels[p+1]=pixels[p+2]=pixels[p+3]=0;}
   let minX=width,minY=height,maxX=-1,maxY=-1;
   for(let p=0;p<pixels.length;p+=4){if(pixels[p+3]<=12)continue;const px=(p/4)%width,py=Math.floor((p/4)/width);if(px<minX)minX=px;if(px>maxX)maxX=px;if(py<minY)minY=py;if(py>maxY)maxY=py;}
   if(maxX<minX||maxY<minY)return null;
   if(minX<=1||maxX>=width-2||minY<=1||maxY>=height-2)console.warn('[BlazingBattle] source frame reaches canvas edge',name,kind,index+1);
   return {width,height,minX,minY,maxX,maxY,bodyW:maxX-minX+1,bodyH:maxY-minY+1,centerX:(minX+maxX+1)/2,bottomY:maxY+1,junk};
 };
 const normalizedSequence=(name,kind)=>{
   const key=name+':'+kind;if(cache.has(key))return cache.get(key);
   const sources=paths(name,kind),outputs=sources.map(()=>new Image());cache.set(key,outputs);
   (async()=>{
     const metrics=[];
     for(let index=0;index<sources.length;index++){
       const source=await loadImage(sources[index]);
       if(!source){metrics.push(null);continue;}
       try{metrics.push(measure(source,name,kind,index));}catch(error){console.warn('[BlazingBattle] motion measure fallback',name,kind,index+1,error);metrics.push(null);}
     }
     const valid=metrics.filter(Boolean);if(!valid.length){sources.forEach((src,index)=>outputs[index].src=src);return;}
     const maxBodyH=Math.max(...valid.map(frame=>frame.bodyH)),maxBodyW=Math.max(...valid.map(frame=>frame.bodyW));
     const sequenceCenterX=median(valid.map(frame=>frame.centerX)),sequenceBottomY=median(valid.map(frame=>frame.bottomY));
     const targetHeight=600,maxWidth=kind==='attack'?448:kind==='run'?440:420;
     const sequenceFit=Math.min(1.60,targetHeight/maxBodyH,maxWidth/maxBodyW);
     const sequenceDx=Math.round(256-sequenceCenterX*sequenceFit),sequenceDy=Math.round(700-sequenceBottomY*sequenceFit);
     // Second pass renders one frame at a time with ONE transform for the whole
     // animation. Never recenter or rescale individual poses. This preserves
     // authored body motion while removing the scale pumping / anchor wobble.
     for(let index=0;index<metrics.length;index++){
       const frame=metrics[index],output=outputs[index];if(!frame){output.src=sources[index];continue;}
       const source=await loadImage(sources[index]);if(!source){output.src=sources[index];continue;}
       const probe=document.createElement('canvas');probe.width=frame.width;probe.height=frame.height;
       const pctx=probe.getContext('2d');pctx.drawImage(source,0,0,frame.width,frame.height);
       for(const run of frame.junk||[])pctx.clearRect(run.start,0,run.end-run.start+1,frame.height);
       const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;const ctx=canvas.getContext('2d');
       ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(probe,0,0,frame.width,frame.height,sequenceDx,sequenceDy,frame.width*sequenceFit,frame.height*sequenceFit);
       await new Promise(resolve=>canvas.toBlob(blob=>{if(!blob){output.src=sources[index];resolve();return;}const url=URL.createObjectURL(blob);output.addEventListener('load',()=>{URL.revokeObjectURL(url);resolve();},{once:true});output.addEventListener('error',()=>resolve(),{once:true});output.src=url;},'image/png'));
     }
     console.info('[BlazingBattle] sequence-normalized motion',name,kind,{sequenceFit,sequenceCenterX,sequenceBottomY,maxBodyH,maxBodyW,frames:valid.length});
   })();
   return outputs;
 };
 const idle=name=>{const frames=normalizedSequence(name,'idle');return name==='Scorpion'&&frames.length===6?[...frames,...frames.slice(1,-1).reverse()]:frames;};
 const run=name=>normalizedSequence(name,'run');
 const basic=name=>normalizedSequence(name,'attack');
 const recoil=name=>normalizedSequence(name,'recoil');
 const api=Object.freeze({has:name=>Object.prototype.hasOwnProperty.call(specs,name),idle,run,basic,recoil,ready});
 window.BlazingAnimationQuality=api;return api;
})();
`;

const idleAt=html.indexOf('function unitIdleFrames(name){');
if(idleAt<0)fail('unitIdleFrames anchor missing');
if(!html.includes('const BB_ANIMATION_QUALITY_RUNTIME=(()=>{'))html=html.slice(0,idleAt)+runtime+'\n'+html.slice(idleAt);

const idlePrefix='function unitIdleFrames(name){';
const qualityIdlePrefix="function unitIdleFrames(name){const bbQualityRun=BB_ANIMATION_QUALITY_RUNTIME.has(name)&&S?.drag&&S?.dragUnitName===name?BB_ANIMATION_QUALITY_RUNTIME.run(name):null;const bbQualityIdle=BB_ANIMATION_QUALITY_RUNTIME.has(name)?BB_ANIMATION_QUALITY_RUNTIME.idle(name):null;const bbQualityRunReady=bbQualityRun?.every(BB_ANIMATION_QUALITY_RUNTIME.ready);const bbQualityIdleReady=bbQualityIdle?.every(BB_ANIMATION_QUALITY_RUNTIME.ready);if(bbQualityRunReady)return bbQualityRun;if(bbQualityIdleReady)return bbQualityIdle;";
if(!html.includes('const bbQualityRun=BB_ANIMATION_QUALITY_RUNTIME.has(name)'))html=html.replace(idlePrefix,qualityIdlePrefix);

html=html.replace('const uploadedRun=UPLOADED_CHARACTER_MOTION.has(name)&&S?.drag&&S?.dragUnitName===name?UPLOADED_CHARACTER_MOTION.run(name):null;','const uploadedRun=!BB_ANIMATION_QUALITY_RUNTIME.has(name)&&UPLOADED_CHARACTER_MOTION.has(name)&&S?.drag&&S?.dragUnitName===name?UPLOADED_CHARACTER_MOTION.run(name):null;');
html=html.replace('const uploadedIdle=UPLOADED_CHARACTER_MOTION.has(name)?UPLOADED_CHARACTER_MOTION.idle(name):null;','const uploadedIdle=!BB_ANIMATION_QUALITY_RUNTIME.has(name)&&UPLOADED_CHARACTER_MOTION.has(name)?UPLOADED_CHARACTER_MOTION.idle(name):null;');

const attackPrefix='function unitAttackFrames(name,kind){';
const qualityAttackPrefix="function unitAttackFrames(name,kind){const bbQualityBasic=kind!=='jutsu'&&kind!=='special'&&BB_ANIMATION_QUALITY_RUNTIME.has(name)?BB_ANIMATION_QUALITY_RUNTIME.basic(name):null;if(bbQualityBasic?.every(BB_ANIMATION_QUALITY_RUNTIME.ready))return bbQualityBasic;";
if(!html.includes('const bbQualityBasic='))html=html.replace(attackPrefix,qualityAttackPrefix);
html=html.replace("const uploadedBasicFrames=UPLOADED_CHARACTER_MOTION.has(name)&&kind!=='jutsu'&&kind!=='special'?UPLOADED_CHARACTER_MOTION.basic(name):null;","const uploadedBasicFrames=!BB_ANIMATION_QUALITY_RUNTIME.has(name)&&UPLOADED_CHARACTER_MOTION.has(name)&&kind!=='jutsu'&&kind!=='special'?UPLOADED_CHARACTER_MOTION.basic(name):null;");

const cadenceRx=/const septemberRunning=SEPTEMBER27_BODY_RUNTIME\.has\(name\)&&S\?\.drag&&S\?\.dragUnitName===name;\s*const idleMs=\(obitoRunning\|\|itachiRunning\|\|uploadedRunning\|\|septemberRunning\)\?85:SEPTEMBER27_BODY_RUNTIME\.has\(name\)\?270:/;
if(cadenceRx.test(html))html=html.replace(cadenceRx,"const septemberRunning=SEPTEMBER27_BODY_RUNTIME.has(name)&&S?.drag&&S?.dragUnitName===name;\n const bbQualityRunning=BB_ANIMATION_QUALITY_RUNTIME.has(name)&&S?.drag&&S?.dragUnitName===name;\n const idleMs=bbQualityRunning?72:(name==='Egyptian Gaara'&&septemberRunning)?72:(obitoRunning||itachiRunning||uploadedRunning||septemberRunning)?85:name==='Solar Pharaoh Naruto'?(canonicalUnit('naruto_solar')?.animation_standard?.animations?.idle?.frame_ms??270):SEPTEMBER27_BODY_RUNTIME.has(name)?270:");
else if(!html.includes('const bbQualityRunning=BB_ANIMATION_QUALITY_RUNTIME.has(name)'))fail('motion cadence anchor missing');

// The uploaded chain-spear atlas does not match the intended attack. Keep the
// projectile layer continuous and connected to Scorpion's hand until replacement
// authored VFX is approved.
const spearRx=/}else if\(f\.kind==='uploadedScorpionSpear'\)\{[\s\S]*?(?=}else if\(f\.kind==='iceProjectile'\)\{)/;
const spearRenderer=String.raw`}else if(f.kind==='uploadedScorpionSpear'){
     /* bbScorpionChainV5: continuous hand-connected rope spear */
     const t=clamp((performance.now()-f.start)/Math.max(1,f.duration),0,1),ease=1-Math.pow(1-t,2.5),from=f.from,to=f.to;
     const tipX=from.x+(to.x-from.x)*ease,tipY=from.y+(to.y-from.y)*ease,dx=tipX-from.x,dy=tipY-from.y,len=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
     ctx.save();ctx.imageSmoothingEnabled=true;ctx.lineCap='round';ctx.lineJoin='round';
     const links=Math.max(5,Math.min(34,Math.floor(len/7.5)));
     for(let n=0;n<=links;n++){const p=n/links,cx=from.x+dx*p,cy=from.y+dy*p+Math.sin(p*Math.PI*2.5+t*3)*.9*(1-p);ctx.save();ctx.translate(cx,cy);ctx.rotate(angle+(n%2?0:Math.PI/2));ctx.strokeStyle=n%3===0?'rgba(226,172,88,.98)':'rgba(86,61,43,.98)';ctx.lineWidth=1.15;ctx.beginPath();ctx.ellipse(0,0,3.5,1.55,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
     ctx.translate(tipX,tipY);ctx.rotate(angle);ctx.shadowColor='rgba(255,132,20,.48)';ctx.shadowBlur=3;ctx.fillStyle='#c8a15b';ctx.strokeStyle='#3a2920';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(4,-5.2);ctx.lineTo(-7,-2.1);ctx.lineTo(-11,0);ctx.lineTo(-7,2.1);ctx.lineTo(4,5.2);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    `;
if(spearRx.test(html))html=html.replace(spearRx,spearRenderer);
else if(!html.includes('bbScorpionChainV5'))fail('Scorpion spear renderer anchor missing');

html=html.replace('releaseDelay=360,flightDuration=420,impactHold=260','releaseDelay=350,flightDuration=390,impactHold=250');
html=html.replace('releaseDelay=330,flightDuration=360,impactHold=250','releaseDelay=350,flightDuration=390,impactHold=250');
html=html.replace("state.attackPose[unitName]={kind:'basic_attack',start:performance.now(),duration:releaseDelay+flightDuration+impactHold,frameMs:95};","state.attackPose[unitName]={kind:'basic_attack',start:performance.now(),duration:releaseDelay+flightDuration+impactHold,frameMs:80,frameSequence:[0,1,2,3,4,4,5,5,5,5]};");
html=html.replace("state.attackPose[unitName]={kind:'basic_attack',start:performance.now(),duration:releaseDelay+flightDuration+impactHold,frameMs:72,frameSequence:[0,1,2,3,4,4,4,4,5,5]};","state.attackPose[unitName]={kind:'basic_attack',start:performance.now(),duration:releaseDelay+flightDuration+impactHold,frameMs:80,frameSequence:[0,1,2,3,4,4,5,5,5,5]};");

for(const marker of ['BB_ANIMATION_QUALITY_RUNTIME','sequenceFit','sequenceCenterX','bbQualityRunning','bbScorpionChainV5','motionQuality=v4'])if(!html.includes(marker))fail('missing '+marker);
for(const [index,script] of [...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)].map(match=>match[1]).filter(code=>code.trim()).entries()){
  try{new vm.Script(script,{filename:`animation-quality-${index}.js`})
  }catch(error){fail(`generated inline script ${index} has invalid syntax: ${error.message}`)}
}
await fs.writeFile(file,html);
console.log('Animation Quality PASS: shared sequence scale + anchor, low-memory two-pass normalization, safe Scorpion sources, 12-frame Scorpion/Mashle runs, connected spear presentation.');
