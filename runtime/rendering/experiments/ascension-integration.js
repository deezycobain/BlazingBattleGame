// Presentation-only adapter. Load after Nio beam, Ascension VFX and V1 camera wrapper.
(function(root){'use strict';
const beam=root.BlazingNioBeam,vfx=root.BlazingAscensionVfx;
if(!beam||!vfx||typeof beam.draw!=='function')return;
const originalDraw=beam.draw;
let current=null;
function clear(){current=null;vfx.end()}
function draw(ctx,fx,now,reduced){
 // Existing authoritative beam drawing always executes unchanged.
 originalDraw(ctx,fx,now,reduced);
 if(!fx||reduced||!vfx.config().enabled){if(current)clear();return}
 if(root.BlazingBattlePause?.isPaused?.()){vfx.pause(now);return}
 vfx.resume(now);
 if(!current||current.fx!==fx||current.start!==fx.start){clear();current={fx,start:fx.start};vfx.begin('nio:kamehameha',fx,fx.start)}
 // Reuse the exact transform/coordinate space of the original beam renderer.
 vfx.render(ctx,now);
 if(now-fx.start>=beam.timing.total)clear();
}
root.BlazingNioBeam=Object.freeze({...beam,draw});
root.BlazingAscensionIntegration=Object.freeze({clear});
root.addEventListener?.('bb:road-reset-restored',clear);
root.addEventListener?.('bb:arena-assets-failed',clear);
root.addEventListener?.('pagehide',clear);
})(typeof window==='object'?window:globalThis);
