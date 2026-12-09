const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('../test-browser.cjs');
const out=path.resolve('work/shots/dirs');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('  JS 错误：'+e.message));
await p.goto('file://'+path.resolve('design/方向/A2-记录本磨砂.html'));
await p.waitForTimeout(1000);
await p.screenshot({path:path.join(out,'A2-顶部.png')});
// 往下滚，让正文从顶栏底下过去——磨砂只有这时候才看得见
await p.evaluate(()=>document.querySelector('.stage').scrollTop=620);
await p.waitForTimeout(500);
await p.screenshot({path:path.join(out,'A2-滚动.png')});
const ok=await p.evaluate(()=>{
  const t=getComputedStyle(document.querySelector('.topbar'));
  const c=getComputedStyle(document.querySelector('.composer'));
  return {顶栏模糊:t.backdropFilter||t.webkitBackdropFilter,
          输入区模糊:c.backdropFilter||c.webkitBackdropFilter,
          顶栏底色:t.backgroundColor, 纸纹:getComputedStyle(document.body,'::before').opacity};
});
console.log(JSON.stringify(ok,null,1));
await b.close()})();
