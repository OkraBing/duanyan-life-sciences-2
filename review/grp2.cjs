const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 // 监听：点击分组头之后 300ms 内，侧栏里有没有元素在动
 const r=await p.evaluate(async()=>{
   const h=document.querySelector('#mvSidebarHistory');
   const snap=()=>[...h.querySelectorAll('.history-item,.group-name,.group-row button')]
     .map(e=>({k:(e.className||'')+'|'+e.textContent.trim().slice(0,10),
               l:+e.getBoundingClientRect().left.toFixed(1),t:+e.getBoundingClientRect().top.toFixed(1)}));
   const gn=h.querySelector('#chatGroups .group-name');
   const before=snap();
   gn.click();
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const f1=snap();
   await new Promise(r=>setTimeout(r,450));
   const f2=snap();
   // 动画中：比 f1 与 f2 里同 key 元素的位置
   const idx=a=>Object.fromEntries(a.map(x=>[x.k,x]));
   const A=idx(f1),B=idx(f2);
   const moving=Object.keys(A).filter(k=>B[k]&&(Math.abs(A[k].l-B[k].l)>.5||Math.abs(A[k].t-B[k].t)>.5))
     .map(k=>[k,A[k].l+','+A[k].t,'→',B[k].l+','+B[k].t]);
   // 有没有动画/过渡挂在这些元素上
   const anim=[...h.querySelectorAll('*')].filter(e=>{const s=getComputedStyle(e);
     return s.animationName!=='none'||(s.transitionProperty!=='none'&&s.transitionProperty!=='all'&&parseFloat(s.transitionDuration)>0);})
     .slice(0,12).map(e=>(e.className||e.tagName)+' :: '+getComputedStyle(e).animationName+' / '+getComputedStyle(e).transitionProperty);
   return {点击后还在动的:moving, 带动画的元素:anim};
 });
 console.log(JSON.stringify(r,null,1));
 await b.close();
})();
