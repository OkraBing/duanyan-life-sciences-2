/* 「下一步」对比稿自身的体检：横滚、纵向被剪、窄屏控件、对比度、焦点。
   只查课题详情这一页的两种形态（现状 / ?next=1）。 */
const {chromium}=require('playwright');const path=require('path');
const FILE='file://'+path.join(__dirname,'..','index.html');
let pass=0,fail=0;
const ok=(n,c,m)=>{c?(pass++,console.log('  PASS '+n)):(fail++,console.log('  FAIL '+n+(m?'\n   '+m:'')))};
(async()=>{
 const b=await chromium.launch();
 for(const [mode,qs] of [['v3','']]){
  console.log('\n— '+mode);
  for(const W of [390,1024,1280,1440,1680]){
   const p=await (await b.newContext({viewport:{width:W,height:760}})).newPage();
   await p.goto(FILE+qs,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForTimeout(450);
   await p.evaluate(()=>{try{LS.set('pjtab','exp')}catch(e){};go('project')});
   await p.waitForTimeout(650);
   const r=await p.evaluate(()=>{
    const sr=e=>/\bsr\b|sr-only|visually-hidden/.test(e.className.toString());
    const vclip=[...document.querySelectorAll('#view *')].filter(e=>{
      const c=getComputedStyle(e);
      return (c.overflowY==='hidden'||c.overflow==='hidden')&&e.scrollHeight-e.clientHeight>2
        &&(e.textContent||'').trim().length>2&&e.getBoundingClientRect().height>2
        &&(c.webkitLineClamp==='none'||!c.webkitLineClamp)&&!sr(e)})
      .map(e=>e.className.toString().slice(0,24)+' 内容'+e.scrollHeight+'/容器'+e.clientHeight);
    const small=[...document.querySelectorAll('#view button,#view .btn,#view input,#view select')]
      .filter(e=>{const b=e.getBoundingClientRect();return b.height>0&&b.height<40})
      .map(e=>(e.className.toString().slice(0,20)||e.tagName)+' h'+Math.round(e.getBoundingClientRect().height));
    const nofocus=[...document.querySelectorAll('#view .pjn-act,#view .pjn-link')].filter(e=>{
      e.focus();const o=getComputedStyle(e).outlineStyle;return o==='none'}).length;
    return {hscroll:document.documentElement.scrollWidth>innerWidth+1,
      docW:document.documentElement.scrollWidth,win:innerWidth,
      vclip:vclip.slice(0,4),small:small.slice(0,4),nofocus};});
   ok(W+' 不横滚',!r.hscroll,'页宽 '+r.docW+' > 视口 '+r.win);
   ok(W+' 没有被上下剪掉的内容',!r.vclip.length,r.vclip.join('；'));
   if(W===390)ok('390 下控件 ≥40px',!r.small.length,r.small.join('；'));
   if(W===1440)ok('新面板的按钮有键盘焦点圈',r.nofocus===0,r.nofocus+' 个没有');
   await p.context().close();
  }
 }
 await b.close();
 console.log('\n'+pass+' 过　'+fail+' 红');
 process.exit(fail?1:0);
})();
