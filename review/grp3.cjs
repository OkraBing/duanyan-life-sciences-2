const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 const r=await p.evaluate(async()=>{
   const h=document.querySelector('#mvSidebarHistory');
   const sc=[...document.querySelectorAll('#side *')].filter(e=>e.scrollHeight-e.clientHeight>4);
   const box=sc[0]||h;
   box.scrollTop=60;
   const gn=h.querySelector('#chatGroups .group-name');
   const b0=gn.getBoundingClientRect();
   const s0=box.scrollTop;
   gn.click();
   await new Promise(r=>setTimeout(r,350));
   const gn2=document.querySelector('#chatGroups .group-name');
   const b1=gn2.getBoundingClientRect();
   return {滚动容器:box.className||box.id, 点击前scrollTop:s0, 点击后scrollTop:box.scrollTop,
           组头top前:Math.round(b0.top),组头top后:Math.round(b1.top),
           同一个节点:gn===gn2, 活动元素:document.activeElement.className||document.activeElement.tagName};
 });
 console.log(JSON.stringify(r,null,1));
 await b.close();
})();
