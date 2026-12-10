const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(700);
await p.evaluate(()=>go('shelf'));await p.waitForTimeout(500);
console.log(JSON.stringify(await p.evaluate(()=>{
 const secs=[...document.querySelectorAll('#view .rw-tool-groups > section')].map(s=>({
  组:s.querySelector('h2').textContent.trim(),
  卡:[...s.querySelectorAll('.rw-tool-card')].map(c=>({
    名:c.querySelector('h3').textContent.trim().slice(0,22),
    小类:c.querySelector('.rw-discipline')?.textContent.trim()||'',
  }))}));
 const V=document.getElementById('view');
 return {分组数:secs.length,工具数:secs.reduce((n,s)=>n+s.卡.length,0),
  页高:Math.round(V.scrollHeight),视口高:Math.round(V.clientHeight),
  网格左:Math.round(document.querySelector('.rw-tool-grid').getBoundingClientRect().left),
  详情:secs};
}),null,1));
await b.close()})();
