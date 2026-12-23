import fs from 'node:fs/promises';
import { asQaPreview, buildPreviewAccountModules, withPreviewShell } from './widescreen-preview-entry.mjs';

const portrait = await fs.readFile('dist/index.html', 'utf8');
await buildPreviewAccountModules();
const preview = withPreviewShell(portrait);
await fs.writeFile('dist/widescreen.html', preview);
await fs.writeFile('dist/widescreen-qa.html', asQaPreview(preview));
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
await fs.writeFile('dist/widescreen-qa.webmanifest', JSON.stringify({
  ...manifest,
  name: 'Blazing Battle Widescreen QA',
  short_name: 'Blazing QA',
  id: './widescreen-qa.html',
  start_url: './widescreen-qa.html',
}, null, 2));
for (const qa of [false, true]) {
  const start = qa ? './ironveil-qa.html' : './ironveil-layered.html';
  await fs.writeFile(qa ? 'dist/ironveil-qa.webmanifest' : 'dist/ironveil.webmanifest', JSON.stringify({
    ...manifest,
    name: qa ? 'Blazing Battle Arena QA' : 'Blazing Battle Arena',
    short_name: qa ? 'Blazing QA' : 'Blazing Battle',
    id: start,
    start_url: start,
  }, null, 2));
}
console.log('Generated full-game widescreen entry.');
