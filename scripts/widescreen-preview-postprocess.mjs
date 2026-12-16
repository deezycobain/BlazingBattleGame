import fs from 'node:fs/promises';
import { buildPreviewAccountModules, withPreviewShell } from './widescreen-preview-entry.mjs';

const portrait = await fs.readFile('dist/index.html', 'utf8');
await buildPreviewAccountModules();
const preview = withPreviewShell(portrait);
await fs.writeFile('dist/widescreen.html', preview);
const manifest = {
  name: 'Blazing Battle Widescreen',
  short_name: 'Blazing Battle',
  id: './widescreen.html',
  start_url: './widescreen.html',
  scope: './',
  display: 'standalone',
  orientation: 'landscape',
  background_color: '#100c12',
  theme_color: '#100c12'
};
await fs.writeFile('dist/widescreen.webmanifest', JSON.stringify(manifest, null, 2));
for (const qa of [false, true]) {
  const start = './ironveil-layered.html' + (qa ? '?qa=1' : '');
  await fs.writeFile(qa ? 'dist/ironveil-qa.webmanifest' : 'dist/ironveil.webmanifest', JSON.stringify({
    ...manifest,
    name: qa ? 'Blazing Battle Ironveil QA' : 'Blazing Battle Ironveil',
    id: start,
    start_url: start,
  }, null, 2));
}
console.log('Generated full-game widescreen entry.');
