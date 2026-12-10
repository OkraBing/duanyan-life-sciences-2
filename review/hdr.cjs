const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 const err=[];p.on('pageerror',e=>err.push(e.message));
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 // 打开一条分组里的对话
 const it=await p.$('#chatGroups section .history-item [data-history-open]');
 if(it){await it.click();await p.waitForTimeout(600);}
 await p.screenshot({path:'review/_hdr_full.png'});
 const info=await p.evaluate(()=>{
  const t=[...document.querySelectorAll('#main *,#view *')].find(e=>/幼鱼|PSG/.test(e.textContent)&&e.children.length<4&&e.getBoundingClientRect().top<200);
  const up=[];let e=t;for(let i=0;i<5&&e;i++,e=e.parentElement){const s=getComputedStyle(e),r=e.getBoundingClientRect();
    up.push({sel:(e.tagName+'.'+(e.className||'')).slice(0,60),bg:s.backgroundColor,bgi:s.backgroundImage.slice(0,60),
      bd:s.border,r:Math.round(r.top)+','+Math.round(r.left)+' '+Math.round(r.width)+'x'+Math.round(r.height),
      pos:s.position,sh:s.boxShadow.slice(0,50),rad:s.borderRadius});}
  return up;
 });
 console.log(JSON.stringify(info,null,1));console.log('JS错误',err);
 await b.close();
})();
