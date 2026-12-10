const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(900);
 await p.keyboard.press('Meta+k');await p.waitForTimeout(500);
 let d=await p.$('#gs-dlg');
 if(!d){await p.keyboard.press('Control+k');await p.waitForTimeout(500);d=await p.$('#gs-dlg');}
 if(!d){const t=await p.$('.gs-trigger');if(t){await t.click();await p.waitForTimeout(500);d=await p.$('#gs-dlg');}}
 if(!d){console.log('打不开');await b.close();return;}
 await p.mouse.move(20,860);await p.waitForTimeout(250);
 await d.screenshot({path:'review/_pal.png'});
 console.log(JSON.stringify(await p.evaluate(()=>{
  const bar=document.querySelector('.gs-bar'),row=document.querySelector('.gs-row.is-on'),ic=document.querySelector('.gs-ic');
  const cs=e=>e?getComputedStyle(e):{};
  return {条下边:cs(bar).boxShadow.slice(0,60), esc按钮:getComputedStyle(document.querySelector('.gs-close')).display,
   选中底:cs(row).backgroundColor, 图标底:cs(ic).backgroundColor, 图标尺寸:cs(ic).width,
   副标题数:document.querySelectorAll('.gs-sub').length, 分组:[...document.querySelectorAll('.gs-group')].map(e=>e.textContent)};
 }),null,1));
 await b.close();
})();
