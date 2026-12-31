(() => {
  'use strict';
  // The art is static; classify shadow pixels once on entry (not once per frame).
  // Map-specific luminance and blue-minus-red thresholds distinguish cast shadow
  // from dark red leaves, warm soil, and regular floor texture. The sampled map
  // is identical to the static CSS plate and the cinematic camera source.
  const COLUMNS = 256, ROWS = 144, LEVELS = 8, MAX_PIXELS = 3_000_000;
  let mask = null, lightMask = null, profile = null, enabled = true, worldWidth = 960, worldHeight = 540, worldLeft = 0;
  let cache = new Map(), pixels = 0, hits = 0, misses = 0;
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
  const smooth = t => { t=clamp(t); return t*t*(3-2*t); };

  const rgb=hex=>[1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16)/255);

  function mapProfile(lighting,id){
    const palette=window.BlazingArenaLightingProfiles?.[id];
    if(!palette)return lighting;
    const ambient=rgb(palette.ambientColor),light=rgb(palette.lightColor);
    const bounce=palette.reflection?rgb(palette.reflection):[1,1,1];
    const grade=lighting?.colorGrade;
    // Keep the existing authored tint pass. A small, two-variant tile supplies
    // the added palette over the full-resolution underlying frame.
    const shade={color:id+'-shade',gains:ambient.map((v,i)=>1-2*palette.ambientIntensity*(1-v)+.12*(bounce[i]-.5))};
    const highlight={color:id+'-sun',gains:light.map((v,i)=>1+2*palette.lightIntensity*(v-.5)+.08*(ambient[i]-1))};
    const zones=(palette.zones??[]).map((zone,index)=>{
      const ambient=rgb(zone.ambient),bounce=rgb(zone.reflection);
      return {...zone,tint:{color:id+'-zone-'+index,gains:ambient.map((v,i)=>.66+.34*v+.57*bounce[i]-.25)}};
    });
    return {...lighting,zones,thresholds:lighting?.thresholds??[30,165,-8,28],palette:id,paletteTint:[shade,highlight],
      sampleGrade:grade??{key:'luma',thresholds:[-12,20,55,175]}};
  }
  function prepare(image, authored, width, height, left=0,id) {
    const lighting=mapProfile(authored,id);
    mask=null; lightMask=null; profile=null; cache.clear(); pixels=hits=misses=0;
    if (!lighting || !image?.naturalWidth || !image.naturalHeight) return false;
    const sample = document.createElement('canvas');
    sample.width=COLUMNS; sample.height=ROWS;
    try {
      const ctx=sample.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0,COLUMNS,ROWS);
      const {data}=ctx.getImageData(0,0,COLUMNS,ROWS);
      const [dark,light,warm,cool]=lighting.thresholds;
      const result=new Uint8Array(COLUMNS*ROWS);
      const grade=lighting.sampleGrade??lighting.colorGrade;
      const direct=grade?new Uint8Array(COLUMNS*ROWS):null;
      for(let i=0;i<result.length;i++){
        const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
        const luma=.2126*r+.7152*g+.0722*b;
        const shade=smooth((light-luma)/(light-dark))*smooth((b-r-warm)/(cool-warm));
        result[i]=Math.round(shade*255);
        if(direct){
          const [minWarm,fullWarm,minLight,fullLight]=grade.thresholds;
          // Violet ambient sources use floor brightness instead of a red/blue
          // threshold; daylight and sunset profiles use warm key separation.
          const key=grade.key==='luma'?1:smooth((r-b-minWarm)/(fullWarm-minWarm));
          direct[i]=Math.round(255*key*smooth((luma-minLight)/(fullLight-minLight)));
        }
      }
      mask=result; lightMask=direct; profile=lighting; worldWidth=width; worldHeight=height; worldLeft=left;
      return true;
    } catch(error) {
      console.warn('Arena environmental lighting unavailable; retaining original sprite lighting.',error);
      return false;
    } finally { sample.width=sample.height=1; }
  }

  function sampleAt(map,x,y) {
    if(!enabled||!map||!Number.isFinite(x)||!Number.isFinite(y))return 0;
    // World coordinates before device scale, viewport centering and shot zoom.
    // Ground foot position stays constant during jump/lift and camera transforms.
    const px=clamp((x-worldLeft)/worldWidth*(COLUMNS-1),0,COLUMNS-1);
    const py=clamp(y/worldHeight*(ROWS-1),0,ROWS-1);
    const x0=Math.floor(px), y0=Math.floor(py), x1=Math.min(x0+1,COLUMNS-1), y1=Math.min(y0+1,ROWS-1);
    const tx=px-x0,ty=py-y0;
    const a=map[y0*COLUMNS+x0]*(1-tx)+map[y0*COLUMNS+x1]*tx;
    const b=map[y1*COLUMNS+x0]*(1-tx)+map[y1*COLUMNS+x1]*tx;
    return (a*(1-ty)+b*ty)/255;
  }

  const shadeAt=(x,y)=>sampleAt(mask,x,y);
  const sunlightAt=(x,y)=>sampleAt(lightMask,x,y);

  function zoneWeight(zone,x,y){
    if(!zone?.points?.length)return 0;
    let inside=false,closest=Infinity;
    const points=zone.points;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const ax=worldLeft+points[j][0]*worldWidth,ay=points[j][1]*worldHeight;
      const bx=worldLeft+points[i][0]*worldWidth,by=points[i][1]*worldHeight;
      const dx=bx-ax,dy=by-ay;
      if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
      const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
      closest=Math.min(closest,(x-ax-dx*t)**2+(y-ay-dy*t)**2);
    }
    const distance=Math.sqrt(closest)*(inside?1:-1);
    const directional=zone.direction?clamp(.85+.28*(
      ((x-worldLeft)/worldWidth-.5)*zone.direction[0]+(y/worldHeight-.5)*zone.direction[1]),.65,1):1;
    return zone.intensity*directional*smooth(.5+distance/(zone.transition*2));
  }

  function tinted(image,sx,sy,sw,sh,level,extra=null,ambient=null){
    let entries=cache.get(image);
    const key=[sx,sy,sw,sh,level,extra?.color,ambient?.color].join(':');
    if(entries?.has(key)){
      const found=entries.get(key);cache.delete(image);cache.set(image,entries);hits++;return found;
    }
    misses++;
    // Legacy profiles retain the original bitmap in sunlight; graded variants are bounded, small
    // cached surfaces (no Canvas filters, full-screen effects or per-frame reads).
    const john=typeof image.src==='string'&&/\/johnny_fore\//.test(image.src);
    const scale=Math.min(1,(extra?144:john?512:profile?.colorGrade?320:256)/Math.max(sw,sh));
    const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(sw*scale));c.height=Math.max(1,Math.round(sh*scale));
    const grade=extra?null:profile?.colorGrade;
    const ctx=c.getContext('2d',grade||extra?{willReadFrequently:true}:undefined);
    ctx.drawImage(image,sx,sy,sw,sh,0,0,c.width,c.height);
    if(grade||extra){
      // Multiplicative RGB grading, not a layer of flat paint. Black outlines
      // stay black, and the sprite's alpha is never modified. Only cached
      // variants are read; never read a full combat canvas or the map per frame.
      const tile=ctx.getImageData(0,0,c.width,c.height), data=tile.data;
      const t=level/LEVELS;
      const gains=(grade?grade.shadow.map((v,i)=>v+(grade.sun[i]-v)*t):[1,1,1])
        .map((v,i)=>ambient?v*.68+ambient.gains[i]*.32:v*(extra?.gains[i]??1));
      for(let i=0;i<data.length;i+=4){
        if(!data[i+3])continue;
        data[i]*=gains[0];data[i+1]*=gains[1];data[i+2]*=gains[2];
      }
      ctx.putImageData(tile,0,0);
    }else{
      ctx.globalCompositeOperation='source-atop';
      ctx.globalAlpha=level/LEVELS*.48;
      ctx.fillStyle=profile.tint;ctx.fillRect(0,0,c.width,c.height);
    }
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
    if (!enabled||!image?.naturalWidth||!image.naturalHeight) return ctx.drawImage(image,...args);
    let sx=0,sy=0,sw=image.naturalWidth,sh=image.naturalHeight,dx,dy,dw,dh;
    if(args.length===4)[dx,dy,dw,dh]=args;
    else if(args.length===8)[sx,sy,sw,sh,dx,dy,dw,dh]=args;
    else return ctx.drawImage(image,...args);
    if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||sw<=0||sh<=0||dw<=0||dh<=0)return ctx.drawImage(image,...args);
    const ground=window.BlazingArenaAnchors?.ground(actor)??{x:actor.x,y:actor.y+12};
    const shade=shadeAt(ground.x,ground.y),sunlight=sunlightAt(ground.x,ground.y);
    const strength=clamp((profile?.ambient??0)+(profile?.amount??0)*shade,0,.48);
    const level=profile?.colorGrade?Math.round(sunlight*LEVELS):Math.round(strength/.48*LEVELS);
    const attack=window.BlazingArenaAttackLighting?.at(ground.x,ground.y);
    const palette=profile?.paletteTint?.[sunlight>=.5?1:0];
    // Multiplicative grades can bake the fixed palette mix into the same
    // cached frame. Zones and attack light still carry continuously varying alpha.
    const bakedPalette=profile?.colorGrade?palette:null;
    let normal;
    try{
      if(profile?.colorGrade||level)normal=tinted(image,sx,sy,sw,sh,level,null,bakedPalette);
    }catch{}
    if(normal)ctx.drawImage(normal,dx,dy,dw,dh);
    else ctx.drawImage(image,...args);
    if((!palette||bakedPalette)&&!attack&&!profile?.zones?.length)return;
    const alpha=ctx.globalAlpha;
    const overlay=(variant,amount)=>{
      if(!variant)return;
      const tile=tinted(image,sx,sy,sw,sh,0,variant);
      ctx.globalAlpha=alpha*amount;
      ctx.drawImage(tile,dx,dy,dw,dh);
    };
    try{
      if(!bakedPalette)overlay(palette,.32);
      for(const zone of profile?.zones??[]) {
        const strength=zoneWeight(zone,ground.x,ground.y);
        if(strength>.002)overlay(zone.tint,strength);
      }
      overlay(attack?.profile,attack?.strength);
    }catch{}finally{ctx.globalAlpha=alpha}
  }

  function capture(ctx,actor){
    if(!enabled||(!profile&&!window.BlazingArenaAttackLighting?.at(actor.x,actor.y+12)))return ctx;
    return new Proxy(ctx,{
      get(target,key){
        if(key==='drawImage')return (image,...args)=>draw(target,actor,image,...args);
        const v=Reflect.get(target,key,target);return typeof v==='function'?v.bind(target):v;
      },
      set(target,key,value){return Reflect.set(target,key,value,target);}
    });
  }
  window.BlazingArenaLighting=Object.freeze({
    prepare,mapProfile,shadeAt,sunlightAt,zoneWeight,draw,capture,setProjection(w,h,left){worldWidth=w;worldHeight=h;worldLeft=left;},setEnabled(value){enabled=Boolean(value);},
    get cast(){return profile?.cast;},
    snapshot(){return {ready:Boolean(mask),palette:profile?.palette??null,enabled,columns:COLUMNS,rows:ROWS,worldLeft,worldWidth,worldHeight,pixels,hits,misses};}
  });
})();



