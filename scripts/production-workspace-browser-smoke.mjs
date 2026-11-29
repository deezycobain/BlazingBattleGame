import {chromium,webkit} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {execFileSync} from 'node:child_process';
const base=process.env.BB_SMOKE_URL||'http://127.0.0.1:3000';
execFileSync('python',['-c',`from PIL import Image,ImageDraw
for i in range(8):
 im=Image.new('RGBA',(512,768));ImageDraw.Draw(im).rectangle((200+i,100,279+i,699),fill=(50+i*20,130,180,255));im.save('/tmp/bb-production-%02d.png'%i)
Image.new('RGBA',(512,768),(255,255,255,255)).save('/tmp/bb-production-invalid.png')`]);
for(const [engine,type] of Object.entries({chromium,webkit})){
 const browser=await type.launch();try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/animation-lab/index.html?workspace=road-rookie');await page.waitForFunction(()=>document.querySelectorAll('[data-reference-pose]').length===12);
 assert.equal(await page.locator('#productionMaster').evaluate(img=>img.naturalWidth),543);
 await page.locator('#productionMotion').selectOption('run');await page.waitForFunction(()=>document.querySelector('#sourceLabel').textContent.includes('run')&&document.querySelectorAll('[data-reference-pose]').length===12);
 await page.locator('#rate').focus();await page.locator('#rate').press('Home');assert.equal(await page.locator('#rateLabel').innerText(),'60 ms');await page.locator('#play').tap();await page.waitForFunction(()=>!document.querySelector('#position').textContent.startsWith('1 /'));await page.locator('#play').tap();
 await page.locator('#draft').setInputFiles(Array.from({length:8},(_,i)=>'/tmp/bb-production-'+String(i).padStart(2,'0')+'.png'));await page.waitForFunction(()=>document.querySelector('#countLabel').textContent==='8 FRAMES');
 await page.locator('#rejectFrame').tap();assert.match(await page.locator('#reviewStatus').innerText(),/rejected/);assert.equal(await page.locator('#exportApproved').isDisabled(),true);
 await page.locator('#replaceFrame').setInputFiles('/tmp/bb-production-invalid.png');await page.waitForFunction(()=>document.querySelector('#reviewStatus').textContent.includes('pending'));await page.locator('#approveFrame').tap();assert.match(await page.locator('#reviewStatus').innerText(),/Cannot approve/);
 await page.locator('#replaceFrame').setInputFiles('/tmp/bb-production-00.png');await page.waitForFunction(()=>!document.querySelector('#qa').textContent.includes('Background opaque'));
 for(let i=0;i<8;i++){await page.locator('[data-pose="'+i+'"]').tap();await page.locator('#approveFrame').tap()}
 assert.equal(await page.locator('#exportApproved').isDisabled(),true);await page.locator('#legAlternation').check();assert.equal(await page.locator('#exportApproved').isEnabled(),true);
 const download=page.waitForEvent('download');await page.locator('#exportApproved').tap();const file=await download;const pathname=await file.path();
 execFileSync('python',['-c',`import zipfile,json,sys
from PIL import Image
z=zipfile.ZipFile(sys.argv[1]);r=json.loads(z.read('review.json'));assert r['approved_candidate'] and not r['battle_ready'];assert len(r['decisions'])==8 and all(d['decision']=='approved' for d in r['decisions']);assert all(Image.open(z.open('frames/frame_%02d.png'%i)).size==(512,768) for i in range(1,9))`,pathname]);
 await page.screenshot({path:'/tmp/bb-production-'+engine+'.png'});assert.deepEqual(errors,[]);console.log('Production workspace PASS ('+engine+'): master, 12 numbered reference poses, loop/speed, import/reject/replace/approve, canonical gate, opposite-leg review and valid ZIP export.');
 }finally{await browser.close()}
}
