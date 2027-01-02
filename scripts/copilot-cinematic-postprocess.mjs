// Project Ascension V1: inject experimental director after Nio beam in unified entry.
import fs from 'node:fs/promises';
const source='runtime/rendering/experiments/copilot-cinematic-director.js';

const marker='<script src="runtime/rendering/experiments/copilot-cinematic-director.js"></script>';
for(const entry of ['dist/index.html','dist/widescreen.html']){
 const html=await fs.readFile(entry,'utf8');
 if(html.includes(marker))continue;
 const anchor=/<script[^>]+src=["'][^"']*runtime\/rendering\/experiments\/nio-energy-beam\.js(?:\?[^"']*)?["'][^>]*><\/script>/;
 const match=html.match(anchor);
 if(!match)throw new Error('Project Ascension: Nio beam script not found in unified entry');
 await fs.writeFile(entry,html.replace(match[0],match[0]+'\n'+marker));
}
await fs.mkdir('dist/runtime/rendering/experiments',{recursive:true});
await fs.copyFile(source,'dist/'+source);
console.log('Project Ascension V1 cinematic director included');
