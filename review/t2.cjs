const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('vOTU'));b&&b.click()});
await p.waitForTimeout(800);
const r=await p.evaluate(()=>{
 const vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1};
 const rad=new Map(),sh=new Map();
 [...document.querySelectorAll('#view button,#view .rw-panel,#view .kard,#view input,#view select,#view .ctl-dd')].filter(vis).forEach(e=>{
  const v=getComputedStyle(e).borderRadius;if(!v||v==='0px'||v.includes('999'))return;
  if(!rad.has(v))rad.set(v,[]);rad.get(v).push((e.className||e.tagName).slice(0,26));});
 [...document.querySelectorAll('#view *')].filter(vis).forEach(e=>{
  const v=getComputedStyle(e).boxShadow;if(!v||v==='none')return;
  if(!sh.has(v))sh.set(v,[]);sh.get(v).push((e.className||e.tagName).slice(0,24));});
 return {圆角:[...rad].map(([k,v])=>({k,n:v.length,例:[...new Set(v)].slice(0,3)})),
   阴影:[...sh].map(([k,v])=>({k:k.slice(0,52),n:v.length,例:[...new Set(v)].slice(0,3)}))};
});
console.log(JSON.stringify(r,null,1));
/* ⑯ 外链 */
await p.evaluate(()=>go('chat'));await p.waitForTimeout(400);
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('人血红蛋白 α 链的功能'));b&&b.click()});
await p.waitForTimeout(700);
console.log('外链',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#view a[href^=http]')].map(a=>({t:a.textContent.trim(),href:a.href.slice(0,46),target:a.target,aria:a.getAttribute('aria-label')})))));
await b.close()})();
