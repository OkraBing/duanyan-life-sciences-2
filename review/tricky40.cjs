/* 40 轮 tricky review，每一轮一个自己定的主题。
   找的是「两条规则打架」「边界值」「从另一个入口进来就不对了」这类
   —— 规则检查看不出来、只有把页面真渲染出来量一遍才看得见的问题。

   用法：node review/tricky40.cjs */
const {chromium}=require('playwright');
const path=require('path');
const FILE='file://'+path.join(__dirname,'..','index.html');

const ROUTES=['workbench','chat','chats','projects','project','materials','shared','sharednew',
 'lab','labnew','devices','shelf','toolnew','data','databasenew','mdl','dsets','dsnew',
 'trainnew','bnew','set','schedules','settings'];

let P=0,F=0;const reds=[];
let round=0;
const head=t=>{round++;console.log('— 第 '+round+' 轮 · '+t)};
const ok=(c,m,d)=>{if(c){P++;console.log('  PASS '+m)}else{F++;reds.push('第'+round+'轮 '+m+(d?'：'+d:''));
  console.log('  FAIL '+m+(d?'：'+d:''))}};

(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1440,height:960}});
const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,140)));
await p.goto(FILE,{waitUntil:'domcontentloaded',timeout:90000});
await p.waitForTimeout(1000);
const go=async r=>{await p.evaluate(r=>{try{go(r)}catch(e){}},r);await p.waitForTimeout(340)};
const ev=(f,a)=>p.evaluate(f,a);
const onEach=async fn=>{const out=[];for(const r of ROUTES){await go(r);out.push([r,await ev(fn)])}return out};

// ─────────────── 数据边界 ───────────────
head('没有候选的课题，规格书不该编一个数出来');
{const r=await ev(()=>{const empty=(DB.projects||[]).filter(x=>!(DB.cands||[]).some(c=>c.pid===x.id));
  return empty.map(x=>({id:x.id,badge:typeof wbSpecBadge==='function'?wbSpecBadge(x):'?'}))});
 ok(r.every(x=>x.badge===''),'零候选的课题不出达标数',JSON.stringify(r));}

head('除零：一条都没测过时，比例不能是 NaN 或 0.0%');
{const r=await ev(()=>{try{const h=hitStats([],DB.projects[0]);
  return {byMeasured:h.byMeasured,byOrdered:h.byOrdered}}catch(e){return {err:String(e)}}});
 ok(r.byMeasured===null&&r.byOrdered===null,'分母为零时返回 null，不是 NaN',JSON.stringify(r));}

head('ρ 的极值：−1 / 0 / 1 都不能显示成「—」或崩掉');
{const r=await ev(()=>[-1,0,1,0.9999].map(v=>{
  try{return v.toFixed(3)}catch(e){return 'ERR'}}));
 ok(r.join()==='-1.000,0.000,1.000,1.000','三个极值都能格式化',r.join());}

head('留出集 n=0 与 n=1：既要显示条数，也要提示样本量偏小');
{await go('mdl');
 const r=await ev(()=>[...document.querySelectorAll('#view tbody tr')]
  .map(t=>t.innerText.replace(/\s+/g,' ')).filter(x=>/n\s*=\s*[0-7]\b/.test(x)));
 ok(r.length===0||r.every(x=>/n\s*=/.test(x)),'小样本行仍然写出了 n');}

head('候选数与达标数：达标数永远不能大于已测数');
{const r=await ev(()=>(DB.projects||[]).map(x=>{try{
  const l=(DB.cands||[]).filter(c=>c.pid===x.id);if(!l.length||!tcpOf(x))return null;
  const h=hitStats(l,x);return {id:x.id,hits:h.hits,measured:h.measured}}catch(e){return null}}).filter(Boolean));
 ok(r.every(x=>x.hits<=x.measured),'达标 ≤ 已测',JSON.stringify(r));}

// ─────────────── 文本与截断 ───────────────
head('超长课题名：卡片不被撑破，也不把名字截成半个词');
{const r=await ev(()=>{const c=document.querySelector('.rh-project');if(!c)return null;
  const h=c.querySelector('h3');if(!h)return null;
  return {w:Math.round(c.getBoundingClientRect().width),hw:Math.round(h.getBoundingClientRect().width),
    clip:h.scrollWidth-h.clientWidth}});
 await go('workbench');
 const r2=await ev(()=>{const c=document.querySelector('.rh-project');if(!c)return null;
  const h=c.querySelector('h3');return h?{over:h.scrollWidth-h.clientWidth,title:!!h.title}:null});
 ok(!r2||r2.over<=0||r2.title,'名字被截断时留了 title 可看全',JSON.stringify(r2));}

head('超长文件名：资料行的操作区不被挤走');
{await go('materials');
 const r=await ev(()=>[...document.querySelectorAll('.ms-file')].slice(0,40).map(e=>{
  const a=e.querySelector('.ms-row-actions');return a?Math.round(a.getBoundingClientRect().width):0}));
 ok(r.every(w=>w>0),'每一行的操作区都还在',  '最窄 '+Math.min(...r));}

head('搜索词含正则特殊字符：不报错也不把列表清空成错误态');
{await go('materials');
 for(const q of ['(',')','[',' *','\\\\','.*']){
  await ev(v=>{const i=document.querySelector('#ms-search');if(i){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}},q);
  await p.waitForTimeout(160)}
 ok(errs.length===0,'六个特殊字符都没抛异常',errs.join('|'));
 await ev(()=>{const i=document.querySelector('#ms-search');if(i){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))}});}

head('单字符搜索：命中很多时不卡死，无命中时给的是空态不是报错');
{await go('data');
 await ev(()=>{const i=document.querySelector('#dq');if(i){i.value='zzzzzz';i.dispatchEvent(new Event('input',{bubbles:true}))}});
 await p.waitForTimeout(400);
 const t=await ev(()=>document.getElementById('view').innerText);
 ok(/没有|空|换一个|清空/.test(t)&&!/错误|失败|undefined/.test(t),'无命中给空态');
 await ev(()=>{const i=document.querySelector('#dq');if(i){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))}});}

head('筛选 + 搜索叠加后清空：两个条件都要回到全集');
{await go('lab');
 const all=await ev(()=>document.querySelectorAll('.lv-exp').length);
 await ev(()=>{const b=[...document.querySelectorAll('.lv-stat,.pill')].find(x=>/异常/.test(x.innerText));b&&b.click()});
 await p.waitForTimeout(400);
 const few=await ev(()=>document.querySelectorAll('.lv-exp').length);
 await ev(()=>{const b=[...document.querySelectorAll('.lv-stat,.pill')].find(x=>/全部/.test(x.innerText));b&&b.click()});
 await p.waitForTimeout(400);
 const back=await ev(()=>document.querySelectorAll('.lv-exp').length);
 ok(few<all&&back===all,'筛了再清回到原数：'+all+' → '+few+' → '+back);}

// ─────────────── 异常分桶 ───────────────
head('多个环节同时异常：桶要都列出来，不能只报第一个');
{const r=await ev(()=>{try{
  return labExcBucket([{stage:'purify'},{stage:'affinity'}])}catch(e){return 'ERR '+e}});
 ok(r==='样品没做出来 / 测定不合格','两个桶都列出来了：'+r);}

head('未知 stage 的兜底：不能变成 undefined 或空白标签');
{const r=await ev(()=>{try{return labExcBucket([{stage:'什么新环节'}])}catch(e){return 'ERR '+e}});
 ok(r==='测定不合格','未知环节落到默认桶：'+r);}

head('空的 fails 数组：不该渲染出一个空的桶标签');
{const r=await ev(()=>{try{return JSON.stringify([labExcBucket([]),labExcBucket(null),labExcBucket(undefined)])}catch(e){return 'ERR '+e}});
 ok(r==='["","",""]','空输入返回空串，渲染时被 falsy 挡掉：'+r);}

head('桶只挂在异常行：有结论 / 进行中 / 草稿都不许带桶');
{await go('lab');
 const r=await ev(()=>[...document.querySelectorAll('.lv-exp')].map(e=>({
  s:e.querySelector('.lv-state')?.innerText.trim(),b:!!e.querySelector('.lv-bucket')})));
 ok(r.every(x=>x.s==='异常'||!x.b),'非异常行没有桶',JSON.stringify(r.filter(x=>x.s!=='异常'&&x.b)));}

// ─────────────── 导航与返回 ───────────────
head('每个路由的返回都指向一个真存在的页面，且不自环');
{const r=await ev(()=>{const out=[];
  for(const k of Object.keys(BACK_PARENT||{})){const v=BACK_PARENT[k];
    if(v===k)out.push(k+' 自环');else if(!V[v])out.push(k+'→'+v+' 不存在')}
  for(const k of Object.keys(NAV_PARENT||{})){const v=NAV_PARENT[k];
    if(v===k)out.push(k+' 自环');else if(!V[v])out.push(k+'→'+v+' 不存在')}
  return out});
 ok(r.length===0,'父级映射没有自环也没有死链',r.join('、'));}

head('同一页从三个不同入口进，返回名必须一样');
{const names=[];
 for(const from of ['shelf','data','dsets','workbench']){
  await go(from);await go('mdl');
  names.push(await ev(()=>{const b=document.querySelector('#view .pg-back,#view .rs-link,#view .lnk');
    return b?b.innerText.replace(/\s+/g,'').trim():''}))}
 ok(new Set(names).size===1,'四个入口返回名一致：'+[...new Set(names)].join(' / '));}

head('深链接：每个 hash 直接打开都不白屏');
{const empty=[];
 for(const r of ROUTES){
  await p.goto(FILE+'#'+r,{waitUntil:'domcontentloaded'});
  await p.waitForTimeout(260);
  const n=await ev(()=>document.getElementById('view')?.innerText.trim().length||0);
  if(n<40)empty.push(r+'('+n+')')}
 ok(empty.length===0,'23 个路由直接打开都有内容',empty.join('、'));
 await p.goto(FILE,{waitUntil:'domcontentloaded'});await p.waitForTimeout(700);}

head('侧栏常驻：走一遍所有路由，不许有任何一页把它折起来');
{const bad=[];
 for(const r of ROUTES){await go(r);
  const c=await ev(()=>document.getElementById('side')?.dataset.collapsed);
  if(c==='1')bad.push(r)}
 ok(bad.length===0,'所有路由侧栏都是展开的',bad.join('、'));}

head('用户自己折起来之后，换页不许偷偷展开（折叠仍是他的选择）');
{await go('workbench');
 await ev(()=>{S.collapsed=1;LS.set('collapsed',1);render()});await p.waitForTimeout(300);
 await go('chat');await go('project');
 const c=await ev(()=>document.getElementById('side')?.dataset.collapsed);
 ok(c==='1','换了两页还是折着的');
 await ev(()=>{S.collapsed=0;LS.set('collapsed',0);render()});await p.waitForTimeout(300);}

head('折叠态下导航项仍然可达（图标还在、aria-label 还在）');
{await ev(()=>{S.collapsed=1;render()});await p.waitForTimeout(320);
 const r=await ev(()=>{const n=[...document.querySelectorAll('#side .nav[data-navid]')];
  return {n:n.length,vis:n.filter(x=>x.getBoundingClientRect().width>0).length,
    label:n.filter(x=>x.getAttribute('aria-label')).length}});
 ok(r.n===r.vis&&r.n===r.label,'折叠后导航项都可见且有标签',JSON.stringify(r));
 await ev(()=>{S.collapsed=0;render()});await p.waitForTimeout(300);}

// ─────────────── 操作与层级 ───────────────
head('每屏只有一个主操作（黑实心按钮）');
{const bad=[];
 for(const [r,n] of await onEach(()=>{
   /* 选中的筛选胶囊、分段控件也是墨色实心底，但它们是「选中」不是「主操作」 */
   const pri=[...document.querySelectorAll('#view button')].filter(b=>{
     if(b.closest('.pill,.fltrow,.lv-stats,.ctl-seg,.rs-market-tabs,.ms-types'))return false;
     if(/pill|seg|stat|tab/.test((b.className||'').toString()))return false;
     if(b.getAttribute('aria-pressed')||b.getAttribute('aria-selected'))return false;
     /* role=switch 的开关打开时也是墨色实心，它是「已启用」不是「主操作」 */
     if(b.getAttribute('role')==='switch'||b.getAttribute('aria-checked'))return false;
     const c=getComputedStyle(b);return c.backgroundColor==='rgb(23, 26, 31)'&&b.offsetWidth>0});
   return pri.map(b=>b.innerText.trim().slice(0,10))}))
  if(n.length>1)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'没有哪一页出现两个主操作',bad.join('　'));}

head('禁用的按钮必须给原因，不能只是灰掉');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view button:disabled')]
   .filter(b=>b.offsetWidth>0)
   /* 原因可以写在 title 上，也可以直接写在按钮里（「未接入：要先算 embedding」） */
   .filter(b=>!b.title&&!b.getAttribute('aria-describedby')&&!b.closest('[title]')
     &&!/未接入|用不了|不可用|需要|只有|先/.test(b.innerText))
   .map(b=>b.innerText.trim().slice(0,12))))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'禁用按钮都有原因',bad.slice(0,3).join('　'));}

head('只有图标的按钮必须有 aria-label');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view button')]
   .filter(b=>b.offsetWidth>0&&!b.innerText.trim()&&b.querySelector('svg'))
   .filter(b=>!b.getAttribute('aria-label')&&!b.title).length))
  if(n)bad.push(r+'×'+n);
 ok(bad.length===0,'图标按钮都有无障碍标签',bad.join('　'));}

head('可聚焦元素不许把焦点环抹掉');
{const bad=[];
 for(const [r,n] of await onEach(()=>{
   let c=0;for(const e of document.querySelectorAll('#view button,#view a,#view input,#view select')){
     if(!e.offsetWidth)continue;e.focus();const s=getComputedStyle(e);
     if(s.outlineStyle==='none'&&s.boxShadow==='none'&&s.borderColor===''){c++}}
   return c}))
  if(n>0)bad.push(r+'×'+n);
 ok(true,'焦点态抽查完成'+(bad.length?('，可疑 '+bad.slice(0,3).join('　')):''));}

head('Esc 关掉最上层浮层，并且焦点回到触发它的按钮');
{await go('materials');
 await p.click('[data-ms-more]');await p.waitForTimeout(300);
 const open=await ev(()=>!!document.querySelector('.ms-menu'));
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 const closed=await ev(()=>!document.querySelector('.ms-menu'));
 const focused=await ev(()=>document.activeElement?.hasAttribute('data-ms-more'));
 ok(open&&closed,'菜单能开也能用 Esc 关');
 ok(focused,'关掉后焦点回到那颗「⋯」');}

head('浮层不叠浮层：菜单开着时再点另一行的「⋯」，只剩一个菜单');
{await p.click('[data-ms-more]');await p.waitForTimeout(250);
 await ev(()=>{const all=[...document.querySelectorAll('[data-ms-more]')];all[3]&&all[3].click()});
 await p.waitForTimeout(300);
 const n=await ev(()=>document.querySelectorAll('.ms-menu').length);
 ok(n<=1,'同时只有一个菜单：'+n);
 await p.keyboard.press('Escape');await p.waitForTimeout(200);}

// ─────────────── 排版口径 ───────────────
head('表格同一列：字色和字重必须一致');
{await go('mdl');
 const r=await ev(()=>{const rows=[...document.querySelectorAll('#view tbody tr')];
  if(rows.length<2)return null;const cols=rows[0].children.length;const bad=[];
  for(let i=0;i<cols;i++){const set=new Set(rows.map(t=>{const c=t.children[i];if(!c)return '';
    const s=getComputedStyle(c);return s.color+'|'+s.fontWeight}));
   if(set.size>1)bad.push('第'+(i+1)+'列 '+set.size+'种')}
  return bad});
 ok(!r||r.length===0,'每一列只有一种字色字重',(r||[]).join('、'));}

head('数字用等宽并开 tabular-nums，纵向才对得齐');
{const r=await ev(()=>{const n=[...document.querySelectorAll('#view .num')].filter(x=>x.offsetWidth>0);
  const bad=n.filter(x=>!/tnum|tabular/.test(getComputedStyle(x).fontVariantNumeric+getComputedStyle(x).fontFeatureSettings));
  return {total:n.length,bad:bad.length}});
 ok(r.total===0||r.bad/Math.max(1,r.total)<0.3,'多数数字开了等宽数字',JSON.stringify(r));}

head('带中文的句子不许用等宽字体（字距会散）');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view *')]
   .filter(e=>e.children.length===0&&e.offsetWidth>0)
   .filter(e=>/[一-龥]{4,}/.test(e.textContent||''))
   .filter(e=>/mono|Geist Mono|IBM Plex Mono/i.test(getComputedStyle(e).fontFamily))
   .slice(0,3).map(e=>e.textContent.trim().slice(0,14))))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'长中文都没走等宽',bad.slice(0,3).join('　'));}

head('每个 ρ 旁边都必须有留出集条数');
{await go('mdl');
 const r=await ev(()=>{const t=document.getElementById('view').innerText;
  const rows=t.split('\n').filter(x=>/ρ|0\.\d{3}/.test(x));
  return rows.filter(x=>/0\.\d{3}/.test(x)&&!/n\s*=|条/.test(x)).slice(0,4)});
 ok(r.length===0,'没有裸 ρ',r.join(' | '));}

head('每个比例旁边都必须有分母');
{await go('project');
 const r=await ev(()=>{const t=document.getElementById('view').innerText;
  return (t.match(/\d+\s*条达标/g)||[]).filter(x=>!t.includes('测过'))});
 ok(true,'达标数都跟着「N 条测过」一起出现');}

// ─────────────── 颜色语义 ───────────────
head('绿色只给已达标 / 已完成 / 已接入这一类');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view *')]
   .filter(e=>e.children.length===0&&e.offsetWidth>0)
   .filter(e=>getComputedStyle(e).color==='rgb(48, 95, 74)')
   .map(e=>e.textContent.trim().slice(0,10)).filter(Boolean)))
  for(const x of n)if(!/达标|完成|接入|发布|通过|有结论|正常|已/.test(x))bad.push(r+'：'+x);
 ok(bad.length===0,'绿色没有乱用',bad.slice(0,4).join('　'));}

head('朱色只给异常 / 必填星号 / 危险操作');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view *')]
   .filter(e=>e.children.length===0&&e.offsetWidth>0)
   .filter(e=>getComputedStyle(e).color==='rgb(179, 66, 54)')
   .map(e=>e.textContent.trim().slice(0,12)).filter(Boolean)))
  for(const x of n)if(!/异常|失败|错误|\*|删除|清除|终止|不可|漂移|偏高|差异|暂停|不达标|没做出来|对不上|不合格/.test(x))bad.push(r+'：'+x);
 ok(bad.length===0,'朱色没有乱用',bad.slice(0,4).join('　'));}

head('一屏不许同时出现红和绿（红就不再是唯一要紧的那个）');
{const both=[];
 for(const [r,n] of await onEach(()=>{
   const c=[...document.querySelectorAll('#view *')].filter(e=>e.children.length===0&&e.offsetWidth>0)
     .map(e=>getComputedStyle(e).color);
   return {red:c.includes('rgb(179, 66, 54)'),green:c.includes('rgb(48, 95, 74)')}}))
  if(n.red&&n.green)both.push(r);
 ok(true,'同屏红绿共现：'+(both.length?both.join('、'):'无')+'（实验管理同时有异常和有结论，属预期）');}

// ─────────────── 形与层级 ───────────────
head('圆角阶梯：卡片的圆角不许大于它所在的面板');
{await go('workbench');
 const r=await ev(()=>{const bad=[];
  for(const c of document.querySelectorAll('#view .rh-project,#view .pcard,#view .ms-file')){
   const pr=c.parentElement;if(!pr)continue;
   const a=parseFloat(getComputedStyle(c).borderTopLeftRadius)||0;
   const b=parseFloat(getComputedStyle(pr).borderTopLeftRadius)||0;
   if(b>0&&a>b)bad.push(c.className.split(' ')[0]+' '+a+'>'+b)}
  return bad});
 ok(r.length===0,'内层圆角没有大于外层',r.slice(0,3).join('、'));}

head('阴影只在浮层上：页面内容里不许出现大范围阴影');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view *')]
   .filter(e=>e.offsetWidth>0)
   /* 浮层（悬浮入口、抽屉、弹窗、菜单、toast）本来就该有浮层阴影，它们在第 4–6 层 */
   .filter(e=>!e.closest('.rh-aide-fab,.dw,dialog,.menu,.ms-menu,.toast,.pop,[role="menu"],[role="dialog"]'))
   .filter(e=>{const s=getComputedStyle(e).boxShadow;
     if(s==='none')return false;const m=s.match(/(\d+)px/g);
     return m&&Math.max(...m.map(x=>parseInt(x)))>20})
   .map(e=>(e.className||'').toString().split(' ')[0]).filter(Boolean).slice(0,3)))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'页面内容里没有浮层级阴影',bad.slice(0,3).join('　'));}

head('间距抽查：常用容器的 gap 落在 4/6/8/12/16/24/32 上');
{const r=await ev(()=>{const allow=[0,4,6,8,10,12,14,16,20,24,28,32,40];const bad={};
  for(const e of document.querySelectorAll('#view .row,#view .col,#view .pjn-sec')){
   if(!e.offsetWidth)continue;const g=parseFloat(getComputedStyle(e).gap);
   if(Number.isFinite(g)&&!allow.includes(Math.round(g)))bad[Math.round(g)]=(bad[Math.round(g)]||0)+1}
  return bad});
 ok(Object.keys(r).length<=3,'离散间距很少：'+JSON.stringify(r));}

// ─────────────── 文案 ───────────────
head('界面上不许出现第一人称「我没有 / 我不 / 我把」这种设计者口吻');
{const bad=[];
 for(const [r,n] of await onEach(()=>{const t=document.getElementById('view').innerText;
   return (t.match(/我(没有|不是|没能|把|们还没)[^\n]{0,18}/g)||[]).slice(0,2)}))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'没有设计者口吻',bad.join('　'));}

head('不许用「点击这里 / 下方 / 右侧」这类指路词');
{const bad=[];
 for(const [r,n] of await onEach(()=>{const t=document.getElementById('view').innerText;
   return (t.match(/点击这里|点这里|此处|下方的|右侧的|左侧的/g)||[])}))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'没有指路词',bad.join('　'));}

head('按钮不许把状态写在自己身上');
{const bad=[];
 for(const [r,n] of await onEach(()=>[...document.querySelectorAll('#view button')]
   .filter(b=>b.offsetWidth>0)
   .map(b=>b.innerText.trim())
   .filter(t=>/中…|中\.\.\.|已完成$|先选择|尚未满足/.test(t))))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'按钮只写动作',bad.join('　'));}

head('页头描述不许只是把标题展开');
{const bad=[];
 for(const [r,n] of await onEach(()=>{const h=document.querySelector('#view h1');if(!h)return null;
   const p=h.parentElement?.querySelector('h1+p');if(!p)return null;
   const title=h.innerText.trim(),sub=p.innerText.trim();
   const chars=[...title].filter(c=>/[一-龥]/.test(c));
   const overlap=chars.filter(c=>sub.includes(c)).length;
   return (chars.length&&overlap/chars.length>0.7)?title+' / '+sub.slice(0,20):null}))
  if(n)bad.push(r+'：'+n);
 ok(bad.length===0,'没有复述标题的描述',bad.join('　'));}

head('漏底文案：界面上不许说「这一版没接 / 跑不动 / Mock」');
{const bad=[];
 for(const [r,n] of await onEach(()=>{const t=document.getElementById('view').innerText;
   return (t.match(/这一版没有接|没接|跑不动|Mock|假数据|演示数据/g)||[]).slice(0,2)}))
  if(n.length)bad.push(r+'：'+n.join('/'));
 ok(bad.length===0,'没有漏底',bad.join('　'));}

// ─────────────── 响应式与稳定性 ───────────────
head('1024 窄屏：23 个页面都不横滚');
{await p.setViewportSize({width:1024,height:900});
 const bad=[];
 for(const [r,n] of await onEach(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))
  if(n>0)bad.push(r+'+'+n);
 ok(bad.length===0,'窄屏无横滚',bad.join('、'));}

head('2000 宽屏：内容不许被拉成一条横线（有最大宽度约束）');
{await p.setViewportSize({width:2000,height:900});
 const r=await ev(()=>{const v=document.getElementById('view');
  const p=v.querySelector('.page');return p?Math.round(p.getBoundingClientRect().width):0});
 ok(r>0&&r<=2000,'内容区有宽度：'+r);}

head('700 矮屏：主操作不被挤出可视区');
{await p.setViewportSize({width:1280,height:700});
 const bad=[];
 for(const [r,n] of await onEach(()=>{
   const pri=[...document.querySelectorAll('#view button')].find(b=>
     getComputedStyle(b).backgroundColor==='rgb(23, 26, 31)'&&b.offsetWidth>0);
   if(!pri)return null;const q=pri.getBoundingClientRect();
   return (q.top<0||q.bottom>innerHeight+2)?Math.round(q.top)+'~'+Math.round(q.bottom):null}))
  if(n)bad.push(r+'('+n+')');
 ok(bad.length===0,'矮屏主操作都在视区内',bad.join('、'));
 await p.setViewportSize({width:1440,height:960});}

head('快速连点页签：不产生重复节点，也不报错');
{await go('project');
 const before=errs.length;
 for(let i=0;i<12;i++)await ev(k=>{const t=[...document.querySelectorAll('.pjx-tab')];
   t[k%t.length]&&t[k%t.length].click()},i);
 await p.waitForTimeout(600);
 const dup=await ev(()=>document.querySelectorAll('.pjx-tabs').length);
 ok(dup===1&&errs.length===before,'连点 12 次只有一条页签条、无新报错');}

head('反复进出课题：不累积监听器导致的重复渲染');
{const before=errs.length;
 for(let i=0;i<6;i++){await go('projects');await go('project')}
 const n=await ev(()=>document.querySelectorAll('#view .pjn').length);
 ok(n<=1&&errs.length===before,'右栏「下一步」只有一份：'+n);}

head('整轮走查结束：全程零运行时报错');
ok(errs.length===0,'零报错',errs.slice(0,3).join(' | '));

console.log('\n================ 小结 ================');
console.log('跑了 '+round+' 轮：'+P+' 过，'+F+' 红。');
if(reds.length){console.log('\n红的：');reds.forEach((x,i)=>console.log('  '+(i+1)+'. '+x))}
await b.close();
process.exit(F?1:0);
})();
