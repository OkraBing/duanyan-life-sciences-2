const {chromium}=require('playwright');
const path=require('path');
const R=process.argv[2], OUT=process.argv[3];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 console.log('侧栏：',JSON.stringify(await p.evaluate(()=>
   [...document.querySelectorAll('#navScroll .nav,#navAcct .nav')]
     .map(e=>e.textContent.trim()).filter(Boolean))));
 for(const r of ['workbench','chat','batchjobs','apikey']){
   await p.evaluate(k=>go(k),r);
   await p.waitForTimeout(900);
   const info=await p.evaluate(()=>({
     h1:(document.querySelector('.page h1')||{}).textContent||'',
     greet:(document.querySelector('.greet')||{}).textContent||'',
     exp:[...document.querySelectorAll('#mvexp option')].map(o=>o.textContent.trim()),
     qk:[...document.querySelectorAll('.qk')].map(e=>e.textContent.trim()),
     all:!!document.querySelector('.mv-allchats'),
     cards:document.querySelectorAll('.mv-bt,.mv-sc').length
   }));
   console.log(r,JSON.stringify(info));
   await p.screenshot({path:path.join(OUT,'mvp-'+r+'.png')});
 }
 console.log('页面报错：',errs.length?errs:'无');
 await b.close();
})();
