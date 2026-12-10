/* 每条对话里有哪些卡、每张卡里有没有图 */
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
const titles=await p.$$eval('#mvSidebarHistory [data-history-open]',es=>es.map(e=>e.textContent.trim()));
for(const t of titles){
 await p.evaluate(x=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.trim()===x)?.click()},t);
 await p.waitForTimeout(650);
 const r=await p.evaluate(()=>{
  const out=[];
  document.querySelectorAll('#view [data-ct]').forEach(k=>{
   const svg=[...k.querySelectorAll('svg')].filter(s=>s.getBoundingClientRect().width>100).length;
   const cv=k.querySelectorAll('canvas').length;
   const shadow=[...k.querySelectorAll('*')].filter(e=>e.shadowRoot).map(e=>e.tagName.toLowerCase());
   const viz=getComputedStyle(k).getPropertyValue('--viz').trim();
   out.push({ct:k.dataset.ct,图:svg,画布:cv,影子:shadow,viz:viz||'(未设)'});
  });
  return out;});
 console.log('\n■ '+t);
 r.forEach(x=>console.log('   '+(x.ct+'            ').slice(0,16)+' svg:'+x.图+' canvas:'+x.画布+' shadow:'+(x.影子.join(',')||'-')+'  viz:'+x.viz));
}
await b.close()})();
