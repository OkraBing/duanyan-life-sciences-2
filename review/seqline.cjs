const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes('设计钙结合微蛋白'))?.click()});
await p.waitForTimeout(900);
console.log(JSON.stringify(await p.evaluate(()=>{
 const rows=[...document.querySelectorAll('.mini-residues span')];
 const tops=new Set(rows.map(r=>Math.round(r.getBoundingClientRect().top)));
 return {组数:rows.length,占几行:tops.size,
   高亮色:[...document.querySelectorAll('.mini-residues mark')].slice(0,1).map(m=>getComputedStyle(m).color+' on '+getComputedStyle(m).backgroundColor)};
})));
await b.close()})();
