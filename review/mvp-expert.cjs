const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 await p.evaluate(()=>go('chat'));await p.waitForTimeout(800);
 await p.selectOption('#mvexp','darkvirome');await p.waitForTimeout(800);
 console.log('选暗病毒后的卡片：',JSON.stringify(await p.evaluate(()=>
   [...document.querySelectorAll('.qk')].map(e=>e.textContent.trim()))));
 await p.screenshot({path:path.join(OUT,'mvp-expert.png')});
 // 点一张卡片，看是不是自动填进输入框
 await p.click('.qk');await p.waitForTimeout(600);
 console.log('点卡片后输入框：',JSON.stringify(await p.evaluate(()=>
   (document.getElementById('ask')||{}).value||'')));
 await p.evaluate(()=>go('apikey'));await p.waitForTimeout(700);
 await p.screenshot({path:path.join(OUT,'mvp-apikey.png')});
 console.log('页面报错：',errs.length?errs:'无');
 await b.close();
})();
