const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes('T 细胞'))?.click()});
await p.waitForTimeout(900);
console.log(JSON.stringify(await p.evaluate(()=>{
 const L=c=>{const m=String(c).match(/\d+(\.\d+)?/g);const[r,g,bl]=m.slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*bl};
 const CR=(a,b)=>{const l1=L(a),l2=L(b);return +(((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2))};
 return [...document.querySelectorAll('.cell-key')].map(e=>({
  文:e.textContent.trim().slice(0,14),字色:getComputedStyle(e).color,
  对比度:CR(getComputedStyle(e).color,'rgb(255,255,255)'),
  色块:e.querySelector('i')?getComputedStyle(e.querySelector('i')).backgroundColor:'无'}));
}),null,1));
await b.close()})();
