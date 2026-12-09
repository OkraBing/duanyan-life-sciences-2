const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('../test-browser.cjs');
const out=path.resolve('work/shots/color');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
for(const f of ['色1-数据有色','色2-墨与朱','色3-板块身份色']){
  const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:2});
  p.on('pageerror',e=>console.log('  JS 错误 '+f+'：'+e.message));
  await p.goto('file://'+path.resolve('design/方向/'+f+'.html'));
  await p.waitForTimeout(800);
  // 滚到分层那一块，颜色在那儿最看得出来
  await p.evaluate(()=>{const t=[...document.querySelectorAll('.blk')].find(x=>/新颖度/.test(x.textContent));
    document.querySelector('.stage').scrollTop=t.offsetTop-430;});
  await p.waitForTimeout(400);
  await p.screenshot({path:path.join(out,f+'.png')});
  console.log('  ✅ '+f);
  await p.close();
}
await b.close()})();
