const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 console.log(await p.evaluate(()=>{
   const b=document.querySelector('[data-mvapi]');
   const r={exists:!!b,hasOnclick:b?!!b.onclick:null,
     V_apikey:typeof V.apikey, NAV_ROUTE_apikey:NAV_ROUTE.apikey,
     routeHome:ROUTE_HOME('apikey')};
   if(b){try{b.click()}catch(e){r.clickErr=String(e)}}
   r.routeAfter=S.route;
   return r;
 }));
 await p.waitForTimeout(600);
 console.log('route 最终：',await p.evaluate(()=>S.route));
 console.log('报错：',errs.length?errs.slice(0,3):'无');
 await b.close()})();
