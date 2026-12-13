import fs from 'node:fs/promises';

const portrait = await fs.readFile('dist/index.html', 'utf8');
const head = '<head>';
if (portrait.split(head).length !== 2) throw Error('Widescreen preview needs one document head');

const previewHead = `<head>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#100c12">
<link rel="manifest" href="widescreen.webmanifest">
<link rel="stylesheet" href="runtime/ui/widescreen/layout.css">
<script defer src="runtime/ui/widescreen/display.js"></script>`;
const preview = portrait.replace(head, previewHead).replace('<html', '<html data-bb-widescreen');
await fs.writeFile('dist/widescreen.html', preview);
await fs.writeFile('dist/widescreen.webmanifest', JSON.stringify({
  name: 'Blazing Battle Widescreen',
  short_name: 'Blazing Battle',
  id: './widescreen.html',
  start_url: './widescreen.html',
  scope: './',
  display: 'standalone',
  orientation: 'landscape',
  background_color: '#100c12',
  theme_color: '#100c12'
}, null, 2));
console.log('Generated full-game widescreen entry.');
