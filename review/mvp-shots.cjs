const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 for(const r of ['workbench','batchjobs','apikey','chat']){
   await p.evaluate(k=>go(k),r);await p.waitForTimeout(800);
   await p.screenshot({path:path.join(OUT,'v2-'+r+'.png')});}
 await p.evaluate(()=>{MV_PICK='b5';MV_RFILT='all';go('batchdetail')});await p.waitForTimeout(800);
 await p.screenshot({path:path.join(OUT,'v2-batchdetail.png')});
 console.log('报错：',errs.length?errs.slice(0,4):'无');
 await b.close()})();
