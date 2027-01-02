/** Read-only V0.11 artifact gate. Checks concrete local references, not inferred dynamic JS URLs. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { fighterRendererIssues } from './verify-fighter-renderer.mjs';
import {sourceOnlyDirectories} from './deployment-asset-policy.mjs';

const ENTRIES = ['index.html','widescreen.html','ironveil-qa.html','ironveil-layered.html',
  'widescreen-qa.html','legacy-portrait.html','legacy-widescreen.html','landscape.html'];
const MAP_IDS = ['ironveil','moonveil','ashline','crimson-beast-domain','valley-of-the-titans',
  'devastation','iron-court','eclipse-of-the-dunes','crimson-colossus','arcane-academy',
  'absolute-zero','tokyo-beyond','petrified-kingdom','nether-court','hollow-village','ashen-expanse','void-citadel','crimson-eclipse','imperial-district','astral-sanctuary','jade-sanctuary'];
const COMMON = { ashbound:'Ashbound Foot Soldier', cinder_brute:'Cinder Brute' };
const ORIGIN = 'https://artifact.invalid';
const HOME_HUD = 'runtime/ui/home/home-hud-scroll-runtime.js';
const HOME_REFERENCE = /assets\/ui\/home\/reference\//i;

function attributes(tag) {
  const result = Object.create(null);
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))
    result[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
  return result;
}

export async function verifyFinalArtifact(directory) {
  const root = path.resolve(directory);
  const errors = [], warnings = [], refs = new Set(), checked = new Map();
  const fail = (context, detail) => errors.push(context + ': ' + detail);
  for (const directory of sourceOnlyDirectories) {
    try {
      await fs.lstat(path.join(root, directory));
      fail('publication', 'source-only path is present ' + directory);
    } catch (error) {
      if (error.code !== 'ENOENT') fail('publication', 'cannot check ' + directory);
    }
  }
  async function file(rel, context) {
    if (!rel || path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) {
      fail(context, 'invalid local path ' + rel); return false;
    }
    refs.add(rel);
    if (!checked.has(rel)) {
      try {
        const full = path.join(root, rel);
        const stat = await fs.stat(full);
        const real = await fs.realpath(full);
        const realRoot = await fs.realpath(root);
        checked.set(rel, stat.isFile() && stat.size > 0 && real.startsWith(realRoot + path.sep));
      } catch { checked.set(rel, false); }
    }
    if (!checked.get(rel)) {
      fail(context, 'missing, empty or invalid file ' + rel);
    }
    return checked.get(rel);
  }
  async function read(rel, context) {
    if (!await file(rel, context)) return null;
    return fs.readFile(path.join(root, rel), 'utf8');
  }
  async function json(rel, context) {
    const raw = await read(rel, context);
    if (raw === null) return null;
    try { return JSON.parse(raw); } catch { fail(context, 'invalid JSON ' + rel); return null; }
  }
  async function reference(raw, from, context) {
    if (!raw || raw.startsWith('#') || /^(?:data:|blob:|mailto:|tel:|javascript:)/i.test(raw)) return;
    let url;
    try { url = new URL(raw.replaceAll('&amp;', '&'), ORIGIN + '/' + from); }
    catch { fail(context, 'invalid URL ' + raw); return; }
    if (url.origin !== ORIGIN) return; // No network access.
    let rel;
    try { rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; }
    catch { fail(context, 'invalid URL encoding ' + raw); return; }
    await file(rel, context);
    return rel;
  }
  function requireText(text, markers, context) {
    for (const marker of markers) if (!text.includes(marker)) fail(context, 'missing invariant ' + marker);
  }
  const pages = {};
  // Retained historical pages must exist; validate active unified and dedicated QA references.
  for (const entry of ENTRIES) {
    const html = await read(entry, 'entry');
    if (html !== null) pages[entry] = html;
  }
  const homeHud = await read(HOME_HUD, 'Home HUD');
  if (homeHud !== null) {
    requireText(homeHud, [
      'assets/ui/home/hud/player-profile-scroll.png',
      'assets/ui/home/hud/gold-currency-scroll.png',
      'assets/ui/home/hud/embers-currency-scroll.png',
      'BLAZING COINS', 'bbHudAssets'
    ], 'Home HUD');
    if (HOME_REFERENCE.test(homeHud)) fail('Home HUD', 'runtime references design-only art');
  }
  const main = pages['index.html'];
  if (main) {
    if (pages['widescreen.html'] !== main) fail('entry', 'widescreen.html differs from unified index.html');
    requireText(main, ['data-bb-unified data-bb-v09-shell','data-bb-floating-tactical',
      'BB_BUILD_META','startArena:','startCastle:','startRoad:',
      'FREE QA PULL','bbArenaMagnetPoint','match-results-unified.js',
      'starter-collection-preview.js','battle-economy-preview.js',
      'const BB_NIO_QA=window.BlazingPreview.qa','chakra_start:4,chakra_max:8',
      'UNIT_DATA.nio={','UNIT_DATA.johnny_fore={','sadao_maou_mgronald'], 'unified entry');
  }
  const qa = pages['ironveil-qa.html'];
  if (qa) requireText(qa, ['data-bb-preview-qa','starter-collection-preview.js','battle-economy-preview.js'], 'arena QA entry');
  const css = new Set(), scripts = new Map();
  function registerScript(rel, mode) {
    if (!scripts.has(rel)) scripts.set(rel, new Set());
    scripts.get(rel).add(mode);
  }
  async function cssUrls(source, from, context) {
    const cssText = source.replace(/\/\*[^]*?\*\//g, '');
    if (!cssText.includes('url(') && !/url\(/i.test(cssText)) return;
    for (const m of cssText.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi))
      await reference((m[1] ?? m[2] ?? m[3]).trim(), from, context);
  }
  for (const entry of ENTRIES) {
    const html = pages[entry];
    if (!html) continue;
    if (HOME_REFERENCE.test(html)) fail(entry, 'Home HUD references design-only art');
    let homeHudCount = 0;
    for (const issue of fighterRendererIssues(html)) fail(entry, issue);
    const stripped = html.replace(/<!--[^]*?-->/g, '').replace(/(<script\b[^>]*>)[^]*?<\/script\s*>/gi,'$1');
    for (const m of stripped.matchAll(/<style\b[^>]*>([^]*?)<\/style\s*>/gi))
      await cssUrls(m[1], entry, entry + ' inline CSS');
    const tags = stripped.replace(/<style\b[^>]*>[^]*?<\/style\s*>/gi, '');
    for (const m of tags.matchAll(/<([a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
      const a = attributes(m[0]), kind = m[1].toLowerCase();
      if (a.style) await cssUrls(a.style, entry, entry + ' style attribute');
      if (!['script','link','img','source','audio','video','a'].includes(kind)) continue;
      const raw = a.src ?? (kind === 'link' || kind === 'a' ? a.href : null);
      const rel = await reference(raw, entry, entry + ' ' + kind);
      if (rel?.endsWith('.css')) css.add(rel);
      if (kind === 'script' && rel) {
        const type = (a.type ?? '').trim().toLowerCase();
        if (rel === HOME_HUD) homeHudCount++;
        if (type === 'module') registerScript(rel, 'module');
        else if (!type || /^(?:text|application)\/(?:java|ecma)script$/.test(type)) registerScript(rel, 'classic');
      }
      if (kind === 'video' && a.poster) await reference(a.poster, entry, entry + ' poster');
      // A srcset URL is a whitespace-delimited token. Commas inside data URLs
      // belong to the URL; trailing commas end candidates without descriptors.
      for (const field of [a.srcset, a.imagesrcset]) {
        let remaining = field?.trim() || '';
        while (remaining) {
          const url = remaining.match(/^[^\s]+/)[0];
          const end = url.endsWith(',');
          await reference(url.replace(/,+$/, ''), entry, entry + ' srcset');
          remaining = remaining.slice(url.length).trim();
          if (!end) remaining = remaining.includes(',') ? remaining.slice(remaining.indexOf(',') + 1).trim() : '';
        }
      }
    }
    if (homeHudCount !== 1) fail(entry, 'expected one Home HUD script, found ' + homeHudCount);
  }
  for (const rel of css) {
    const contents = await read(rel, 'stylesheet');
    if (contents) await cssUrls(contents, rel, rel + ' url()');
  }
  async function discoverScripts(dir = '') {
    for (const entry of await fs.readdir(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) await discoverScripts(rel);
      else if (/\.[mc]?js$/.test(entry.name) && !scripts.has(rel))
        registerScript(rel, entry.name.endsWith('.mjs') ? 'module' : 'classic');
    }
  }
  await discoverScripts();
  for (const [rel, modes] of scripts) {
    const contents = await read(rel, 'external JavaScript');
    if (!contents) continue;
    for (const mode of modes) {
      try {
        if (mode === 'classic') new vm.Script(contents, { filename: rel });
        else {
          if (!vm.SourceTextModule) throw Error('Run with --experimental-vm-modules to validate ES modules');
          new vm.SourceTextModule(contents, { identifier: rel });
        }
      } catch (error) {
        fail('external JavaScript', rel + ' (' + mode + ') invalid syntax: ' + error.message);
      }
    }
  }
  const manifest = await json('blazing-battle.webmanifest', 'manifest');
  if (manifest) {
    for (const [key, value] of Object.entries({name:'Blazing Battle',id:'/',start_url:'/',scope:'/',display:'standalone',orientation:'landscape'}))
      if (manifest[key] !== value) fail('manifest', key + ' expected ' + value);
    for (const icon of manifest.icons ?? []) await reference(icon.src, 'blazing-battle.webmanifest', 'manifest icon');
  }
  if (main && !/<link\b[^>]*rel=["']manifest["'][^>]*href=["']\/blazing-battle\.webmanifest["']/i.test(main))
    fail('manifest','unified index does not link canonical manifest');
  const mapRoot = 'assets/maps/experiments/';
  if (main) {
    const m = main.match(/<script\b[^>]*id=["']bbIronveilManifest["'][^>]*>([^]*?)<\/script>/i);
    let map;
    try { map = JSON.parse(m?.[1]); } catch { fail('maps','missing or invalid embedded arena manifest'); }
    if (map) {
      const alternatives = Array.isArray(map.alternatives) ? map.alternatives : [];
      const actual = ['ironveil', ...alternatives.map(x => x.id)];
      if (actual.length !== MAP_IDS.length || new Set(actual).size !== MAP_IDS.length || MAP_IDS.some(id=>!actual.includes(id)))
        fail('maps','approved 21-map catalog missing, duplicated or changed');
      async function mapFile(value, prefix, label) {
        if (typeof value !== 'string' || !value) fail('maps', label + ' has no file');
        else await file(prefix + value, 'maps ' + label);
      }
      await mapFile(map.base?.file, mapRoot + 'ironveil-layered-v1/', 'ironveil base');
      for (const prop of map.foreground ?? []) await mapFile(prop.file,mapRoot+'ironveil-layered-v1/','ironveil foreground');
      if (map.master) await mapFile(map.master.file,mapRoot+map.master.directory+'/','ironveil master');
      for (const alt of alternatives) {
        await mapFile(alt.file,mapRoot,alt.id);
        if (alt.wide) await mapFile(alt.wide.file,mapRoot,alt.id+' panorama');
        if (alt.edges) await mapFile(alt.edges.file,mapRoot,alt.id+' edge atlas');
        for (const layer of Object.values(alt.layers ?? {})) await mapFile(layer.file,mapRoot,alt.id+' layer');
      }
    }
  }
  const registry = await json('runtime/registry/unit-index.json','registry');
  const units = Array.isArray(registry?.units) ? registry.units : [];
  if (!units.length) fail('registry','unit index missing or empty');
  async function declaredAnimations(value, prefix, label) {
    for (const [key, child] of Object.entries(value ?? {})) {
      if (key === 'frames') {
        if (!Array.isArray(child)) fail(label, 'frames must be an array');
        else for (const asset of child) {
          if (typeof asset !== 'string' || !asset) fail(label, 'invalid frame reference');
          else await file(asset.startsWith('assets/') ? asset : prefix + asset, label);
        }
      } else if (key === 'source_sheet' && child?.path) {
        const asset = child.path;
        if (typeof asset !== 'string') fail(label, 'invalid source sheet reference');
        else await file(asset.startsWith('assets/') ? asset : prefix + asset, label + ' source sheet');
      } else if (child && typeof child === 'object' && !Array.isArray(child)) {
        await declaredAnimations(child, prefix, label + ' ' + key);
      }
    }
  }
  async function inlineFrames(html, entry, label, match, keys) {
    let data;
    try { data = JSON.parse(match?.[1]); } catch {}
    const groups = keys.length ? keys.map(key => data?.[key]) : [data];
    for (const frames of groups) {
      if (!Array.isArray(frames) || !frames.length || frames.some(frame => typeof frame !== 'string' || !frame)) {
        fail(entry + ' ' + label, 'missing or invalid frame list');
        continue;
      }
      for (const frame of frames) await reference(frame, entry, entry + ' ' + label);
    }
  }
  for (const entry of ['index.html','ironveil-qa.html']) {
    const html = pages[entry];
    if (!html) continue;
    for (const action of ['IDLE','RUN','ATTACK','CAST']) {
      const pattern = new RegExp('const NIO_' + action + '_FRAMES=[^;]*?loadFrames\\((\\[[^\\]]*\\])(?:,\\{defer:[^}]*\\})?\\)');
      await inlineFrames(html, entry, 'Nio ' + action, html.match(pattern), []);
    }
    await inlineFrames(html, entry, 'Johnny Fore actions', html.match(/Object\.entries\((\{[^\n]*?\})\)\.map\(\(\[k,p\]\)/),
      ['idle','run','basic','jutsu','vfx','recoil']);
  }
  const ids = new Set();
  for (const entry of units) {
    if (!entry.id || ids.has(entry.id) || typeof entry.path !== 'string') { fail('registry','invalid or duplicate unit entry '+entry.id); continue; }
    ids.add(entry.id);
    const unit = await json(entry.path, 'registry '+entry.id);
    if (!unit) continue;
    if (unit.id !== entry.id) fail('registry', 'unit ID mismatch '+entry.id);
    const prefix = path.posix.dirname(path.posix.dirname(entry.path))+'/';
    await declaredAnimations(unit.animation_standard?.animations, prefix, entry.id);
    if (!Object.hasOwn(COMMON,entry.id)) continue;
    if (unit.display_name !== COMMON[entry.id] || unit.role !== 'playable' || unit.element !== 'Fire' || unit.rarity !== 'Common')
      fail('registry','Common Fire contract mismatch '+entry.id);
    const anim = unit.animation_standard?.animations;
    for (const action of ['idle','run','basic_attack','recoil','jutsu']) {
      const sequence = action === 'jutsu' ? anim?.jutsu?.current : anim?.[action];
      if (!Array.isArray(sequence?.frames) || !sequence.frames.length) fail('registry',entry.id+' missing '+action+' frames');
    }
    for (const value of Object.values(unit.assets ?? {})) if (typeof value === 'string') await file(prefix+value,entry.id+' art');
    if (!unit.assets?.card) fail('registry',entry.id+' missing card art reference');
  }
  for (const [id,name] of Object.entries(COMMON)) {
    if (!ids.has(id)) fail('registry','missing '+id);
    for (const entry of ['index.html','ironveil-qa.html']) if (pages[entry]) requireText(pages[entry],[name,'commonFire(name)'],entry+' Common Fire');
  }
  if (main) {
    const embedded = main.match(/<script id="blazing-unit-data">window\.BLAZING_UNIT_DATA=(\{[^]*?\});<\/script>/);
    let data;
    try { data=JSON.parse(embedded?.[1]); } catch { fail('registry','missing or malformed embedded unit data'); }
    if (ids.has('crimson') || data?.crimson) fail('registry','removed Crimson registration');
    if (data?.lebee?.display_name !== 'Labee') fail('registry','Labee display name or saved ID changed');
    if(data) for(const id of ids) if(data[id]?.id!==id) fail('registry','embedded unit missing or mismatched '+id);
  }
  const runtimeChecks = {
    'runtime/core/roster-eligibility.js':["nio: 'combat-ready'", "johnny_fore: 'combat-ready'", "itachi: 'combat-ready'"],
    'runtime/ui/widescreen/preview-session.js':["const qa = unified || dedicatedQa || params.get('qa') === '1'"],
    'runtime/core/starter-collection-preview.js':['if(window.BlazingPreview?.qa)','...available.map(unit=>unit.id)'],
    'runtime/modes/battle-economy-preview.js':['if(window.BlazingPreview?.qa)return true'],
    'runtime/ui/battle/match-results-unified.js':['window.BlazingBattleEntry.startArena()'],
    'runtime/modes/basic-enemy-sprites.js':['ashbound','cinder_brute','fixedFrames']
  };
  for(const [rel,markers] of Object.entries(runtimeChecks)) {
    const text=await read(rel,'runtime'); if(text) requireText(text,markers,rel);
  }
  return { errors:[...new Set(errors)], warnings:[...new Set(warnings)], references:refs.size, maps:MAP_IDS.length, units:ids.size };
}

/** Sorted paths and content hashes: independent of timestamps or directory enumeration order. */
export async function artifactDigest(directory) {
  const root=path.resolve(directory), paths=[];
  async function walk(dir) {
    for(const entry of await fs.readdir(dir,{withFileTypes:true})) {
      const full=path.join(dir,entry.name);
      if(entry.isDirectory()) await walk(full);
      else if(entry.isFile()) paths.push(path.relative(root,full).split(path.sep).join('/'));
      else throw Error('Unsupported artifact entry: '+full);
    }
  }
  await walk(root); paths.sort();
  const aggregate=createHash('sha256');
  for(const rel of paths) {
    const hash=createHash('sha256');
    for await(const chunk of createReadStream(path.join(root,rel))) hash.update(chunk);
    aggregate.update(JSON.stringify([rel,hash.digest('hex')])+'\n');
  }
  return {files:paths.length,sha256:aggregate.digest('hex')};
}

if (process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const root=process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 'dist';
    const prove=process.argv.includes('--prove-nonmutating');
    const before=prove ? await artifactDigest(root) : null;
    const report=await verifyFinalArtifact(root);
    if(prove) {
      const after=await artifactDigest(root);
      console.log('Artifact hash before:',JSON.stringify(before));
      console.log('Artifact hash after: ',JSON.stringify(after));
      if(JSON.stringify(before)!==JSON.stringify(after)) report.errors.push('Artifact changed during verification');
    }
    for(const warning of report.warnings) console.warn('WARNING:',warning);
    if(process.argv.includes('--strict') && report.warnings.length) report.errors.push('Strict mode rejected baseline warnings');
    if(report.errors.length) { for(const error of report.errors) console.error(error); process.exitCode=1; }
    else console.log('Build Integrity V1 PASS:',JSON.stringify(report));
  } catch(error) { console.error('Build Integrity V1 FAIL:',error.message);process.exitCode=1; }
}
