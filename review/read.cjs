const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
for(const k of process.argv.slice(2)){
 const ok=await p.evaluate(x=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(e=>e.textContent.includes(x));if(!b)return false;b.click();return true},k);
 if(!ok){console.log('缺',k);continue}
 await p.waitForTimeout(700);
 console.log('\n################ '+k+' ################');
 console.log(await p.evaluate(()=>{
  const out=[];
  document.querySelectorAll('#view .turn').forEach(t=>{
   if(t.classList.contains('turn-me')){out.push('【问】'+t.textContent.replace(/\s+/g,' ').trim());return}
   t.querySelectorAll('.cot-s').forEach(s=>{
     out.push('  · '+s.textContent.replace(/\s+/g,' ').trim().slice(0,160));});
   t.querySelectorAll('.turn-p').forEach(x=>out.push('【答】'+x.textContent.replace(/\s+/g,' ').trim()));
   t.querySelectorAll('.kard').forEach(k=>{
     out.push('  ▣ '+(k.querySelector('.kard-h')||k).textContent.replace(/\s+/g,' ').trim().slice(0,70));
     k.querySelectorAll('.hint').forEach(h=>out.push('      注：'+h.textContent.replace(/\s+/g,' ').trim()));});
  });
  return out.join('\n');
 }));
}
await b.close()})();
