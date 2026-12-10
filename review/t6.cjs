const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>go('set'));await p.waitForTimeout(600);
await p.click('.skin-more > summary');await p.waitForTimeout(300);
console.log('展开后',JSON.stringify(await p.evaluate(()=>{
 const d=document.querySelector('.skin-more');
 return {open:d.open, 可见:[...d.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();
   return b.textContent.trim()+' '+Math.round(r.width)+'×'+Math.round(r.height)+(b.disabled?' 禁用:'+b.title:'')}),
   溢出屏幕:d.querySelector('.skin-more-list').getBoundingClientRect().right>innerWidth};
})));
await p.locator('#view table').screenshot({path:'review/_acts.png'});
// 点别处收起
await p.click('#view h1');await p.waitForTimeout(250);
console.log('点别处后 open =',await p.evaluate(()=>document.querySelector('.skin-more').open));
await b.close()})();
