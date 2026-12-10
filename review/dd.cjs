const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(600);
await p.evaluate(()=>go('tasklist'));await p.waitForTimeout(400);
console.log(JSON.stringify(await p.evaluate(()=>{
 const dd=document.querySelector('#view .rw-filters .ctl-dd');
 const cs=getComputedStyle(dd);
 const hits=[];
 for(const sh of document.styleSheets){try{for(const r of sh.cssRules){
   if(r.style&&(r.style.height||r.style.minHeight)){try{if(dd.matches(r.selectorText))hits.push(r.selectorText.slice(0,60)+' => h:'+r.style.height+' min:'+r.style.minHeight+(r.style.getPropertyPriority('height')?' !imp':''))}catch(e){}}
 }}catch(e){}}
 return {cls:dd.className,height:cs.height,minHeight:cs.minHeight,box:cs.boxSizing,实际:Math.round(dd.getBoundingClientRect().height),规则:hits};
}),null,1));
await b.close()})();
