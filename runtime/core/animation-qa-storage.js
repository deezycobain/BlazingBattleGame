(()=>{
'use strict';
if(new URLSearchParams(location.search).get('bbAnimationTest')!=='1')return;
// All QA progression, rewards, ownership and Road attempts live in a separate namespace.
// Team storage already has a public QA key; leave that key stable for existing QA saves.
const proto=Storage.prototype,get=proto.getItem,set=proto.setItem,remove=proto.removeItem;
const key=k=>String(k)==='blazingBattle.animationTestTeam.v1'?String(k):'blazing.qa.v1:'+String(k);
proto.getItem=function(k){return get.call(this,this===localStorage?key(k):k)};
proto.setItem=function(k,v){return set.call(this,this===localStorage?key(k):k,v)};
proto.removeItem=function(k){return remove.call(this,this===localStorage?key(k):k)};
proto.clear=function(){for(let i=this.length-1;i>=0;i--){const k=this.key(i);if(this!==localStorage||k?.startsWith('blazing.qa.v1:')||k==='blazingBattle.animationTestTeam.v1')remove.call(this,k)}};
})();
