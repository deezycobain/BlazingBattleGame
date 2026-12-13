import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

// Only create an experimental sibling of the fully built game.
// Never rewrite the canonical portrait index or existing runtime modules.
const dist=path.join(process.cwd(),'dist');
let html=await fs.readFile(path.join(dist,'index.html'),'utf8');
const replaceOne=(from,to,label)=>{
 const count=html.split(from).length-1;
 if(count!==1)throw new Error('Landscape experiment: expected one '+label+', found '+count);
 html=html.replace(from,()=>to);
};
const replaceRegex=(rx,to,label)=>{
 const hits=[...html.matchAll(new RegExp(rx.source,rx.flags.includes('g')?rx.flags:rx.flags+'g'))];
 if(hits.length!==1)throw new Error('Landscape experiment: expected one '+label+', found '+hits.length);
 html=html.replace(rx,()=>to);
};
replaceRegex(/const LOGICAL_W\s*=\s*480\s*,\s*LOGICAL_H\s*=\s*720\s*;/,'const LOGICAL_W=BBViewport.combat.width,LOGICAL_H=BBViewport.combat.height;','logical canvas dimensions');
replaceRegex(/const BATTLE_BOUNDS\s*=\s*\{[^}\n]+\};/,'const BATTLE_BOUNDS={...BBViewport.combat.bounds};','battlefield floor bounds');
replaceRegex(/const MAP_ZOOM\s*=\s*[\d.]+;/,'const MAP_ZOOM=1;','map zoom');

replaceOne('function fresh(){\n',[
 'function fresh(){',
 ' const state=bbLandscapeOriginalFresh();',
 ' const players=[[260,350],[340,430],[235,490]];',
 ' const enemies=[[590,315],[700,385],[570,460],[790,485]];',
 ' state.pairs.forEach((p,i)=>{const a=players[i%players.length];p.x=a[0];p.y=a[1]});',
 ' state.enemies.forEach((e,i)=>{const a=enemies[i%enemies.length];e.x=a[0];e.y=a[1]});',
 " state.bbRunMode='landscape';",
 " state.log='IRONVEIL BRIDGE — Widescreen combat experiment';",
 ' return state;',
 '}',
 'function bbLandscapeOriginalFresh(){\n'
].join('\n'),'fresh battle formation');

replaceRegex(/function setBattleMap\(kind,\s*stage\s*=\s*1\)\s*\{/,[
 'function setBattleMap(kind,stage=1){',
 " const fallback='assets/maps/experiments/ironveil-bridge-preview.webp';",
 ' const src=window.BB_LANDSCAPE_MAP||fallback;',
 ' const img=LEVEL1_PORTRAIT_MAP;',
 ' img.onerror=()=>{img.onerror=null;img.src=fallback;cvs.style.backgroundImage="url("+fallback+")";};',
 ' cvs.style.backgroundImage="url("+src+")";',
 ' if(img.src!==new URL(src,location.href).href)img.src=src;',
 ' return src;',
 '}',
 'function bbLandscapeOriginalSetBattleMap(kind,stage=1){'
].join('\n'),'map selector');

replaceOne('function startBattle(kind){',"function startBattle(kind){\n kind='level';",'regular battle entry');
replaceRegex(/S\.bbRunMode\s*=\s*boss\?'castle':'road';\s*if\(!boss\)\{/,
 "S.bbRunMode='landscape';\n   if(S.bbRunMode==='road'&&!boss){",'disable Road persistence for isolated experiment');

// Keep the shared results module unchanged; generate a sibling with experiment replay.
const resultsPath='runtime/ui/battle/match-results.js';
const results=await fs.readFile(path.join(dist,resultsPath),'utf8');
const resultsAnchor="else add('RETURN TO MENU','primary',returnHome);";
if(results.split(resultsAnchor).length!==2)throw Error('Landscape experiment: results replay anchor changed');
await fs.writeFile(path.join(dist,'runtime/ui/battle/match-results-landscape.js'),results.replace(resultsAnchor,"else if(mode==='landscape'){actions.classList.add('two');add('REPLAY','primary',()=>launch('road'));add('RETURN TO MENU','',returnHome)}else add('RETURN TO MENU','primary',returnHome);"));
replaceOne('src="'+resultsPath+'"','src="runtime/ui/battle/match-results-landscape.js"','isolated results module');

const viewport=await fs.readFile(new URL('./landscape/viewport.js',import.meta.url),'utf8');
const head='<script>'+viewport+'</script><script id="bb-landscape-storage">'+[
 "document.documentElement.dataset.bbLandscape='v1';",
 "window.BB_LANDSCAPE_MAP='assets/maps/experiments/ironveil-bridge-preview.webp';",
 "(()=>{const p=Storage.prototype,prefix='bbFoundationV1:',get=p.getItem,set=p.setItem,remove=p.removeItem,key=p.key,len=Object.getOwnPropertyDescriptor(p,'length')?.get;",
 "p.getItem=function(k){return get.call(this,prefix+String(k))};",
 "p.setItem=function(k,v){return set.call(this,prefix+String(k),v)};",
 "p.removeItem=function(k){return remove.call(this,prefix+String(k))};",
 "p.clear=function(){const keys=[];for(let i=0,n=len?len.call(this):this.length;i<n;i++){const k=key.call(this,i);if(k?.startsWith(prefix))keys.push(k)}for(const k of keys)remove.call(this,k)};",
 "})();"
].join('\n')+'</script>';
replaceOne('<head>','<head>'+head,'isolated experiment initialization');

const css=await fs.readFile(new URL('./landscape/layout.css',import.meta.url),'utf8');
replaceOne('</head>','<style id="bb-landscape-style">'+css+'</style></head>','landscape CSS');

const launcher=[
 '<section id="bbLandscapeLauncher" aria-label="Landscape combat experiment">',
 '<div class="bb-landscape-panel"><h1>IRONVEIL BRIDGE</h1><p>Landscape Foundation V1 · Existing Blazing Battle combat</p>',
 '<p class="bb-rotate">Rotate your device to landscape to begin.</p>',
 '<button id="bbLandscapeStart" type="button">START TEST BATTLE</button>',
 '<label for="bbLandscapeMapFile">LOAD FULL-RES MAP</label><input id="bbLandscapeMapFile" type="file" accept="image/png,image/webp,image/jpeg">',
 '<p id="bbLandscapeMapStatus" role="status">Bundled low-resolution art preview. Optional: choose the original map image.</p>',
 '<p><a href="index.html" style="color:#ddd">Return to normal game</a></p></div></section>',
 '<script id="bb-landscape-launcher">',
 "(()=>{const launch=document.getElementById('bbLandscapeLauncher'),start=document.getElementById('bbLandscapeStart'),picker=document.getElementById('bbLandscapeMapFile'),status=document.getElementById('bbLandscapeMapStatus');",
 "const root=document.getElementById('battleScreen');let objectUrl=null,loading=false;",
 "const {fit}=window.BBViewport;",
 "const sync=()=>{launch.hidden=!!root?.classList.contains('active');start.disabled=loading||innerWidth<innerHeight||!window.BlazingBattleEntry?.startRoad;fit()};",
 "start.addEventListener('click',()=>{if(start.disabled)return;window.BlazingBattleEntry.startRoad()});",
 "picker.addEventListener('change',async()=>{const file=picker.files?.[0];if(!file)return;loading=true;sync();const next=URL.createObjectURL(file),img=new Image();try{img.src=next;await img.decode();if(img.naturalWidth/img.naturalHeight<1.4)throw Error('Choose a wide map image');if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=next;window.BB_LANDSCAPE_MAP=next;launch.style.backgroundImage='linear-gradient(90deg,#050709e8,#05070970),url('+next+')';status.textContent='Loaded '+file.name+' ('+img.naturalWidth+' × '+img.naturalHeight+')';}catch(e){URL.revokeObjectURL(next);status.textContent='Map not loaded: '+e.message}finally{loading=false;sync()}});",
 "new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});window.addEventListener('resize',sync,{passive:true});window.visualViewport?.addEventListener('resize',sync,{passive:true});",
 "window.BB_LANDSCAPE_TEST=Object.freeze({fit,snapshot:()=>({width:W,height:H,bounds:{...BATTLE_BOUNDS},map:window.BB_LANDSCAPE_MAP,mode:S.bbRunMode,players:S.pairs.map(p=>({x:p.x,y:p.y})),enemies:S.enemies.map(e=>({x:e.x,y:e.y})),mapReady:LEVEL1_PORTRAIT_MAP.complete&&LEVEL1_PORTRAIT_MAP.naturalWidth>0})});",
 "sync();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});})();",
 '</script>'
].join('\n');
replaceRegex(/<\/body>\s*<\/html>\s*$/,launcher+'</body></html>','test launcher');
for(const code of [...html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim()))new vm.Script(code);
await fs.access(path.join(dist,'assets/maps/experiments/ironveil-bridge-preview.webp'));
await fs.writeFile(path.join(dist,'landscape.html'),html);
console.log('Landscape experiment generated landscape.html; portrait index unchanged.');
