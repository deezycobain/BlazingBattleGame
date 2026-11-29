(()=>{
'use strict';
// Intake contract only. No frames are generated or requested until art is approved.
const specs=Object.freeze({
 'Sub-Zero':Object.freeze({id:'subzero',approved:false,count:8,frameMs:100,root:'assets/characters/subzero/sprites/runtime/movement/general_run/'}),
 'Senku':Object.freeze({id:'senku',approved:false,count:8,frameMs:100,root:'assets/characters/senku/sprites/runtime/movement/general_run/'})
});
const cache=new Map();
function frames(name){const spec=specs[name];if(!spec?.approved)return null;if(!cache.has(name))cache.set(name,Array.from({length:8},(_,i)=>{const img=new Image();img.src=spec.root+'frame_'+String(i+1).padStart(2,'0')+'.png';return img}));const images=cache.get(name);return images.every(i=>i.complete&&i.naturalWidth>0)?images:null}
window.BlazingGeneralMovement=Object.freeze({specs,frames});
})();
