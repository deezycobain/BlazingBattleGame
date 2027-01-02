// Project Ascension: idempotent experimental scripts after the versioned Nio beam.
import fs from 'node:fs/promises';
const dir='runtime/rendering/experiments/';
const modules=['ascension-vfx.js','copilot-cinematic-director.js','ascension-integration.js','ascension-lab.js'];
const tags=modules.map(name=>`<script src="${dir}${name}"></script>`);
const style='<style id="ascension-v2-legacy-hide">#bbCinematicLab{display:none!important}</style>';
for(const entry of ['dist/index.html','dist/widescreen.html']){
 let html=await fs.readFile(entry,'utf8');
 const anchor=/<script[^>]+src=["'][^"']*runtime\/rendering\/experiments\/nio-energy-beam\.js(?:\?[^"']*)?["'][^>]*><\/script>/;
 const match=html.match(anchor);
 if(!match)throw new Error('Project Ascension: versioned Nio beam script not found in '+entry);
 for(const tag of tags)html=html.replaceAll(tag,'');
 html=html.replaceAll(style,'');
 html=html.replace(match[0],match[0]+'\n'+tags.join('\n')+'\n'+style);
 await fs.writeFile(entry,html);
}
await fs.mkdir('dist/'+dir,{recursive:true});
for(const name of modules)await fs.copyFile(dir+name,'dist/'+dir+name);
console.log('Project Ascension: VFX, cinematic camera, draw adapter and QA studio included');
