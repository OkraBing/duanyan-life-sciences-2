// Inspect the public router in isolated browser sessions, one per mode and width.
const {chromium}=require('../test-browser.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=path.join(__dirname,'v3-comparison');
const baseline=process.argv[2]==='before', phase=baseline?'before':'after';
const origin='http://127.0.0.1:'+(baseline?8766:8767);
const shots={mvp:['researchdesk','chat','data','tasklist','vcbench'],full:['project','workbench']};
(async()=>{
  fs.mkdirSync(path.join(out,phase),{recursive:true});
  const browser=await chromium.launch();
  try{await Promise.all(['mvp','full'].flatMap(mode=>[1280,1440,1920].map(async width=>{
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[],rows=[];
    page.on('pageerror',e=>errors.push(String(e.message)));
    await page.goto(origin+(mode==='full'?'/full/':'/'),{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#view .page');
    const routes=await page.evaluate(()=>Object.keys(V));
    for(const route of routes){
      const start=errors.length;
      try{
        await page.evaluate(r=>go(r),route);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const row=await page.evaluate(()=>{
          const v=document.querySelector('#view'),first=v.firstElementChild;
          return {actual:S.route,name:NAVNAME[S.route]||'',heading:v.querySelector('h1,h2,.rw-chat-title strong')?.textContent.trim()||'',root:first?.className||'', sample:v.innerText.trim().replace(/\s+/g,' ').slice(0,80),chars:v.innerText.trim().length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),viewOverflow:Math.max(0,v.scrollWidth-v.clientWidth),controls:v.querySelectorAll('button,input,select,textarea').length};
        });
        rows.push({route,...row,errors:errors.slice(start)});
        if(width===1440&&shots[mode].includes(route)&&row.actual===route){
          await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,phase,mode+'-'+route+'.png'),animations:'disabled'});
        }
      }catch(e){rows.push({route,error:e.message})}
    }
    fs.writeFileSync(path.join(out,phase,mode+'-'+width+'.json'),JSON.stringify(rows,null,2));
    await page.close();
  })))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
