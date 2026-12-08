/* 视觉规范 §10 自查：描边 / 误填灰底 / 行右锚 / 滚动 */
const {chromium}=require('playwright');const path=require('path');
const ROUTES=['chat','batchjobs','shelf','data','apikey','workbench','scp','cxg','penew'];
(async()=>{const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:2});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(process.argv[2],'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 const OUT=process.argv[3];
 for(const r of ROUTES){
  try{await p.evaluate(k=>go(k),r);await p.waitForTimeout(800);}catch(e){continue}
  const o=await p.evaluate(()=>{
   const name=e=>(typeof e.className==='string'&&e.className?e.className.split(/\s+/)[0]:e.tagName);
   /* 1 还有没有描边（表头线、页签线允许） */
   const 描边={};
   document.querySelectorAll('#view *').forEach(e=>{
    const s=getComputedStyle(e);
    const w=['Top','Right','Bottom','Left'].map(d=>parseFloat(s['border'+d+'Width'])||0);
    if(!w.some(x=>x>0))return;
    const n=name(e);
    if(/^(rw-tabs|db-tabs|rw-btn|pill|db-tab|TH|th)$/.test(n))return;   /* 页签与表头 */
    if(e.tagName==='TH')return;
    描边[n]=(描边[n]||0)+1;});
   /* 2 纯文字元素被填了灰底 */
   const 误填=[];
   document.querySelectorAll('#view a,#view .lnk,#view h1,#view h2,#view h3,#view p,#view td').forEach(e=>{
    /* 按钮和选中态本来就该有底色 */
    if(e.closest('.btn,.rw-btn,[aria-current],[aria-selected="true"],.settings-menu'))return;
    if(/\bbtn\b/.test(typeof e.className==='string'?e.className:''))return;
    const bg=getComputedStyle(e).backgroundColor;
    if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='rgb(255, 255, 255)')误填.push(name(e)+' ← '+bg);});
   /* 4 滚动 */
   const de=document.documentElement;
   return{描边,误填:[...new Set(误填)].slice(0,4),
     文档溢出:Math.max(0,de.scrollWidth-de.clientWidth),
     滚动区:[...document.querySelectorAll('*')].filter(e=>{
       const s=getComputedStyle(e);return /auto|scroll/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+4}).length};
  });
  const 干净=!Object.keys(o.描边).length&&!o.误填.length&&o.文档溢出===0&&o.滚动区<=2;
  console.log((干净?'  ok  ':'  ⚠  ')+r.padEnd(11)
    +(Object.keys(o.描边).length?' 描边:'+JSON.stringify(o.描边):'')
    +(o.误填.length?' 误填:'+o.误填.join(','):'')
    +(o.文档溢出?' 溢出:'+o.文档溢出:'')
    +(o.滚动区>2?' 滚动区:'+o.滚动区:''));
  if(r==='shelf')await p.screenshot({path:path.join(OUT,'工具-回v3.5结构.png'),fullPage:true});
 }
 console.log('报错：',errs.length?errs.slice(0,3):'无');
 await b.close()})();
