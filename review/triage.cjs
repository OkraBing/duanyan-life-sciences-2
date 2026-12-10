const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(800);
/* ⑫ 指路词在哪 */
console.log('⑫', JSON.stringify(await p.evaluate(()=>{
  const hits=[];
  const w=document.createTreeWalker(document.getElementById('view'),NodeFilter.SHOW_TEXT);
  let n;while(n=w.nextNode()){if(/下方的|点击这里|此处/.test(n.textContent))
    hits.push({文:n.textContent.trim().slice(0,70),父:n.parentElement.className||n.parentElement.tagName});}
  return hits;})));
/* ㉒ 对比度：按颜色归类 */
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('vOTU'));b&&b.click()});
await p.waitForTimeout(800);
console.log('㉒', JSON.stringify(await p.evaluate(()=>{
  const L=c=>{const m=String(c).match(/\d+(\.\d+)?/g);if(!m)return null;
    const[r,g,bl]=m.slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
    return .2126*r+.7152*g+.0722*bl};
  const CR=(a,b)=>{const l1=L(a),l2=L(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)};
  const bg=e=>{let x=e;while(x&&x!==document.documentElement){const c=getComputedStyle(x).backgroundColor;
    if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c))return c;x=x.parentElement}return 'rgb(255,255,255)'};
  const m=new Map();
  [...document.querySelectorAll('#view *')].forEach(e=>{
    const t=(e.textContent||'').trim();if(!t||e.children.length)return;
    const r=e.getBoundingClientRect();if(r.width<2)return;
    const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize);
    const need=fs>=18.66||(fs>=14&&cs.fontWeight>=700)?3:4.5;
    const cr=CR(cs.color,bg(e));
    if(cr>=need)return;
    const k=cs.color+' on '+bg(e)+' @'+cs.fontSize;
    if(!m.has(k))m.set(k,{cr:+cr.toFixed(2),n:0,类:e.className||e.tagName,例:t.slice(0,14)});
    m.get(k).n++;});
  return [...m].map(([k,v])=>({配色:k,...v})).sort((a,b)=>b.n-a.n).slice(0,8);}),null,1));
/* ㊲ 分隔线 */
console.log('㊲', JSON.stringify(await p.evaluate(()=>{
  const m=new Map();
  [...document.querySelectorAll('#view *')].forEach(e=>{
    const cs=getComputedStyle(e);if(cs.borderBottomWidth==='0px')return;
    const r=e.getBoundingClientRect();if(r.width<2)return;
    const k=cs.borderBottomWidth+' '+cs.borderBottomColor;
    if(!m.has(k))m.set(k,{n:0,类:(typeof e.className==='string'?e.className:e.tagName).slice(0,28)});
    m.get(k).n++;});
  return [...m].map(([k,v])=>({线:k,...v}));}),null,1));
/* ㊺ PSG 卡片里到底有没有标来源 */
await p.evaluate(()=>{const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')].find(x=>x.textContent.includes('PSG'));b&&b.click()});
await p.waitForTimeout(800);
console.log('㊺', JSON.stringify(await p.evaluate(()=>
  [...document.querySelectorAll('#view .kard')].map(k=>({
    标题:k.querySelector('.kard-h strong')?.textContent.trim(),
    右上角:k.querySelector('.kard-h .mut2')?.textContent.trim()||'(无)'})))));
await b.close()})();
