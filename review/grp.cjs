const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto('file://'+require('path').resolve('mvp.html'));await p.waitForTimeout(900);
 const read=async()=>p.evaluate(()=>{
   const h=document.querySelector('#mvSidebarHistory');if(!h)return null;
   const lab=[...h.querySelectorAll('*')].filter(e=>/^(置顶|分组)$/.test(e.textContent.trim())&&e.children.length===0);
   const gn=h.querySelector('#chatGroups .group-name');
   const gi=h.querySelector('#chatGroups section .history-item');
   const pin=[...h.querySelectorAll('.history-item')].find(e=>!e.closest('#chatGroups'));
   const r=e=>e?Math.round(e.getBoundingClientRect().left):null;
   const txt=e=>{ // left of the first text node box
     if(!e)return null;const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
     let n;while(n=w.nextNode()){if(n.textContent.trim()){const rg=document.createRange();rg.selectNode(n);return Math.round(rg.getBoundingClientRect().left);}}
     return null;};
   return {标签:lab.map(r),置顶对话:r(pin),组头:r(gn),组名文字:txt(gn),组内对话:r(gi),
           组内文字:txt(gi), 组头宽:gn?Math.round(gn.getBoundingClientRect().width):null,
           组头高:gn?Math.round(gn.getBoundingClientRect().height):null};
 });
 console.log('展开态',JSON.stringify(await read()));
 const gn=await p.$('#chatGroups .group-name');
 await gn.click();await p.waitForTimeout(400);
 console.log('折叠后',JSON.stringify(await read()));
 const gn2=await p.$('#chatGroups .group-name');
 await gn2.click();await p.waitForTimeout(400);
 console.log('再展开',JSON.stringify(await read()));
 await p.locator('#mvSidebarHistory').screenshot({path:'review/_grp.png'});
 await b.close();
})();
