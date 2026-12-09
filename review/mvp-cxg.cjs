const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 await p.evaluate(()=>go('data'));await p.waitForTimeout(1200);
 console.log('数据库页上的源卡：',await p.evaluate(()=>!!document.querySelector('.cxg-src')));
 await p.screenshot({path:path.join(OUT,'cxg-data.png')});
 await p.click('[data-cxgopen]');await p.waitForTimeout(1200);
 console.log('详情页：',await p.evaluate(()=>({
   h1:(document.querySelector('.page h1')||{}).textContent||'',
   rows:document.querySelectorAll('.cxg-t tbody tr').length,
   filters:[...document.querySelectorAll('[data-cxg]')].map(e=>e.id)})));
 await p.screenshot({path:path.join(OUT,'cxg-list.png')});
 // 带扰动筛选
 await p.click('[data-cxgkind="pt"]');await p.waitForTimeout(900);
 console.log('带扰动筛选后：',await p.evaluate(()=>({
   rows:document.querySelectorAll('.cxg-t tbody tr').length,
   first:(document.querySelector('.cxg-n')||{}).textContent||''})));
 // 带进对话
 await p.click('[data-cxgask]');await p.waitForTimeout(1500);
 console.log('带进对话后：',await p.evaluate(()=>({
   route:S.route, ask:(document.getElementById('ask')||{}).value||'',
   expert:MV_EXPERT})));
 await p.screenshot({path:path.join(OUT,'cxg-ask.png')});
 console.log('报错：',errs.length?errs.slice(0,4):'无');
 await b.close()})();
