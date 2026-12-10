const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(700);
await p.evaluate(()=>go('data'));await p.waitForTimeout(400);
await p.evaluate(()=>{document.querySelector('[data-dataset-id]').click()});await p.waitForTimeout(300);
await p.evaluate(()=>{[...document.querySelectorAll('.rw-bulk button')].find(b=>b.textContent.includes('批量创建任务'))?.click()});
await p.waitForTimeout(600);
const d=await p.$('dialog[open]');
if(d)await d.screenshot({path:'review/_dlg_select.png'});
console.log(JSON.stringify(await p.evaluate(()=>{
 const dlg=document.querySelector('dialog[open]');
 const els=[...dlg.querySelectorAll('input,select,textarea,.ctl-dd')].map(e=>{const r=e.getBoundingClientRect();
  return {tag:e.tagName.toLowerCase(),cls:(typeof e.className==='string'?e.className:''),w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.left),
   border:getComputedStyle(e).borderRadius,app:getComputedStyle(e).appearance};});
 return els;}),null,1));
await b.close()})();
