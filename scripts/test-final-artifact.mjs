// Negative tests use disposable hard links on the same filesystem.
// Mutating test files are unlinked before writing; the original dist is never written.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { verifyFinalArtifact, artifactDigest } from './verify-final-artifact.mjs';

const root=path.resolve(process.argv[2]||'dist');
const before=await artifactDigest(root);
const baseline=await verifyFinalArtifact(root);
assert.deepEqual(baseline.errors,[],'positive artifact must pass before negative tests');
const fixture=await fs.mkdtemp(path.join(path.dirname(root),'.bb-artifact-test-'));
async function linkTree(source,dest) {
  for(const entry of await fs.readdir(source,{withFileTypes:true})) {
    const src=path.join(source,entry.name), dst=path.join(dest,entry.name);
    if(entry.isDirectory()) { await fs.mkdir(dst); await linkTree(src,dst); }
    else if(entry.isFile()) await fs.link(src,dst);
    else throw Error('Unsupported fixture entry '+src);
  }
}
async function negative(rel, expected, mutate) {
  const original=path.join(root,rel), target=path.join(fixture,rel);
  await fs.unlink(target);
  try {
    if(mutate) await fs.writeFile(target,mutate(await fs.readFile(original,'utf8')));
    const actual=await verifyFinalArtifact(fixture);
    assert.ok(actual.errors.some(e=>e.includes(expected)),rel+': expected '+expected+'; got '+actual.errors.join('; '));
    console.log('Negative PASS:',rel,'->',expected);
  } finally {
    await fs.rm(target,{force:true});
    await fs.link(original,target);
  }
}
try {
  await linkTree(root,fixture);
  await negative('index.html','missing, empty or invalid file index.html');
  await negative('runtime/ui/widescreen/display.js','missing, empty or invalid file runtime/ui/widescreen/display.js');
  await negative('assets/characters/ashbound/run/frame_01.webp','ashbound run: missing');
  await negative('blazing-battle.webmanifest','orientation expected landscape',s=>JSON.stringify({...JSON.parse(s),orientation:'portrait'}));
  await negative('runtime/registry/unit-index.json','missing cinder_brute',s=>{const data=JSON.parse(s);data.units=data.units.filter(u=>u.id!=='cinder_brute');return JSON.stringify(data);});
  await negative('index.html','missing invariant startArena:',s=>s.replaceAll('startArena:','removedArena:'));
  await negative('index.html','missing invariant chakra_start:4,chakra_max:8',s=>s.replaceAll('chakra_start:4,chakra_max:8','chakra_start:0,chakra_max:8'));
  await negative('runtime/modes/battle-economy-preview.js','missing invariant if(window.BlazingPreview?.qa)return true',s=>s.replace('if(window.BlazingPreview?.qa)return true','if(false)return true'));
  await negative('assets/maps/experiments/ashline-foundry.webp','maps ashline: missing');
  await negative('blazing-battle.webmanifest','invalid JSON',()=>'{broken');
  await negative('runtime/ui/widescreen/display.js','missing, empty or invalid file runtime/ui/widescreen/display.js',()=> '');
  await negative('runtime/registry/unit-index.json','removed Crimson registration',s=>{
    const data=JSON.parse(s);
    data.units.push({id:'crimson',path:'assets/characters/crimson/data/unit.json'});
    return JSON.stringify(data);
  });
  await negative('index.html','Labee display name or saved ID changed',s=>s.replace('"display_name":"Labee"','"display_name":"Lebee"'));
  await negative('runtime/core/roster-eligibility.js','missing invariant nio:',s=>s.replace("nio: 'combat-ready'","nio: 'development'"));
} finally { await fs.rm(fixture,{recursive:true,force:true}); }
assert.deepEqual(await artifactDigest(root),before,'negative tests must not mutate dist');
console.log('Build Integrity V1 negative cases PASS; original artifact unchanged:',before.sha256);
