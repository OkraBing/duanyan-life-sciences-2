const path=require('node:path');const {chromium}=require('../test-browser.cjs');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:3});
await p.goto('file://'+path.resolve('design/方向/A2-记录本磨砂.html'));
await p.waitForTimeout(900);
await p.locator('.figs').screenshot({path:'work/shots/dirs/A2-数字.png'});
// 顺便拍一张旧的对比
await p.goto('file://'+path.resolve('design/方向/A-记录本.html'));
await p.waitForTimeout(700);
await p.locator('.figs').screenshot({path:'work/shots/dirs/A-数字-旧.png'});
console.log('ok');await b.close()})();
