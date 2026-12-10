const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('人血红蛋白 α 链的功能'));b&&b.click()});
await p.waitForTimeout(1200);
console.log(JSON.stringify(await p.evaluate(()=>{
 const el=document.querySelector('hemoglobin-views');
 if(!el)return {有:false};
 const r=el.shadowRoot;const c=r.querySelector('canvas');
 const ctx=c.getContext('2d');const d=ctx.getImageData(0,0,c.width,c.height).data;
 let ink=0;for(let i=0;i<d.length;i+=4*97){if(d[i]<235||d[i+1]<235||d[i+2]<235)ink++;}
 const box=el.getBoundingClientRect();
 return {有:true,宽高:Math.round(box.width)+'×'+Math.round(box.height),
   画布:c.width+'×'+c.height,画了东西:ink,
   轨道:[...r.querySelectorAll('.row span')].map(s=>s.textContent).slice(0,6)};
}),null,1));
const el=await p.$('hemoglobin-views');
if(el)await el.screenshot({path:'review/_hb.png'});
await b.close()})();
