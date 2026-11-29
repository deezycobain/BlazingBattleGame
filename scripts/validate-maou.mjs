import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import vm from 'node:vm';
const source='_not_for_runtime/sadao-maou-approved/BlazingBattle_SadaoMaou';
const unit=JSON.parse(await fs.readFile('assets/characters/sadao_maou_mgronald/data/unit.json'));
const base='assets/characters/'+unit.id;
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const sums=(await fs.readFile(source+'/integration/SHA256SUMS.txt','utf8')).trim().split('\n');
for(const line of sums){const [digest,name]=line.split('  ');assert.equal(sha(await fs.readFile(source+'/'+name)),digest,name)}
for(const [kind,spec] of Object.entries(unit.animation_standard.animations)){
 assert.equal(spec.frames.length,{idle:6,run:8,basic_attack:8,recoil:6,special:8}[kind]);
 for(const [i,rel] of spec.frames.entries())assert.equal(sha(await fs.readFile(base+'/'+rel)),sha(await fs.readFile(`${source}/sprites/${kind}/frame_${String(i+1).padStart(2,'0')}.png`)));
}
for(const [kind,spec] of Object.entries(unit.animation_standard.vfx))for(const rel of spec.frames)assert.equal(sha(await fs.readFile(base+'/'+rel)),sha(await fs.readFile(`${source}/vfx/${kind}/${rel.split('/').at(-1)}`)));
assert.equal(sha(await fs.readFile(base+'/art/approved_master.png')),sha(await fs.readFile(source+'/sprites/master.png')));
const visual=JSON.parse(await fs.readFile('docs/sadao-maou/visual-contract-report.json'));
assert.equal(visual.frame_count,36);assert.equal(visual.strict_pass,false);assert.equal(visual.pixels_modified,false);
assert.equal(unit.rarity,'Common');assert.equal(unit.element,'Dark');assert.equal(unit.archetype,'hybrid_striker');
assert.equal(unit.collection.owned,false);assert.equal(unit.collection.battle_ready,false);assert.equal(unit.readiness.visual_contract,false);
assert.equal(unit.render.size_class,'standard');assert.equal(unit.render.frame_registration,'fixed_canvas');
assert.deepEqual(unit.animation_standard.animations.basic_attack.events,[{frame:4,event:'apply_melee'}]);
assert.deepEqual(unit.animation_standard.animations.special.events,[{frame:6,event:'release_projectile'}]);
assert.equal(unit.abilities.jutsu.presentation.charge_overlay,false);
const pkg=JSON.parse(await fs.readFile('package.json'));
assert.equal(pkg.scripts.build.split(' && ').at(-1),'node scripts/fighter-visual-contract-postprocess.mjs');
for(const file of ['runtime/core/maou-test-storage.js','runtime/animation/maou-preview.js'])new vm.Script(await fs.readFile(file,'utf8'));
console.log(`Maou integration PASS: ${sums.length} package hashes, 36 exact body frames, 8 exact VFX, corrected run order, frame events, native metadata, candidate isolation. Strict art approval remains FALSE.`);
