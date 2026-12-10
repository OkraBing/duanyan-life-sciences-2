const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('人血红蛋白 α 链的功能'));b&&b.click()});
await p.waitForTimeout(900);
console.log(JSON.stringify(await p.evaluate(()=>({
 卡片:[...document.querySelectorAll('#view .kard,#view .kbare')].map(k=>(k.querySelector('.kard-h')||k).textContent.replace(/\s+/g,' ').trim().slice(0,46)),
 图数:document.querySelectorAll('#view svg').length,
 大图:[...document.querySelectorAll('#view svg')].filter(s=>s.getBoundingClientRect().width>120).length,
 外链:[...document.querySelectorAll('#view a[href^=http]')].map(a=>a.textContent.trim()),
})),null,1));
await b.close()})();
