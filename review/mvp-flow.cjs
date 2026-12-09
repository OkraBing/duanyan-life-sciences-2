const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);

 // 1 对话：选专家，打一句，发出去，看调用卡
 await p.evaluate(()=>go('chat'));await p.waitForTimeout(800);
 await p.selectOption('#mvexp','protein');await p.waitForTimeout(500);
 await p.fill('#ask','把这批实测里的组合突变挑出来，顺便看热稳定性');
 await p.waitForTimeout(400);
 console.log('提示行：',await p.evaluate(()=>(document.getElementById('mvhint')||{}).textContent||'(无)'));
 await p.click('[data-act="chatsend"]');await p.waitForTimeout(2500);
 console.log('调用卡：',await p.evaluate(()=>{
   const c=document.querySelector('.mv-call');if(!c)return '(没出现)';
   return c.querySelector('strong').textContent+' | '+
     [...c.querySelectorAll('.mv-call-r')].map(r=>r.textContent.trim().replace(/\s+/g,' ')).join(' ‖ ');
 }));
 await p.screenshot({path:path.join(OUT,'mvp-call.png')});

 // 2 批量任务详情
 await p.evaluate(()=>go('batchjobs'));await p.waitForTimeout(700);
 await p.click('[data-mvbatch]');await p.waitForTimeout(900);
 console.log('详情页：',await p.evaluate(()=>({
   h1:(document.querySelector('.page h1')||{}).textContent||'',
   rows:document.querySelectorAll('tbody tr').length,
   back:!!document.querySelector('.pg-back')})));
 await p.screenshot({path:path.join(OUT,'mvp-batchdetail.png')});

 // 3 API Key 新建
 await p.evaluate(()=>go('apikey'));await p.waitForTimeout(700);
 await p.click('[data-mvnewkey]');await p.waitForTimeout(700);
 console.log('新建 key 弹窗：',await p.evaluate(()=>{
   const d=document.querySelector('dialog[open] .mv-code');return d?d.textContent.slice(0,14)+'…':'(没出现)'}));
 await p.screenshot({path:path.join(OUT,'mvp-newkey.png')});
 console.log('页面报错：',errs.length?errs:'无');
 await b.close();
})();
