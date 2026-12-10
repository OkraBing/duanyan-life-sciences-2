const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(800);
 const it=await p.$('#chatGroups section .history-item [data-history-open]');
 if(it){await it.click();await p.waitForTimeout(600);}
 const info=await p.evaluate(()=>{
  const out=[];
  document.querySelectorAll('#view *, #main > *').forEach(e=>{
   const r=e.getBoundingClientRect();
   if(r.top<120&&r.height>30&&r.height<90&&r.width>400){
     const s=getComputedStyle(e);
     out.push({sel:e.tagName+'.'+(typeof e.className==='string'?e.className:''),
      box:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
      bg:s.backgroundColor,bgi:s.backgroundImage.slice(0,50),bd:s.borderBottomWidth+' '+s.borderColor,
      rad:s.borderRadius,pos:s.position,sh:s.boxShadow.slice(0,60),bf:s.backdropFilter});}
  });
  // 正文列的左右
  const m=document.querySelector('#view .msg,#view .bubble,#view p');
  return {头部:out, 正文列:m?[Math.round(m.getBoundingClientRect().left),Math.round(m.getBoundingClientRect().width)]:null};
 });
 console.log(JSON.stringify(info,null,1));
 await b.close();
})();
