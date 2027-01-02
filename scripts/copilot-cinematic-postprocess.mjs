// Project Ascension: idempotent experimental scripts after the versioned Nio beam.
import fs from 'node:fs/promises';
const dir='runtime/rendering/experiments/';
const modules=['ascension-vfx.js','copilot-cinematic-director.js','ascension-integration.js'];
const tags=modules.map(name=>`<script src="${dir}${name}"></script>`);
for(const entry of ['dist/index.html','dist/widescreen.html']){
 let html=await fs.readFile(entry,'utf8');
 const anchor=/<script[^>]+src=["'][^"']*runtime\/rendering\/experiments\/nio-energy-beam\.js(?:\?[^"']*)?["'][^>]*><\/script>/;
 const match=html.match(anchor);
 if(!match)throw new Error('Project Ascension: versioned Nio beam script not found in '+entry);
 // Reinsert in a deterministic order if a prior postbuild already ran.
 for(const tag of tags)html=html.replaceAll(tag,'');
 html=html.replace(match[0],match[0]+'\n'+tags.join('\n'));
 await fs.writeFile(entry,html);
}
await fs.mkdir('dist/'+dir,{recursive:true});
for(const name of modules)await fs.copyFile(dir+name,'dist/'+dir+name);
console.log('Project Ascension: VFX, cinematic camera, and draw adapter included');
