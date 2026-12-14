import fs from 'node:fs/promises';
import { buildPreviewAccountModules, withPreviewShell } from './widescreen-preview-entry.mjs';

const portrait = await fs.readFile('dist/index.html', 'utf8');
await buildPreviewAccountModules();
const preview = withPreviewShell(portrait);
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
