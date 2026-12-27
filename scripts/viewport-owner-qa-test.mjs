import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
const js=await fs.readFile('runtime/ui/widescreen/display.js','utf8');
const browser=await chromium.launch(process.env.BB_CHROMIUM_PATH?{executablePath:process.env.BB_CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
try{
 for(const standalone of [false,true]){
  const page=await browser.newPage({viewport:{width:932,height:430}});
  await page.setContent('<html data-bb-widescreen data-bb-ironveil data-bb-floating-tactical><head><meta name="bb-build" content="V0.10.15-viewport-qa.1"></head><body><div id="bbBattleField"></div><canvas id="game"></canvas></body></html>');
  await page.evaluate(standalone=>{window.BlazingPreview={qa:true,arena:true};Object.defineProperty(navigator,'standalone',{value:standalone});},standalone);
  await page.addScriptTag({content:js});
  await page.waitForFunction(()=>window.BlazingViewport?.current?.height===430);
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--bb-wide-height')),'430px');
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--bb-ironveil-viewport-height')),'430px');
  await page.locator('#bbViewportDebugToggle').click();
  assert.match(await page.locator('#bbViewportDebug').textContent(),/V0\.10\.15-viewport-qa\.1.*\npolicy visible viewport/);
  assert.match(await page.locator('#bbViewportDebug').textContent(),/100vh\/dvh\/lvh 430\/430\/430/);
  if(standalone){
   await page.locator('#bbViewportHeightExperiment').click();
   assert.match(await page.locator('#bbViewportDebug').textContent(),/policy 100vh test/);
   await page.locator('#bbViewportHeightExperiment').click();
  }
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>window.BlazingViewport.current.height===390);
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--bb-wide-width')),'844px');
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--bb-ironveil-viewport-width')),'844px');
  await page.close();
 }
 console.log('Viewport ownership PASS: Chromium browser + simulated standalone, resize, diagnostic readout, explicit 100vh override.');
}finally{await browser.close();}
