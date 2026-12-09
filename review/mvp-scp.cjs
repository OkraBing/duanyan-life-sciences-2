const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 await p.evaluate(()=>go('data'));await p.waitForTimeout(1200);
 console.log('数据库页的源卡：',await p.evaluate(()=>
   [...document.querySelectorAll('.mv-srcs .mv-bt strong')].map(e=>e.textContent.trim())));
 await p.screenshot({path:path.join(OUT,'scp-data.png')});
 await p.click('[data-scpopen]');await p.waitForTimeout(1200);
 console.log('scPerturb 页：',await p.evaluate(()=>({
   h1:(document.querySelector('.page h1')||{}).textContent||'',
   tabs:[...document.querySelectorAll('[data-scppt]')].map(e=>e.textContent.trim()),
   rows:document.querySelectorAll('.cxg-t tbody tr').length})));
 await p.screenshot({path:path.join(OUT,'scp-list.png')});
 await p.click('[data-scppt="gene"]');await p.waitForTimeout(800);
 console.log('只看基因扰动：',await p.evaluate(()=>({
   rows:document.querySelectorAll('.cxg-t tbody tr').length,
   first:(document.querySelector('.cxg-n')||{}).textContent||''})));
 await p.click('[data-scpask]');await p.waitForTimeout(1500);
 console.log('带进对话：',await p.evaluate(()=>({route:S.route,
   ask:(document.getElementById('ask')||{}).value||'',expert:MV_EXPERT})));
 console.log('报错：',errs.length?errs.slice(0,4):'无');
 await b.close()})();
