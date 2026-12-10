const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:3});
 await p.goto('file://'+path.resolve('mvp.html'));await p.waitForTimeout(800);
 // 量箭头三角在两个状态下的实际墨迹位置（截图像素比较）
 const r=await p.evaluate(async()=>{
  const gn=document.querySelector('#chatGroups .group-name');
  const sp=gn.querySelector('span[aria-hidden]');
  const box=()=>{const r=sp.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(v=>+v.toFixed(1))};
  const a=box();gn.click();await new Promise(r=>setTimeout(r,300));
  const sp2=document.querySelector('#chatGroups .group-name span[aria-hidden]');
  const r2=sp2.getBoundingClientRect();
  return {展开:a,折叠:[r2.left,r2.top,r2.width,r2.height].map(v=>+v.toFixed(1))};
 });
 console.log(JSON.stringify(r));
 await b.close();
})();
