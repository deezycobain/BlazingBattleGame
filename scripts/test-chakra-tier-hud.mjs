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
const art=JSON.parse(fs.readFileSync('assets/ui/combat/chakra-bubbles-v1/manifest.json','utf8'));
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
const root=new Node('button');
for(const n of ['bb-dock-portrait','bb-reserve-portrait']){const e=new Node('span');e.className=n;root.appendChild(e)}
const unit={name:'test',chakra:0,maxChakra:8};
for(let value=0;value<=8;value++){
 unit.chakra=value;context.syncChakra(root,unit,null);
 const ring=root.querySelector('.bb-chakra-ring'),circles=ring.querySelectorAll('circle');
 assert.equal(circles.length,4);assert.equal(circles.filter(c=>c.classes.has('filled')).length,Math.min(value,4));
 assert.equal(circles.filter(c=>c.classes.has('crimson')).length,Math.max(0,value-4));
 assert.ok(circles.every(c=>+c.attrs.cy>31&&Math.abs(Math.hypot(+c.attrs.cx-31,+c.attrs.cy-31)-30.5)<.01),'lower semicircle');
 assert.ok(+circles[0].attrs.cy<50&&+circles[3].attrs.cy<50&&+circles[1].attrs.cy>59&&+circles[2].attrs.cy>59,'compact lower arc, inner orbs hug bottom');
 assert.ok(circles.slice(1).every((c,i)=>Math.hypot(+c.attrs.cx-+circles[i].attrs.cx,+c.attrs.cy-+circles[i].attrs.cy)<21),'tighter neighboring centers');
 const halo=ring.querySelector('.bb-chakra-ready-halo');
 assert.equal('data-visible' in halo.attrs,value===8);
 const groups=ring.querySelectorAll('.bb-chakra-art-slot');
 assert.equal(groups.length,4);
 assert.equal(ring.querySelectorAll('image').length,17);
 assert.equal(ring.querySelectorAll('.bb-chakra-art-glow').length,0);
 const ranks=[0,1,2,3];
 for(let i=0;i<4;i++){
  const tier=value>=5+ranks[i]?'crimson':value>=1+ranks[i]?'blue':'empty';
  assert.equal(groups[i].dataset.tier,tier,'left-to-right tier at charge '+value+' slot '+i);
  assert.equal(groups[i].querySelector('.bb-chakra-art-socket').getAttribute('href'),value===8?art.readySocket:art.socket);
  const orb=groups[i].querySelector('.bb-chakra-art-orb'),socket=groups[i].querySelector('.bb-chakra-art-socket');
  assert.equal(orb.querySelector('.bb-chakra-live-atlas').getAttribute('href'),tier==='crimson'?art.ultimateLive:tier==='blue'?art.regularLive:null);
  for(const [x,w] of [['x','width'],['y','height']])assert.ok(Math.abs(+orb.getAttribute(x)+ +orb.getAttribute(w)/2- +socket.getAttribute(x)- +socket.getAttribute(w)/2)<.0001);
  assert.equal(orb.getAttribute('width'),'19.5');assert.equal(socket.getAttribute('width'),'25.5');
  assert.ok(groups[i].querySelector('.bb-chakra-bezel-rim'));
  assert.equal(orb.getAttribute('viewBox'),'0 0 128 128');
  assert.equal(orb.getAttribute('overflow'),'hidden');
 }
}
for(const [charge,cost] of [[4,2],[5,4],[8,6],[8,8]]){
 unit.chakra=charge;context.syncChakra(root,unit,null,cost);
 const groups=root.querySelector('.bb-chakra-ring').querySelectorAll('.bb-chakra-art-slot');
 for(const [i,g] of groups.entries()){
  const rank=i,level=v=>v>=5+rank?2:v>=1+rank?1:0;
  const spend=level(charge-cost)<level(charge);
  assert.equal('data-spend' in g.attrs,spend);
  assert.equal(g.querySelector('.bb-chakra-art-preview').getAttribute('href'),spend?art.spendOutline:null);
  assert.equal(g.querySelector('.bb-chakra-live-atlas').getAttribute('href'),level(charge)===2?art.ultimateLive:level(charge)===1?art.regularLive:null);
 }
 context.syncChakra(root,unit,null,0);
 assert.ok(groups.every(g=>!('data-spend' in g.attrs)));
}
// Preview never creates a spend event. Actual tier loss retains its timed outline.
unit.chakra=4;context.syncChakra(root,unit,null);now+=1500;context.syncChakra(root,unit,null);
const slots=root.querySelector('.bb-chakra-ring').querySelectorAll('.bb-chakra-art-slot');
context.syncChakra(root,unit,null,4);
assert.ok(slots.every(g=>'data-spend' in g.attrs&&!('data-feedback' in g.attrs)));
context.syncChakra(root,unit,null,0);
unit.chakra=0;context.syncChakra(root,unit,null);
assert.ok(slots.every(g=>g.attrs['data-feedback']==='spend'&&g.dataset.tier==='empty'&&g.querySelector('.bb-chakra-live-atlas').getAttribute('href')===null&&g.querySelector('.bb-chakra-art-flash').getAttribute('href')===art.spendOutline));
now+=600;context.syncChakra(root,unit,null);
assert.ok(slots.every(g=>g.attrs['data-feedback']==='spend'));
now+=650;context.syncChakra(root,unit,null);
assert.ok(slots.every(g=>!('data-feedback' in g.attrs)&&g.querySelector('.bb-chakra-art-flash').getAttribute('href')===null));
unit.chakra=1;context.syncChakra(root,unit,null);
assert.equal(slots[0].attrs['data-feedback'],'gain');
assert.equal(slots[0].querySelector('.bb-chakra-art-flash').getAttribute('href'),art.flash);
now+=650;context.syncChakra(root,unit,null);
assert.equal(slots[0].attrs['data-feedback'],'gain');
now+=450;context.syncChakra(root,unit,null);
assert.ok(!('data-feedback' in slots[0].attrs));
const other={...unit};context.syncChakra(root,other,null);
assert.ok(slots.every(g=>!('data-feedback' in g.attrs)),'swap must not inherit feedback');
for(const cost of [2,4,6]){
 const id='cost'+cost;window.BLAZING_UNIT_DATA[id]={id,display_name:id,combat:{chakra_max:8},abilities:{jutsu:{cost}}};
 const actor={name:id,unit_id:id,chakra:8,maxChakra:8,hp:100,maxHp:100};const C=window.BlazingChakra;
 C.initialize(actor);assert.equal(C.cost(actor),cost);assert.equal(C.commit(actor,'cast'),true);
 assert.equal(actor.chakra,8-cost);assert.equal(C.complete(actor,'turn'),1);assert.equal(C.complete(actor,'turn'),0);
}
unit.maxChakra=10;unit.chakra=10;context.syncChakra(root,unit,null);
assert.equal(root.querySelector('.bb-chakra-count').textContent,'10/10');
assert.ok('data-extra-capacity' in root.querySelector('.bb-chakra-count').attrs);
console.log('Chakra tiers PASS: 0–8, four slots, variant costs 2/4/6, single turn gain, extra capacity');
