(()=>{
'use strict';
const isolatedTest=new URLSearchParams(location.search).get('bbMaouTest')==='1';
window.BB_MAOU_TEST=isolatedTest
 || Boolean(window.BlazingPreview?.arena && window.BlazingPreview.qa);
if(!window.BB_MAOU_TEST||(window.BlazingPreview?.unified&&!isolatedTest))return;
window.BB_MAOU_ISOLATED=true;
// Run before all account systems, including the existing animation QA namespace.
const proto=Storage.prototype,get=proto.getItem,set=proto.setItem,remove=proto.removeItem;
const prefix='blazing.maou.qa.v1:',key=k=>prefix+String(k);
proto.getItem=function(k){return get.call(this,this===localStorage?key(k):k)};
proto.setItem=function(k,v){return set.call(this,this===localStorage?key(k):k,v)};
proto.removeItem=function(k){return remove.call(this,this===localStorage?key(k):k)};
proto.clear=function(){for(let i=this.length-1;i>=0;i--){const k=this.key(i);if(this!==localStorage||k?.startsWith(prefix))remove.call(this,k)}};
})();
