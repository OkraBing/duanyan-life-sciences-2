const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(600);
await p.evaluate(()=>go('tasklist'));await p.waitForTimeout(500);
console.log(JSON.stringify(await p.evaluate(()=>{
 const bar=document.querySelector('#view .rw-filters');
 const sel=bar.querySelector('select');
 const cs=getComputedStyle(sel);
 const r=sel.getBoundingClientRect();
 const search=bar.querySelector('input');
 const sr=search.getBoundingClientRect();
 return {条html:bar.outerHTML.replace(/\s+/g,' ').slice(0,420),
  select:{pos:cs.position,op:cs.opacity,z:cs.zIndex,w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.left),y:Math.round(r.top),
    指针:cs.pointerEvents,可聚焦:sel.tabIndex},
  搜索框:{x:Math.round(sr.left),y:Math.round(sr.top),w:Math.round(sr.width),h:Math.round(sr.height)},
  重叠:!(r.right<sr.left||r.left>sr.right||r.bottom<sr.top||r.top>sr.bottom),
  这点上是谁:(()=>{const e=document.elementFromPoint(r.left+5,r.top+5);return e.tagName+'.'+(typeof e.className==='string'?e.className:'')})()};
}),null,1));
await b.close()})();
