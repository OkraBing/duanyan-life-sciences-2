const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2];
const probe=()=>{
  const de=document.documentElement;
  const sc=[];
  document.querySelectorAll('*').forEach(el=>{
    const cs=getComputedStyle(el),oy=cs.overflowY;
    if(oy!=='auto'&&oy!=='scroll')return;
    const o=el.scrollHeight-el.clientHeight;
    if(o>2&&el.clientHeight>40)sc.push(((el.id?'#'+el.id:'')+'.'+(el.className||'').toString().split(' ').filter(Boolean).slice(0,2).join('.'))+' +'+Math.round(o));
  });
  const clip=[];
  document.querySelectorAll('.page,main,section,aside,dialog,.nb-w,.chat-flow,.rw-home').forEach(el=>{
    const cs=getComputedStyle(el);
    if(cs.overflowY!=='hidden'&&cs.overflow!=='hidden')return;
    const o=el.scrollHeight-el.clientHeight;
    if(o>4)clip.push((el.className||el.tagName).toString().split(' ').slice(0,2).join('.')+' +'+Math.round(o));
  });
  // 视口外的元素（被挤出屏幕底部且不在任何滚动容器里）
  const off=[];
  document.querySelectorAll('.nb-ft,.sc-ask,.ask,.chat-ask,[data-nbnext],[data-scsave]').forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.height&&(r.bottom>innerHeight+2||r.top<-2))
      off.push((el.className||el.tagName).toString().split(' ')[0]+' bottom='+Math.round(r.bottom));
  });
  return {doc:Math.round(de.scrollHeight-de.clientHeight),h:Math.round(de.scrollWidth-de.clientWidth),
    sc,clip,off};
};
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1280,height:700}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4500);
 const say=(t,d)=>{
   const f=[];
   if(d.h>2)f.push('⚠横向 '+d.h);
   if(d.clip.length)f.push('⚠被裁 '+d.clip.join(' '));
   if(d.off.length)f.push('⚠跑出视口 '+d.off.join(' '));
   if(d.doc>2)f.push('⚠整页在滚 '+d.doc);
   console.log(' '+t.padEnd(26)+' 滚动区['+d.sc.join('  ')+']'+(f.length?'   '+f.join(' | '):'   ok'));
 };
 // 1 有对话的聊天页
 await p.evaluate(()=>go('chat'));await p.waitForTimeout(800);
 await p.evaluate(()=>{const t=document.getElementById('ask');if(t){t.value='把这批候选的热稳定性都预测一遍';t.dispatchEvent(new Event('input',{bubbles:true}))}});
 await p.waitForTimeout(400);
 await p.evaluate(()=>{const b=document.querySelector('[data-act="chatsend"]');if(b)b.click()});
 await p.waitForTimeout(3000);
 say('对话页·发过一句',await p.evaluate(probe));
 // 再发几句把内容撑长
 for(let i=0;i<3;i++){
   await p.evaluate(()=>{const t=document.getElementById('ask');if(t){t.value='再看看结构预测和同源检索';t.dispatchEvent(new Event('input',{bubbles:true}))}});
   await p.waitForTimeout(300);
   await p.evaluate(()=>{const b=document.querySelector('[data-act="chatsend"]');if(b)b.click()});
   await p.waitForTimeout(2200);
 }
 say('对话页·四轮之后',await p.evaluate(probe));
 // 2 新建批量任务弹窗
 await p.evaluate(()=>{try{nbOpen()}catch(e){}});await p.waitForTimeout(700);
 say('弹窗·新建批量任务',await p.evaluate(probe));
 await p.evaluate(()=>{try{nbClose()}catch(e){}});await p.waitForTimeout(400);
 // 3 新建定时任务弹窗
 await p.evaluate(()=>{try{scOpen('')}catch(e){}});await p.waitForTimeout(700);
 say('弹窗·新建定时任务',await p.evaluate(probe));
 await p.evaluate(()=>{const d=document.getElementById('scdlg');if(d){d.close();d.remove()}});
 await p.waitForTimeout(300);
 // 4 改造表单（最长的表单）
 await p.evaluate(()=>go('penew'));await p.waitForTimeout(900);
 await p.evaluate(()=>{PE.useList=true;PE.useAnchor=true;PE.useMeasured=true;PE.goal='dTm';render()});
 await p.waitForTimeout(800);
 say('改造表单·三项全开',await p.evaluate(probe));
 // 5 很窄
 await p.setViewportSize({width:420,height:760});await p.waitForTimeout(600);
 for(const r of ['chat','tasklist','shelf','data']){
   await p.evaluate(k=>go(k),r);await p.waitForTimeout(700);
   say('窄屏 420 · '+r,await p.evaluate(probe));
 }
 console.log('\n报错：',errs.length?errs.slice(0,3):'无');
 await b.close();
})();
