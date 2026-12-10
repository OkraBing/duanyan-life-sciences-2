const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 const titles=await p.$$eval('#mvSidebarHistory [data-history-open]',es=>es.map(e=>e.textContent.trim()));
 console.log(titles);
 const want=process.argv.slice(2);
 for(const t of want){
  const i=titles.findIndex(x=>x.includes(t));if(i<0){console.log('没找到',t);continue;}
  const els=await p.$$('#mvSidebarHistory [data-history-open]');
  await els[i].click();await p.waitForTimeout(700);
  const n=t.replace(/[^\w一-龥]/g,'');
  // 把整条对话滚完整截
  await p.locator('#view').screenshot({path:'review/_viz_'+n+'.png'});
  const h=await p.evaluate(()=>{const v=document.getElementById('view');v.scrollTop=v.scrollHeight;return v.scrollHeight});
  await p.waitForTimeout(300);
  await p.locator('#view').screenshot({path:'review/_viz_'+n+'_b.png'});
 }
 await b.close();
})();
