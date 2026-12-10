const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes('T 细胞'))?.click()});
await p.waitForTimeout(900);
const s=await p.$('.cell-scatter');
if(s){await s.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
 await s.evaluateHandle(e=>e.closest('section,details,div'));
 const host=await p.evaluateHandle(()=>document.querySelector('.cell-scatter').parentElement);
 await host.asElement().screenshot({path:'review/_umap.png'});}
console.log(JSON.stringify(await p.evaluate(()=>{
 const c=[...document.querySelectorAll('.cell-scatter circle')];
 const m=new Map();c.forEach(x=>{const f=getComputedStyle(x).fill;m.set(f,(m.get(f)||0)+1)});
 return {点数:c.length,配色:[...m]};})));
await b.close()})();
