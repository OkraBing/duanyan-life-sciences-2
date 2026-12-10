const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('vOTU'));b&&b.click()});
await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>{
 const cands=[...document.querySelectorAll('#view button,#view summary,#view [role=button]')]
  .filter(e=>/执行过程/.test(e.textContent));
 return cands.map(e=>{const r=e.getBoundingClientRect();
  return {tag:e.tagName,类:e.className,宽高:Math.round(r.width)+'×'+Math.round(r.height),
    父类:e.parentElement.className,html:e.outerHTML.slice(0,200)}});
}),null,1));
await b.close()})();
