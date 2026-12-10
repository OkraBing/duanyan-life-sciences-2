const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('vOTU'));b&&b.click()});
await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>{
 const el=[...document.querySelectorAll('#view *')].find(e=>/执行过程/.test(e.textContent)&&e.children.length<4);
 const r=el.getBoundingClientRect();
 return {类:el.className||el.tagName,宽高:Math.round(r.width)+'×'+Math.round(r.height),
   父:el.parentElement.tagName+'.'+(el.parentElement.className||''),html:el.outerHTML.slice(0,160)};
})));
await b.close()})();
