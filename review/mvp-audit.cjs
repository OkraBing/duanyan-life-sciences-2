const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);

 // 1 侧栏每个入口点一遍
 const navs=await p.evaluate(()=>[...document.querySelectorAll('#navScroll .nav,#navAcct .nav')]
   .map(e=>e.textContent.trim()));
 for(const n of navs){
   const before=await p.evaluate(()=>S.route);
   const ok=await p.evaluate(t=>{const b=[...document.querySelectorAll('#navScroll .nav,#navAcct .nav')]
     .find(x=>x.textContent.trim()===t);if(!b)return 'no-btn';b.click();return 'clicked'},n);
   await p.waitForTimeout(900);
   const after=await p.evaluate(()=>S.route);
   console.log('导航「'+n+'」 '+ok+' → route='+after+(before===after?'  ⚠ 没变':''));
 }
 // 2 每个 MVP 页面上，所有按钮是否有处理
 for(const r of ['workbench','batchjobs','apikey','schedules','chats','chat']){
   await p.evaluate(k=>go(k),r);await p.waitForTimeout(900);
   const dead=await p.evaluate(()=>{
     const out=[];
     document.querySelectorAll('.page button, .st-list button, .chat-flow button').forEach(b=>{
       if(b.disabled)return;
       const has=b.onclick||b.getAttribute('data-act')||b.getAttribute('data-go')
         ||b.getAttribute('data-nav')||[...b.attributes].some(a=>/^data-/.test(a.name));
       if(!has)out.push((b.textContent||b.getAttribute('aria-label')||'?').trim().slice(0,18));
     });
     return out;
   });
   console.log('页面',r,'没有处理的按钮：',dead.length?JSON.stringify(dead):'无');
 }
 console.log('报错：',errs.length?errs.slice(0,8):'无');
 await b.close();
})();
