const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:2});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 const titles=await p.$$eval('#mvSidebarHistory [data-history-open]',es=>es.map(e=>e.textContent.trim()));
 for(const [t,ct] of JSON.parse(process.argv[2])){
  const i=titles.findIndex(x=>x.includes(t));if(i<0){console.log('缺',t);continue;}
  const els=await p.$$('#mvSidebarHistory [data-history-open]');
  await els[i].click();await p.waitForTimeout(700);
  await p.mouse.move(60,900);await p.waitForTimeout(200);
  const el=await p.$('[data-ct="'+ct+'"]');
  if(!el){console.log('没有卡',ct);continue;}
  await el.scrollIntoViewIfNeeded();await p.waitForTimeout(250);
  await el.screenshot({path:'review/_c_'+ct+'.png'});
  console.log('截了',ct);
 }
 await b.close();
})();
