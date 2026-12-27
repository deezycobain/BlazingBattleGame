import fs from 'node:fs/promises';

export function replaceOne(html, from, to) {
  if (html.split(from).length !== 2) throw Error('Preview anchor needs to occur once: ' + from);
  return html.replace(from, () => to);
}

export function withPreviewShell(html, arena = false) {
  const attributes = arena ? ' data-bb-widescreen data-bb-ironveil' : ' data-bb-widescreen data-bb-v09-shell';
  const head = `<head>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#100c12">
<meta name="bb-build" content="V0.10.15-viewport-qa.1">
<link rel="manifest" href="widescreen.webmanifest">
<link rel="stylesheet" href="runtime/ui/widescreen/layout.css">
<link rel="stylesheet" href="runtime/ui/widescreen/landscape-hub.css">
<link rel="stylesheet" href="runtime/ui/widescreen/cinematic-home.css">
<script src="runtime/ui/widescreen/preview-session.js"></script>
<script defer src="runtime/ui/widescreen/display.js"></script>`;
  html = replaceOne(html, '<head>', head);
  html = html.replace('<html', '<html' + attributes);
  if (!arena) html = replaceOne(html, 'version:"v0.8.0"', 'version:"v0.10.3"');
  html = html.replace(',user-scalable=no,viewport-fit=cover', ',viewport-fit=cover');
  html = replaceOne(html, 'src="runtime/core/starter-collection.js"', 'src="runtime/core/starter-collection-preview.js"');
  html = replaceOne(html, 'src="runtime/modes/battle-economy.js"', 'src="runtime/modes/battle-economy-preview.js"');
  return replaceOne(html, 'el.textContent=String(summonEmbers);', "el.textContent=window.BlazingPreview.qa?'∞':String(summonEmbers);");
}

// Dedicated install pages let Safari retain the explicit QA identity without a query string.
export function asQaPreview(html, arena = false) {
  const manifest = arena ? 'ironveil' : 'widescreen';
  html = replaceOne(html, '<html data-bb-widescreen', '<html data-bb-preview-qa data-bb-widescreen');
  html = replaceOne(html, 'href="' + manifest + '.webmanifest"', 'href="' + manifest + '-qa.webmanifest"');
  return replaceOne(html, '<head>', '<head>\n<meta name="apple-mobile-web-app-title" content="Blazing Battle QA">');
}

export async function buildPreviewAccountModules() {
  const collection = 'dist/runtime/core/starter-collection';
  const originalCollection = await fs.readFile(collection + '.js', 'utf8');
  await fs.writeFile(collection + '-preview.js', replaceOne(originalCollection, 'function testOwnership(state){', `function testOwnership(state){
 // Preview QA ownership also applies when a character-specific test is enabled.
 if(window.BlazingPreview?.qa){
  const available=Object.values(window.BLAZING_UNIT_DATA||{}).filter(unit=>unit?.id&&unit.role==='playable');
  return {...state,owned:clean([...(state?.owned||[]),...available.map(unit=>unit.id)])};
 }`));
  const economy = 'dist/runtime/modes/battle-economy';
  const originalEconomy = await fs.readFile(economy + '.js', 'utf8');
  await fs.writeFile(economy + '-preview.js', replaceOne(originalEconomy, 'function spendEmbers(amount){', 'function spendEmbers(amount){\n  if(window.BlazingPreview?.qa)return true;'));
}

