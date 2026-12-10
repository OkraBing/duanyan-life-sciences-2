const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(700);
await p.evaluate(()=>go('data'));await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelector('[data-rw="dbPick"][data-id="external"]').click());await p.waitForTimeout(500);
await p.evaluate(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='HBA1').click();
  [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='搜索').click();});
await p.waitForTimeout(7000);
console.log(JSON.stringify(await p.evaluate(()=>{
 const R=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}};
 const strip=document.querySelector('.ext-results .dataset-sections');
 const tbl=document.querySelector('.ext-results table');
 const th1=tbl&&tbl.querySelector('thead th');
 const cnt=document.querySelector('.ext-results')?.querySelector('.ext-count,p,div');
 return {筛选条:strip?R(strip):null,按钮高:strip?[...strip.children].map(c=>Math.round(c.getBoundingClientRect().height)):null,
  表:tbl?R(tbl):null,第一列表头:th1?R(th1):null};
}),null,1));
await p.locator('.ext-results').screenshot({path:'review/_ext.png'});
await b.close()})();
