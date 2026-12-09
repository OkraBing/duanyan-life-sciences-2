const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 for(const [r,rowSel] of [['chats','.chcard'],['schedules','.st-row'],['batchjobs','.mv-bt']]){
  await p.evaluate(k=>go(k),r);await p.waitForTimeout(900);
  const pills=await p.evaluate(()=>[...document.querySelectorAll('.mv-pills .pill')].map(e=>e.textContent.trim()));
  const before=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.style.display!=='none').length,rowSel);
  // 点「暗病毒」
  const has=await p.evaluate(()=>{const b=[...document.querySelectorAll('.mv-pills .pill')].find(x=>x.textContent.trim()==='暗病毒');if(b){b.click();return true}return false});
  await p.waitForTimeout(700);
  const after=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.style.display!=='none').length,rowSel);
  console.log(r,'筛选项',JSON.stringify(pills),'全部',before,'→ 暗病毒',has?after:'没找到按钮');
  await p.screenshot({path:path.join(OUT,'mvp-f-'+r+'.png')});
 }
 console.log('页面报错：',errs.length?errs:'无');
 await b.close();
})();
