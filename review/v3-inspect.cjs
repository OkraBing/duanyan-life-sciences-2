const {chromium}=require('../test-browser.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{const p=await b.newPage();
for(const [folder,port] of [['V2',8766],['V3',8767]])for(const route of ['','full/']){const result=await p.request.get('http://127.0.0.1:'+port+'/'+route);assert.ok((await result.body()).equals(fs.readFileSync('../'+folder+'/docs/'+route+'index.html')))}
await p.goto('http://127.0.0.1:8767/v3-review.html');assert.equal(await p.locator('.pair').count(),13);await p.locator('.shot').first().click();assert.equal(await p.locator('dialog[open] img').evaluate(i=>i.complete&&i.naturalWidth),1440);await p.keyboard.press('Escape');console.log('Both ports match local builds; 13 comparison pairs; full-resolution image viewer OK.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
