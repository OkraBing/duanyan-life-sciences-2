const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
const err=[];p.on('pageerror',e=>err.push(e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('index.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(1200);
console.log('完整版 JS 错误：',err.length?err:'无');
console.log('token 可见：',JSON.stringify(await p.evaluate(()=>{
 const cs=getComputedStyle(document.documentElement);
 return {zhu:cs.getPropertyValue('--zhu').trim(),protein:cs.getPropertyValue('--m-protein').trim(),
   gene:cs.getPropertyValue('--m-gene').trim(),vcell1:cs.getPropertyValue('--m-vcell-1').trim()};})));
await b.close()})();
