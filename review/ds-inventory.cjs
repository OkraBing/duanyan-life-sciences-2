/* 设计规范的第一步是盘点：把 23 个页面真正渲染出来的字号、字重、行高、
   圆角、描边、阴影、颜色全抓一遍，看清现在到底有几档。
   规范要写的是「收敛成几档」，没有这份底账就只能凭印象定。
   用法：node review/ds-inventory.cjs  → work/ds-inventory.md */
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const FILE='file://'+path.join(__dirname,'..','index.html');
const OUT=path.join(__dirname,'..','work','ds-inventory.md');
const PAGES=['workbench','chat','chats','projects','project','materials','shared','sharednew',
 'lab','labnew','devices','shelf','toolnew','data','databasenew','mdl','dsets','dsnew',
 'trainnew','bnew','set','schedules','settings'];

const grab=()=>{
 const V=document.getElementById('view');if(!V)return null;
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);
   return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.opacity!=='0'};
 const out={type:{},radius:{},shadow:{},border:{},color:{},bg:{},btn:{},gap:{}};
 const bump=(o,k,sample)=>{if(!o[k])o[k]={n:0,eg:[]};o[k].n++;
   if(o[k].eg.length<3&&sample&&!o[k].eg.includes(sample))o[k].eg.push(sample)};
 const nm=e=>{const t=(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,18);
   return (e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:e.tagName.toLowerCase())+(t?'「'+t+'」':'')};
 for(const e of V.querySelectorAll('*')){
  if(!vis(e))continue;
  const c=getComputedStyle(e);
  const txt=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
  if(txt){
    const lh=c.lineHeight==='normal'?'normal':Math.round(parseFloat(c.lineHeight))+'px';
    bump(out.type,`${Math.round(parseFloat(c.fontSize))}/${c.fontWeight}/${lh}`,nm(e));
    bump(out.color,c.color,nm(e));
  }
  if(c.borderRadius&&c.borderRadius!=='0px')bump(out.radius,c.borderRadius,nm(e));
  if(c.boxShadow&&c.boxShadow!=='none')bump(out.shadow,c.boxShadow.slice(0,60),nm(e));
  const bw=c.borderTopWidth;
  if(bw&&bw!=='0px')bump(out.border,`${bw} ${c.borderTopColor}`,nm(e));
  if(c.backgroundColor&&c.backgroundColor!=='rgba(0, 0, 0, 0)')bump(out.bg,c.backgroundColor,nm(e));
  if(c.display==='flex'&&c.gap&&c.gap!=='normal')bump(out.gap,c.gap,nm(e));
  if(e.tagName==='BUTTON'){
    bump(out.btn,`${c.height.replace('.5','')}|${c.backgroundColor}|${c.borderTopWidth} ${c.borderTopColor}|${c.borderRadius}|${Math.round(parseFloat(c.fontSize))}/${c.fontWeight}`,nm(e));
  }
 }
 return out;
};

(async()=>{
 const b=await chromium.launch();
 const p=await (await b.newContext({viewport:{width:1440,height:960}})).newPage();
 await p.goto(FILE,{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(900);
 const vars=await p.evaluate(()=>{
   const cs=getComputedStyle(document.documentElement);const o={};
   for(const s of document.styleSheets){let rs;try{rs=s.cssRules}catch(e){continue}
     for(const r of rs||[]){if(r.style&&r.selectorText===':root')
       for(const k of r.style){if(k.startsWith('--'))o[k]=cs.getPropertyValue(k).trim()}}}
   return o;});
 const all={type:{},radius:{},shadow:{},border:{},color:{},bg:{},btn:{},gap:{}};
 for(const r of PAGES){
  await p.evaluate(r=>{try{go(r)}catch(e){}},r);
  await p.waitForTimeout(420);
  const d=await p.evaluate(grab); if(!d)continue;
  for(const k of Object.keys(all))for(const [kk,v] of Object.entries(d[k])){
    if(!all[k][kk])all[k][kk]={n:0,eg:[]};
    all[k][kk].n+=v.n;
    for(const e of v.eg)if(all[k][kk].eg.length<4&&!all[k][kk].eg.includes(e))all[k][kk].eg.push(e);
  }
 }
 const sec=(t,o,hint)=>{
  const rows=Object.entries(o).sort((a,b)=>b[1].n-a[1].n);
  let s=`\n## ${t}（${rows.length} 档）\n\n${hint}\n\n| 值 | 用了几处 | 例子 |\n|---|---|---|\n`;
  for(const [k,v] of rows)s+=`| \`${k}\` | ${v.n} | ${v.eg.join('、')} |\n`;
  return s;};
 let md='# 设计规范底账：现在到底有几档（机器抓的）\n\n';
 md+='1440×960，23 个页面，只统计真的渲染出来、看得见的元素。生成命令：`node review/ds-inventory.cjs`\n\n';
 md+='## :root 变量的计算值\n\n| 变量 | 值 |\n|---|---|\n';
 for(const [k,v] of Object.entries(vars).sort())md+=`| \`${k}\` | \`${v}\` |\n`;
 md+=sec('字阶：字号 / 字重 / 行高',all.type,'同一档的不同写法会在这里分开出现。超过 6 档就是没收敛。');
 md+=sec('文字颜色',all.color,'一个层级一个颜色，不该按「这列想弱一点」临时降色。');
 md+=sec('圆角',all.radius,'应该是一条阶梯：面板 > 卡 > 控件 > 标签，不是每层都一样。');
 md+=sec('描边',all.border,'');
 md+=sec('阴影',all.shadow,'只表达层级：浮层有、页面内容没有。');
 md+=sec('底色',all.bg,'');
 md+=sec('按钮：高 | 底色 | 描边 | 圆角 | 字号/字重',all.btn,'一个产品应该只有四种按钮。这里有几种就是几种。');
 md+=sec('flex 间距',all.gap,'只取 token 阶梯里的值。');
 fs.mkdirSync(path.dirname(OUT),{recursive:true});
 fs.writeFileSync(OUT,md);
 console.log('写到 '+OUT);
 for(const k of Object.keys(all))console.log(`${k}: ${Object.keys(all[k]).length} 档`);
 await b.close();
})();
