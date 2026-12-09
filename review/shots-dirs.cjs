const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('../test-browser.cjs');
const out=path.resolve('work/shots/dirs');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
for(const f of ['A-记录本','B-读数面板','C-页边注']){
  const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:2});
  p.on('pageerror',e=>console.log('  JS 错误 '+f+'：'+e.message));
  await p.goto('file://'+path.resolve('design/方向/'+f+'.html'));
  await p.waitForTimeout(900);
  await p.screenshot({path:path.join(out,f+'.png')});
  const h=await p.evaluate(()=>document.documentElement.scrollHeight);
  console.log('  ✅ '+f+'　页高 '+h);
  await p.close();
}
await b.close()})();
