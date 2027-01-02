(()=>{
  'use strict';
  const encounterGroups=new Map();

  class BlazingFrameRuntime{
    static loadFrames(paths,{defer=false}={}){
      const create=src=>{
        const img=new Image();
        img.src=src;
        return img;
      };
      if(!defer)return (paths||[]).map(create);

      // Keep frame arrays compatible with renderers and readiness checks. The
      // first read starts the complete sequence, including checks using every().
      let images;
      const frames=new Array(paths.length);
      for(let index=0;index<paths.length;index++){
        Object.defineProperty(frames,index,{
          enumerable:true,
          get(){
            images??=paths.map(create);
            return images[index];
          }
        });
      }
      return frames;
    }

    static registerEncounterFrames(name,getFrames){
      if(!encounterGroups.has(name))encounterGroups.set(name,[]);
      encounterGroups.get(name).push(getFrames);
    }

    static encounterFrames(name){
      return (encounterGroups.get(name)||[]).map(getFrames=>getFrames());
    }

    static frameAt(frames,{elapsedMs=0,frameMs=100,loop=false}={}){
      if(!Array.isArray(frames)||!frames.length)return null;
      const safeFrameMs=Math.max(1,Number(frameMs)||100);
      const raw=Math.max(0,Math.floor((Number(elapsedMs)||0)/safeFrameMs));
      const index=loop?raw%frames.length:Math.min(frames.length-1,raw);
      return frames[index]||null;
    }

    static progress(start,duration,now=performance.now()){
      const d=Math.max(1,Number(duration)||1);
      return Math.max(0,Math.min(1,(now-(Number(start)||0))/d));
    }
  }

  window.BlazingFrameRuntime=BlazingFrameRuntime;
})();
