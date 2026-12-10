const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>go('set'));await p.waitForTimeout(600);
console.log(JSON.stringify(await p.evaluate(()=>{
 const d=document.querySelector('.skin-more');
 const hid=[...d.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();
   return {t:b.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height),disp:getComputedStyle(b).display}});
 return {open:d.open, 折进去的:hid,
  列表显示:getComputedStyle(d.querySelector('.skin-more-list')).display};
}),null,1));
await b.close()})();
