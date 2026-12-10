const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:2});
 const err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 const titles=await p.$$eval('#mvSidebarHistory [data-history-open]',es=>es.map(e=>e.textContent.trim()));
 for(const t of process.argv.slice(2)){
  const i=titles.findIndex(x=>x.includes(t));if(i<0){console.log('缺',t);continue;}
  const els=await p.$$('#mvSidebarHistory [data-history-open]');
  await els[i].click();await p.waitForTimeout(700);
  await p.mouse.move(1200,600);await p.waitForTimeout(250);
  const n=t.replace(/[^\w一-龥]/g,'');
  const ct=await p.$$eval('[data-ct]',es=>es.map(e=>e.dataset.ct));
  console.log(t,'卡片类型',JSON.stringify(ct));
  await p.evaluate(()=>{const v=document.getElementById('view');v.scrollTop=v.scrollHeight});
  await p.waitForTimeout(350);
  await p.locator('#view').screenshot({path:'review/_v2_'+n+'.png'});
 }
 console.log('JS错误',err);
 await b.close();
})();
