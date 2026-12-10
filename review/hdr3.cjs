const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(800);
 const it=await p.$('#chatGroups section .history-item [data-history-open]');
 if(it){await it.click();await p.waitForTimeout(600);}
 console.log(JSON.stringify(await p.evaluate(()=>{
  const h=document.querySelector('.rw-chat-title');const out=[];let e=h;
  for(let i=0;i<5&&e;i++,e=e.parentElement){const s=getComputedStyle(e),r=e.getBoundingClientRect();
   out.push({sel:e.tagName+'.'+(typeof e.className==='string'?e.className:'')+(e.id?'#'+e.id:''),
    box:[Math.round(r.left),Math.round(r.top),Math.round(r.width)],
    pos:s.position,top:s.top,pad:s.padding,mar:s.margin,ov:s.overflowY,z:s.zIndex,rad:s.borderRadius,bg:s.backgroundColor});}
  const t=document.querySelector('.rw-chat-title strong');
  return {链:out, 标题文字左:Math.round(t.getBoundingClientRect().left)};
 }),null,1));
 await b.close();
})();
