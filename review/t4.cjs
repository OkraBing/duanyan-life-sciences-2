const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>go('set'));await p.waitForTimeout(600);
console.log(JSON.stringify(await p.evaluate(()=>{
 const t=document.querySelector('#view table');
 return {表头:[...t.querySelectorAll('thead th')].map(e=>e.textContent.trim()),
  首行:[...t.querySelectorAll('tbody tr')[0].children].map(e=>e.textContent.trim().slice(0,18)),
  行数:t.querySelectorAll('tbody tr').length,
  操作列html:t.querySelector('tbody tr').lastElementChild.innerHTML.replace(/\s+/g,' ').slice(0,300)};
}),null,1));
await b.close()})();
