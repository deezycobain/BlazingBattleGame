import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { createIronveilEntry } from './ironveil-layered-entry.mjs';
import { asQaPreview } from './widescreen-preview-entry.mjs';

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
replaceRegex(/const LOGICAL_W\s*=\s*480\s*,\s*LOGICAL_H\s*=\s*720\s*;/,'const LOGICAL_W=960,LOGICAL_H=540;','logical canvas dimensions');
replaceRegex(/const BATTLE_BOUNDS\s*=\s*\{[^}\n]+\};/,'const BATTLE_BOUNDS={left:30,right:W-30,top:275,bottom:H-28};','battlefield floor bounds');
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

// The generated landscape games have a dedicated map pool. Retire every
// portrait path before the browser can preload it (including inactive boss
// and Road metadata). The shared portrait game remains available only at its
// separate legacy entry for regression/rollback.
const retiredMapPattern=/assets\/maps\/(?:level|boss|blazing-road)\/[\w.-]+\.(?:png|webp|jpe?g)/g;
const landscapeBackup='assets/maps/experiments/ironveil-bridge-preview.webp';
const retireMapPaths=source=>source.replace(retiredMapPattern,landscapeBackup);
html=retireMapPaths(html);
// Old embedded asset registries may still have portrait art values. Route the
// legacy image objects to the landscape backup regardless of registry format.
html=html.replace(/window\.BLAZING_ASSETS\.maps\.(?:level1|anubisBoss)\b(?!\s*=(?!=))/g,JSON.stringify(landscapeBackup));
// Cover direct initializers backed by older extracted/embedded art as well.
html=html.replace(/((?:LEVEL1|ANUBIS)_PORTRAIT_MAP\.src\s*=\s*)(?!=)[^;\n]+/g,(_,lhs)=>lhs+JSON.stringify(landscapeBackup));
const portraitRoad='runtime/modes/blazing-road-content.js';
const landscapeRoad='runtime/modes/blazing-road-content-landscape.js';
await fs.writeFile(path.join(dist,landscapeRoad),retireMapPaths(await fs.readFile(path.join(dist,portraitRoad),'utf8')));
replaceOne('src="'+portraitRoad+'"','src="'+landscapeRoad+'"','retired Road map registry');

// Eliminate the original stage/boss selector entirely rather than keeping a
// callable retired-map path alongside the new function.
replaceRegex(/function setBattleMap\(kind,\s*stage\s*=\s*1\)\s*\{[\s\S]*?\n\}\nsetBattleMap\('level'\);/,[
 'function setBattleMap(kind,stage=1){',
 " const fallback='assets/maps/experiments/ironveil-bridge-preview.webp';",
 ' const src=window.BB_LANDSCAPE_MAP||fallback;',
 ' const img=LEVEL1_PORTRAIT_MAP;',
 ' img.onerror=()=>{img.onerror=null;img.src=fallback;cvs.style.backgroundImage="url("+fallback+")";};',
 ' cvs.style.backgroundImage="url("+src+")";',
 ' if(img.src!==new URL(src,location.href).href)img.src=src;',
 ' return src;',
 '}',
 "setBattleMap('level');"
].join('\n'),'landscape-only map selector');
if(retiredMapPattern.test(html))throw Error('Retired portrait map path leaked into landscape entry');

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

const layered = await createIronveilEntry(html);

const head='<script id="bb-landscape-storage">'+[
 "document.documentElement.dataset.bbLandscape='v1';",
 "window.BB_LANDSCAPE_MAP='assets/maps/experiments/ironveil-bridge-preview.webp';",
 "(()=>{const p=Storage.prototype,prefix='bbLandscapeV1:',get=p.getItem,set=p.setItem,remove=p.removeItem,key=p.key,len=Object.getOwnPropertyDescriptor(p,'length')?.get;",
 "p.getItem=function(k){return get.call(this,prefix+String(k))};",
 "p.setItem=function(k,v){return set.call(this,prefix+String(k),v)};",
 "p.removeItem=function(k){return remove.call(this,prefix+String(k))};",
 "p.clear=function(){const keys=[];for(let i=0,n=len?len.call(this):this.length;i<n;i++){const k=key.call(this,i);if(k?.startsWith(prefix))keys.push(k)}for(const k of keys)remove.call(this,k)};",
 "})();"
].join('\n')+'</script>';
replaceOne('<head>','<head>'+head,'isolated experiment initialization');

const css=[
 'html[data-bb-landscape],html[data-bb-landscape] body{margin:0!important;width:100%!important;height:100dvh!important;overflow:hidden!important;background:#08090a!important}',
 'html[data-bb-landscape] #battleScreen{width:100%!important;max-width:none!important;height:100dvh!important;min-height:0!important;overflow:hidden!important}',
 'html[data-bb-landscape] #battleScreen .wrap{width:100%!important;max-width:none!important;height:100dvh!important;min-height:0!important;box-sizing:border-box;flex-direction:row!important;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)!important;gap:0!important}',
 'html[data-bb-landscape] #bbBattleField{flex:1 1 auto!important;width:auto!important;min-width:0!important;height:100%!important;min-height:0!important}',
 'html[data-bb-landscape] #battleScreen #bbBattleField canvas#game{left:50%!important;top:50%!important;width:var(--bb-landscape-w,100%)!important;height:var(--bb-landscape-h,auto)!important;aspect-ratio:16/9!important;max-width:none!important;max-height:none!important;translate:-50% -50%!important;transform:none!important;scale:1!important;object-fit:contain!important}',
 'html[data-bb-landscape] #bbBattleDock{flex:0 0 clamp(114px,16vw,175px)!important;width:clamp(114px,16vw,175px)!important;height:100%!important;min-height:0!important;display:flex!important;flex-direction:column!important;padding:8px 6px 16px!important;border-top:0!important;border-left:2px solid #b9954b!important;overflow:hidden}',
 'html[data-bb-landscape] #bbBattleDock .bb-dock-turns{height:auto!important;flex-direction:column;align-items:stretch;gap:3px;flex:0 0 auto;padding-top:22px}',
 'html[data-bb-landscape] #bbBattleDock .bb-turn-label{flex:0 0 auto;min-height:10px}',
 'html[data-bb-landscape] #bbBattleDock .bb-turn-queue{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;overflow:hidden}',
 'html[data-bb-landscape] #bbBattleDock .bb-dock-team{flex:1 1 auto;flex-direction:column;align-items:center;justify-content:center;gap:3px;margin:0 auto!important;padding:0!important;min-height:0}',
 'html[data-bb-landscape] #bbBattleDock .bb-dock-unit{width:78px;height:clamp(48px,17vh,72px)}',
 'html[data-bb-landscape] #bbBattleDock .bb-dock-portrait{height:clamp(37px,13vh,58px);width:clamp(37px,13vh,58px)}',
 'html[data-bb-landscape] #bbBattleDock #bbBattlePauseButton{position:absolute!important;top:3px!important;right:5px!important;left:auto!important;bottom:auto!important;transform:none!important}',
 '#bbLandscapeLauncher{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;box-sizing:border-box;padding:20px;background:linear-gradient(90deg,#050709e8,#05070970),url("assets/maps/experiments/ironveil-bridge-preview.webp") center/cover;color:#fff;font:16px system-ui;text-align:center;overflow:auto}',
 '#bbLandscapeLauncher[hidden]{display:none!important}',
 '#bbLandscapeLauncher .bb-landscape-panel{max-width:520px;padding:20px;background:#101317e8;border:1px solid #777;border-radius:12px}',
 '#bbLandscapeLauncher h1{font-size:clamp(24px,5vw,42px);margin:0 0 6px;letter-spacing:.08em}',
 '#bbLandscapeLauncher p{margin:8px 0;font-size:13px;color:#ddd}',
 '#bbLandscapeLauncher button,#bbLandscapeLauncher label{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;margin:6px 4px;border:1px solid #c1b69a;border-radius:5px;background:#252b30;color:#fff;font-weight:700;cursor:pointer}',
 '#bbLandscapeLauncher button:disabled{opacity:.45;cursor:default}',
 '#bbLandscapeLauncher input{position:absolute;width:1px;height:1px;opacity:0}',
 '#bbLandscapeLauncher .bb-rotate{display:none}',
 '@media(orientation:portrait){#bbLandscapeLauncher .bb-rotate{display:block;color:#ffdca0}}',
 '@media(max-height:350px){html[data-bb-landscape] #bbBattleDock .bb-dock-turns{padding-top:12px}html[data-bb-landscape] #bbBattleDock .bb-dock-unit{height:48px}html[data-bb-landscape] #bbBattleDock .bb-dock-portrait{width:37px;height:37px}}'
].join('\n');
replaceOne('</head>','<style id="bb-landscape-style">'+css+'</style></head>','landscape CSS');

const launcher=[
 '<section id="bbLandscapeLauncher" aria-label="Landscape combat experiment">',
 '<div class="bb-landscape-panel"><h1>IRONVEIL BRIDGE</h1><p>Experimental widescreen battle · Existing Blazing Battle combat</p>',
 '<p class="bb-rotate">Rotate your device to landscape to begin.</p>',
 '<button id="bbLandscapeStart" type="button">START TEST BATTLE</button>',
 '<label for="bbLandscapeMapFile">LOAD FULL-RES MAP</label><input id="bbLandscapeMapFile" type="file" accept="image/png,image/webp,image/jpeg">',
 '<p id="bbLandscapeMapStatus" role="status">Bundled low-resolution art preview. Optional: choose the original map image.</p>',
 '<p><a href="index.html" style="color:#ddd">Return to normal game</a></p></div></section>',
 '<script id="bb-landscape-launcher">',
 "(()=>{const launch=document.getElementById('bbLandscapeLauncher'),start=document.getElementById('bbLandscapeStart'),picker=document.getElementById('bbLandscapeMapFile'),status=document.getElementById('bbLandscapeMapStatus');",
 "const root=document.getElementById('battleScreen');let observed=null,objectUrl=null,loading=false;",
 "const fit=()=>{const f=document.getElementById('bbBattleField');if(!f)return;const r=f.getBoundingClientRect();if(r.width<=0||r.height<=0)return;const w=Math.min(r.width,r.height*16/9),h=w*9/16;f.style.setProperty('--bb-landscape-w',w+'px');f.style.setProperty('--bb-landscape-h',h+'px');if(observed!==f){observed=f;new ResizeObserver(fit).observe(f)}};",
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
for(const code of [...layered.matchAll(/<script(?![^>]*application\/json)(?:[^>]*)>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim()))new vm.Script(code);
await fs.writeFile(path.join(dist,'landscape.html'),html);
await fs.writeFile(path.join(dist,'ironveil-layered.html'),layered);
await fs.writeFile(path.join(dist,'ironveil-qa.html'),asQaPreview(layered, true));
console.log('Landscape experiment generated landscape.html; portrait index unchanged.');
