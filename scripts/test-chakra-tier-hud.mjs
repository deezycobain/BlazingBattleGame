import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// Test the real HUD synchronizer in a minimal SVG/DOM stand-in, without art or browser setup.
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.classes=new Set;this.style={setProperty(){},removeProperty(){}};this.classList={add:x=>this.classes.add(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};this.namespaceURI='http://www.w3.org/2000/svg'}
 set className(v){this.classes=new Set(v.split(' '))}
 appendChild(n){n.parentNode=this;this.children.push(n);return n}
 replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 removeAttribute(k){delete this.attrs[k]}
 toggleAttribute(k,on){if(on)this.attrs[k]='';else delete this.attrs[k]}
 querySelectorAll(q){return this.children.flatMap(n=>[...((q.startsWith('.')?n.classes.has(q.slice(1)):n.tag===q)?[n]:[]),...n.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
}
const document={createElement:t=>new Node(t),createElementNS:(_,t)=>new Node(t),documentElement:{hasAttribute:()=>true}};
const art=JSON.parse(fs.readFileSync('assets/ui/combat/chakra-four-bubble-v3/manifest.json','utf8'));
for(const path of Object.values(art)){const b=fs.readFileSync(path);assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP')}
const window={BLAZING_UNIT_DATA:{},BB_CHAKRA_ART:art};
let now=0;
const context=vm.createContext({document,window,performance:{now:()=>now},landscape:{matches:true},reducedMotion:{matches:true}});
vm.runInContext(fs.readFileSync('runtime/combat/chakra-system.js','utf8'),context);
const full=fs.readFileSync('runtime/ui/battle/battle-dock.js','utf8');
// Verify the real arena codegen too; duplicate lexical names can pass raw syntax checks.
const generator=fs.readFileSync('scripts/arena-premium-hud.mjs','utf8')
 .replace(/^import[^\n]*\n/,'').replace('export function','function');
const generatorContext=vm.createContext({replaceOne:(source,before,after)=>{
 assert.equal(source.split(before).length,2,'unique arena HUD anchor');return source.replace(before,()=>after);
}});
vm.runInContext(generator,generatorContext);
new vm.Script(generatorContext.withArenaPremiumHud(full));
vm.runInContext(full.slice(full.indexOf('function chakraGradient('),full.indexOf('function statusLabel(')),context);
for(let i=0;i<48;i++)for(let rank=0;rank<4;rank++)assert.equal(context.bbChakraFrame((i+.01)*1000/12,rank),(i+rank*6)%24);
const root=new Node('button');
for(const n of ['bb-dock-portrait','bb-reserve-portrait']){const e=new Node('span');e.className=n;root.appendChild(e)}
const unit={name:'test',chakra:0,maxChakra:8};
const slots=()=>root.querySelectorAll('.bb-chakra-art-slot').sort((a,b)=>+a.dataset.rank-+b.dataset.rank);
const has=(n,k)=>n.getAttribute(k)!==null;
for(let value=0;value<=8;value++){
 unit.chakra=value;context.syncChakra(root,unit,null);
 const groups=slots();assert.equal(groups.length,4);
 assert.deepEqual(root.querySelectorAll('.bb-chakra-art-slot').map(g=>g.dataset.rank),['0','3','1','2']);
 assert.equal(has(root.querySelector('.bb-chakra-ready-halo'),'data-visible'),value===8);
 for(const [i,g] of groups.entries()){
  const filled=value>i,charged=value>=5+i;
  assert.equal(g.dataset.tier,charged?'charged':filled?'blue':'empty');
  assert.equal(has(g.querySelector('.bb-chakra-art-orb'),'data-visible'),filled);
  assert.equal(has(g.querySelector('.bb-chakra-art-ultimate'),'data-visible'),charged);
  assert.equal(has(g.querySelector('.bb-chakra-art-next'),'data-visible'),value<8&&i===value%4);
  assert.equal(g.querySelector('.bb-chakra-live-atlas').getAttribute('href'),art.blueAtlas);
  assert.equal(g.querySelector('.bb-chakra-art-orb').getAttribute('viewBox'),'-16 -16 160 160');
  for(const layer of ['orb','ultimate','next','preview'])for(const attr of ['x','y','width','height'])assert.equal(g.querySelector('.bb-chakra-art-'+layer).getAttribute(attr),g.querySelector('.bb-chakra-art-socket').getAttribute(attr));
 }
 for(let cost=1;cost<=value;cost++){
  context.syncChakra(root,unit,null,cost);assert.equal(unit.chakra,value);
  for(const [i,g] of slots().entries()){
   const level=v=>v>=5+i?2:v>=1+i?1:0,spend=level(value)>level(value-cost);
   assert.equal(has(g,'data-spend'),spend);assert.equal(has(g.querySelector('.bb-chakra-art-preview'),'data-visible'),spend);
   assert.equal(has(g,'data-dim'),!spend&&level(value)>0);
  }
 }context.syncChakra(root,unit,null);now+=400;
}
unit.chakra=0;context.syncChakra(root,unit,null);assert.ok(slots().every(g=>g.getAttribute('data-feedback')==='spend'));assert.equal(root.dataset.chakraChange,'spend');
now+=700;context.syncChakra(root,unit,null);assert.ok(slots().every(g=>!has(g,'data-feedback')));
unit.chakra=1;context.syncChakra(root,unit,null);assert.equal(slots()[0].getAttribute('data-feedback'),'gain');
for(const cost of [2,4,6,8]){
 const id='cost'+cost;window.BLAZING_UNIT_DATA[id]={id,display_name:id,combat:{chakra_max:8},abilities:{jutsu:{cost}}};
 const actor={name:id,unit_id:id,chakra:8,maxChakra:8,hp:100,maxHp:100};const C=window.BlazingChakra;
 C.initialize(actor);assert.ok(C.commit(actor,'turn'));assert.equal(actor.chakra,8-cost);assert.equal(C.complete(actor,'turn'),1);assert.equal(C.complete(actor,'turn'),0);
}
unit.maxChakra=10;unit.chakra=10;context.syncChakra(root,unit,null);assert.equal(root.querySelector('.bb-chakra-count').textContent,'10/10');assert.ok(has(root.querySelector('.bb-chakra-count'),'data-extra-capacity'));
console.log('V3 four-bubble HUD PASS: 0–8, cost preview, rim progression, gain/spend, exact cost, extra capacity');

