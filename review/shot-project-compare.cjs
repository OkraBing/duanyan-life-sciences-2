/* 课题详情 现状 / 下一步版 对比截图。
   用法：node review/shot-project-compare.cjs [宽度...]   默认 1280 1680 */
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const OUT=path.join(__dirname,'shots');fs.mkdirSync(OUT,{recursive:true});
const WS=(process.argv.slice(2).map(Number).filter(Boolean));
const WIDTHS=WS.length?WS:[1280,1680];
const FILE='file://'+path.join(__dirname,'..','index.html');
(async()=>{
 const b=await chromium.launch();
 for(const W of WIDTHS)for(const [mode,qs] of [['v3','']]){
  for(const tab of ['kb','exp']){
   const p=await (await b.newContext({viewport:{width:W,height:860},deviceScaleFactor:2})).newPage();
   await p.goto(FILE+qs,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(500);
   await p.evaluate(t=>{try{LS.set('pjtab',t)}catch(e){};go('project')},tab);
   await p.waitForTimeout(700);
   const m=await p.evaluate(()=>{const g=s=>{const e=document.querySelector(s);return e?Math.round(e.getBoundingClientRect().width):null};
    const cut=[...document.querySelectorAll('#view *')].filter(e=>!e.children.length&&e.scrollWidth-e.clientWidth>1&&(e.textContent||'').trim().length>3).length;
    return {left:g('.pjx-side'),right:g('.pjx-chat'),cut};});
   console.log(W+' '+mode+' '+tab+'　左 '+m.left+'　右 '+m.right+'　横向被截的文字 '+m.cut+' 处');
   await p.screenshot({path:path.join(OUT,'pj-'+W+'-'+mode+'-'+tab+'.png')});
   await p.context().close();
  }
 }
 await b.close();
})();
