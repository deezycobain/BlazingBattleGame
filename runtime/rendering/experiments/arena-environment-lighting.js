(() => {
  'use strict';
  // The art is static; classify shadow pixels once on entry (not once per frame).
  // Map-specific luminance and blue-minus-red thresholds distinguish cast shadow
  // from dark red leaves, warm soil, and regular floor texture. The sampled map
  // is identical to the static CSS plate and the cinematic camera source.
  const COLUMNS = 256, ROWS = 144, LEVELS = 8, MAX_PIXELS = 3_000_000;
  let mask = null, profile = null, enabled = true, worldWidth = 960, worldHeight = 540, worldLeft = 0;
  let cache = new Map(), pixels = 0, hits = 0, misses = 0;
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t=clamp(t); return t*t*(3-2*t); };

  function prepare(image, lighting, width, height, left=0) {
    mask=null; profile=null; cache.clear(); pixels=hits=misses=0;
    if (!lighting || !image?.naturalWidth || !image.naturalHeight) return false;
    const sample = document.createElement('canvas');
    sample.width=COLUMNS; sample.height=ROWS;
    try {
      const ctx=sample.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0,COLUMNS,ROWS);
      const {data}=ctx.getImageData(0,0,COLUMNS,ROWS);
      const [dark,light,warm,cool]=lighting.thresholds;
      const result=new Uint8Array(COLUMNS*ROWS);
      for(let i=0;i<result.length;i++){
        const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
        const luma=.2126*r+.7152*g+.0722*b;
        const shade=smooth((light-luma)/(light-dark))*smooth((b-r-warm)/(cool-warm));
        result[i]=Math.round(shade*255);
      }
      mask=result; profile=lighting; worldWidth=width; worldHeight=height; worldLeft=left;
      return true;
    } catch(error) {
      console.warn('Arena environmental lighting unavailable; retaining original sprite lighting.',error);
      return false;
    } finally { sample.width=sample.height=1; }
  }

  function shadeAt(x,y) {
    if(!enabled||!mask||!Number.isFinite(x)||!Number.isFinite(y))return 0;
    // World coordinates before device scale, viewport centering and shot zoom.
    // Ground foot position stays constant during jump/lift and camera transforms.
    const px=clamp((x-worldLeft)/worldWidth*(COLUMNS-1),0,COLUMNS-1);
    const py=clamp(y/worldHeight*(ROWS-1),0,ROWS-1);
    const x0=Math.floor(px), y0=Math.floor(py), x1=Math.min(x0+1,COLUMNS-1), y1=Math.min(y0+1,ROWS-1);
    const tx=px-x0,ty=py-y0;
    const a=mask[y0*COLUMNS+x0]*(1-tx)+mask[y0*COLUMNS+x1]*tx;
    const b=mask[y1*COLUMNS+x0]*(1-tx)+mask[y1*COLUMNS+x1]*tx;
    return (a*(1-ty)+b*ty)/255;
  }

  function tinted(image,sx,sy,sw,sh,level){
    let entries=cache.get(image);
    const key=[sx,sy,sw,sh,level].join(':');
    if(entries?.has(key)){
      const found=entries.get(key);cache.delete(image);cache.set(image,entries);hits++;return found;
    }
    misses++;
    // Keep the original bitmap in sunlight; shaded variants are bounded, small
    // cached surfaces (no Canvas filters, full-screen effects or per-frame reads).
    const scale=Math.min(1,256/Math.max(sw,sh));
    const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(sw*scale));c.height=Math.max(1,Math.round(sh*scale));
    const ctx=c.getContext('2d');
    ctx.drawImage(image,sx,sy,sw,sh,0,0,c.width,c.height);
    ctx.globalCompositeOperation='source-atop';
    ctx.globalAlpha=level/LEVELS*.48;
    ctx.fillStyle=profile.tint;ctx.fillRect(0,0,c.width,c.height);
    if(!entries)entries=new Map();
    entries.set(key,c);cache.delete(image);cache.set(image,entries);pixels+=c.width*c.height;
    while(pixels>MAX_PIXELS){
      const [oldImage,oldEntries]=cache.entries().next().value;
      const [oldKey,old]=oldEntries.entries().next().value;
      pixels-=old.width*old.height;old.width=old.height=1;oldEntries.delete(oldKey);
      if(!oldEntries.size)cache.delete(oldImage);
    }
    return c;
  }
  function draw(ctx,actor,image,...args){
    if (!enabled||!profile||!image?.naturalWidth||!image.naturalHeight) return ctx.drawImage(image,...args);
    let sx=0,sy=0,sw=image.naturalWidth,sh=image.naturalHeight,dx,dy,dw,dh;
    if(args.length===4)[dx,dy,dw,dh]=args;
    else if(args.length===8)[sx,sy,sw,sh,dx,dy,dw,dh]=args;
    else return ctx.drawImage(image,...args);
    if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||sw<=0||sh<=0||dw<=0||dh<=0)return ctx.drawImage(image,...args);
    const shade=shadeAt(actor.x,actor.y+12);
    const strength=clamp(profile.ambient+profile.amount*shade,0,.48);
    const level=Math.round(strength/.48*LEVELS);
    if(!level)return ctx.drawImage(image,...args);
    try { const tile=tinted(image,sx,sy,sw,sh,level);ctx.drawImage(tile,dx,dy,dw,dh); }
    catch { ctx.drawImage(image,...args); }
  }
  function capture(ctx,actor){
    if(!enabled||!profile)return ctx;
    return new Proxy(ctx,{
      get(target,key){
        if(key==='drawImage')return (image,...args)=>draw(target,actor,image,...args);
        const v=Reflect.get(target,key,target);return typeof v==='function'?v.bind(target):v;
      },
      set(target,key,value){return Reflect.set(target,key,value,target);}
    });
  }
  window.BlazingArenaLighting=Object.freeze({
    prepare,shadeAt,draw,capture,setProjection(w,h,left){worldWidth=w;worldHeight=h;worldLeft=left;},setEnabled(value){enabled=Boolean(value);},
    get cast(){return profile?.cast;},
    snapshot(){return {ready:Boolean(mask),enabled,columns:COLUMNS,rows:ROWS,worldLeft,worldWidth,worldHeight,pixels,hits,misses};}
  });
})();
