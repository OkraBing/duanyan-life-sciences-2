const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes('T 细胞'))?.click()});
await p.waitForTimeout(800);
console.log(JSON.stringify(await p.evaluate(()=>{
 const out=[];
 document.querySelectorAll('#view svg').forEach(s=>{const r=s.getBoundingClientRect();if(r.width<100)return;
  const kids=new Map();
  s.querySelectorAll('*').forEach(e=>{const k=e.tagName+'.'+(e.getAttribute('class')||'');
    if(!kids.has(k))kids.set(k,{n:0,fill:getComputedStyle(e).fill,stroke:getComputedStyle(e).stroke});kids.get(k).n++;});
  out.push({类:s.getAttribute('class')||'(无)',宽:Math.round(r.width),
    元素:[...kids].map(([k,v])=>k+' ×'+v.n+' fill:'+v.fill+' stroke:'+v.stroke).slice(0,10)});});
 return out;}),null,1));
await b.close()})();
