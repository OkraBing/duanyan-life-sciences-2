const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('vOTU'));b&&b.click()});
await p.waitForTimeout(700);
console.log('5px 的按钮是谁：',JSON.stringify(await p.evaluate(()=>
 [...document.querySelectorAll('#view button')].filter(e=>getComputedStyle(e).borderRadius==='5px')
  .map(e=>({cls:e.className||'(无)',aria:e.getAttribute('aria-label'),t:(e.textContent||'').trim().slice(0,10),父:e.parentElement.className.slice(0,20)})))));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('幼鱼'));b&&b.click()});
await p.waitForTimeout(700);
console.log('幼鱼阈值：',JSON.stringify(await p.evaluate(()=>{
 const hits=[];document.querySelectorAll('#view .cot-s,#view .turn-p,#view .hint').forEach(e=>{
  const t=(e.textContent||'').replace(/\s+/g,' ').trim();
  if(/15°|阈值/.test(t))hits.push(t.slice(0,150));});return hits;}),null,1));
await b.close()})();
