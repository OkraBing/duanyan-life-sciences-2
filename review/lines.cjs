const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
for(const [key,name] of [['T 细胞','vcell'],['续写 DNA','gene'],['设计钙结合微蛋白','protein']]){
 await p.evaluate(x=>{[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes(x))?.click()},key);
 await p.waitForTimeout(900);
 const el=await p.$('#view [data-ct]');
 if(el)await el.screenshot({path:'review/_line_'+name+'.png'});
}
console.log('JS错误',err);
await b.close()})();
