const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
await p.route(/^https?:/,r=>r.abort());
const err=[];p.on('pageerror',e=>err.push(e.message));
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(700);
await p.evaluate(()=>go('shelf'));await p.waitForTimeout(500);
const q=await p.$('[data-tool-query]');
const read=()=>p.evaluate(()=>({
  可见卡:[...document.querySelectorAll('.rw-tool-card')].filter(c=>!c.hidden).map(c=>c.querySelector('h3').textContent.trim().slice(0,14)),
  可见组:[...document.querySelectorAll('.rw-tool-groups section')].filter(s=>!s.hidden).length,
  计数:document.querySelector('[data-tool-count]')?.textContent||'',
  空态:document.querySelector('[data-tool-empty]')?.hidden===false?document.querySelector('[data-tool-empty]').textContent:'(隐藏)',
  搜索框左:Math.round(document.querySelector('[data-tool-query]').getBoundingClientRect().left),
  网格左:Math.round(document.querySelector('.rw-tool-grid').getBoundingClientRect().left),
}));
console.log('初始 ',JSON.stringify(await read()));
await q.type('结构');await p.waitForTimeout(300);
console.log('搜结构',JSON.stringify(await read()));
await q.fill('序列');await p.waitForTimeout(300);
console.log('搜序列',JSON.stringify(await read()));
await q.fill('zzz');await p.waitForTimeout(300);
console.log('搜zzz ',JSON.stringify(await read()));
await q.fill('');await p.waitForTimeout(300);
console.log('清空  ',JSON.stringify(await read()));
console.log('焦点还在输入框:',await p.evaluate(()=>document.activeElement.matches('[data-tool-query]')));
await p.locator('#view').screenshot({path:'review/_tools_q.png'});
console.log('JS错误',err);
await b.close()})();
