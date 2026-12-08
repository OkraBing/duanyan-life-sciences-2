const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 for(const r of ['chat','batchjobs','shelf','data','apikey','workbench']){
   await p.evaluate(k=>go(k),r);await p.waitForTimeout(900);
   await p.screenshot({path:path.join(OUT,r+'.png')});}
 /* 实际用到的类名对不对得上 */
 const probe=await p.evaluate(()=>{
   const want=['composer','input-wrap','ask-hd','mv-bar','nav-g','mv-cc','mv-expb','mv-wbr','pill','card','mv-bt'];
   const out={};want.forEach(c=>out[c]=document.getElementsByClassName(c).length);
   const side=getComputedStyle(document.getElementById('side'));
   out._侧栏右边线=side.borderRightWidth; out._侧栏底色=side.backgroundColor;
   out._正文字号=getComputedStyle(document.body).fontSize;
   const h=document.querySelector('h1');out._标题字号=h?getComputedStyle(h).fontSize:'无';
   return out;});
 console.log(JSON.stringify(probe,null,1));
 console.log('报错：',errs.length?errs.slice(0,3):'无');
 await b.close()})();
