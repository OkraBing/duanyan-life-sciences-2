const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2];
const ROUTES=['chat','tasklist','data','shelf','cxg','scp','batchjobs','schedules','chats','apikey','penew'];
const SIZES=[[1440,900],[1280,720],[1440,1200],[900,700]];
(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4500);
 for(const [w,h] of SIZES){
  await p.setViewportSize({width:w,height:h});
  await p.waitForTimeout(400);
  console.log('\n=========== '+w+'×'+h+' ===========');
  for(const r of ROUTES){
   await p.evaluate(k=>{try{go(k)}catch(e){}},r);
   await p.waitForTimeout(700);
   const d=await p.evaluate(()=>{
    const de=document.documentElement, bd=document.body;
    const scrollers=[];
    document.querySelectorAll('*').forEach(el=>{
      const cs=getComputedStyle(el);
      const oy=cs.overflowY;
      if(oy!=='auto'&&oy!=='scroll')return;
      const over=el.scrollHeight-el.clientHeight;
      if(over>2&&el.clientHeight>40){
        scrollers.push({sel:(el.id?'#'+el.id:'')+'.'+(el.className||'').toString().split(' ').filter(Boolean).slice(0,2).join('.'),
          over:Math.round(over),h:Math.round(el.clientHeight)});
      }
    });
    // 被裁掉的：容器 overflow hidden 但内容更高
    const clipped=[];
    document.querySelectorAll('.page,main,section,aside,dialog').forEach(el=>{
      const cs=getComputedStyle(el);
      if(cs.overflowY!=='hidden')return;
      const over=el.scrollHeight-el.clientHeight;
      if(over>4)clipped.push({sel:(el.className||'').toString().split(' ').slice(0,2).join('.'),over:Math.round(over)});
    });
    return {
      route:S.route,
      docOver:Math.round(de.scrollHeight-de.clientHeight),
      bodyOver:Math.round(bd.scrollHeight-bd.clientHeight),
      hScroll:Math.round(de.scrollWidth-de.clientWidth),
      scrollers:scrollers.slice(0,6),
      clipped:clipped.slice(0,4)
    };
   });
   const flags=[];
   if(d.hScroll>2)flags.push('⚠横向滚动 '+d.hScroll+'px');
   if(d.docOver>2&&d.scrollers.length)flags.push('⚠页面和内层同时能滚');
   if(d.clipped.length)flags.push('⚠有内容被裁：'+d.clipped.map(c=>c.sel+'(+'+c.over+')').join(' '));
   if(d.scrollers.length>2)flags.push('⚠'+d.scrollers.length+' 个滚动容器');
   console.log(' '+r.padEnd(11)+'→'+String(d.route).padEnd(13)
     +' 文档溢出 '+String(d.docOver).padStart(5)
     +'  内层滚动区 '+d.scrollers.length
     +(flags.length?'   '+flags.join(' | '):''));
   if(d.scrollers.length)console.log('              '+d.scrollers.map(s=>s.sel+' +'+s.over).join('  '));
  }
 }
 console.log('\n报错：',errs.length?errs.slice(0,3):'无');
 await b.close();
})();
