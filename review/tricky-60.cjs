/* 六十轮 tricky review
   A 可用性 ①–⑳ · B 视觉 ㉑–㊵ · C 研究流程 ㊶–㉚（能自动查的那部分）
   页面 + 五条板块对话都过一遍。只报「能指出具体元素」的问题。 */
const {chromium}=require('playwright');const path=require('path');
const file=path.resolve(process.argv[2]||'mvp.html');

const ROUTES=[['首页','chat'],['批量任务','tasklist'],['工具','shelf'],
  ['数据库·我的文件','data'],['设置','set'],['API Key','apikey'],['通知','runnotices']];
const TALKS=['vOTU','PSG','幼鱼','No-hit','qPCR','设计钙'];

(async()=>{
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:900}});
const jsErr=[];p.on('pageerror',e=>jsErr.push(e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+file);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof render==='function');
await p.waitForTimeout(800);

const found=[];
const note=(r,pg,m)=>found.push([r,pg,m]);

const audit=async name=>await p.evaluate(()=>{
  const out=[];const say=(r,m)=>out.push([r,m]);
  const V=document.getElementById('view');if(!V)return [['①','没有 #view']];
  const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'};
  const txt=e=>e?((e.textContent||'').replace(/\s+/g,' ').trim()):'';
  const L=c=>{const m=String(c).match(/\d+(\.\d+)?/g);if(!m||m.length<3)return null;
    const[r,g,bl]=m.slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
    return .2126*r+.7152*g+.0722*bl};
  const CR=(a,b)=>{const l1=L(a),l2=L(b);if(l1==null||l2==null)return 21;
    return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)};
  const bg=e=>{let x=e;while(x&&x!==document.documentElement){const c=getComputedStyle(x).backgroundColor;
    if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c))return c;x=x.parentElement}return 'rgb(255,255,255)'};

  /* ───── A 可用性 ───── */
  // ① 实质内容
  if(txt(V).length<40)say('①','页面几乎没有内容');
  // ② 可点元素有可访问名
  [...V.querySelectorAll('button,a[href],[role=button]')].filter(vis).forEach(e=>{
    const n=txt(e)||e.getAttribute('aria-label')||e.getAttribute('title');
    if(!n)say('②','有个可点元素没有名字：'+(e.className||e.tagName));});
  // ③ 点击目标 ≥28
  [...V.querySelectorAll('button,[role=button]')].filter(vis).forEach(e=>{
    const r=e.getBoundingClientRect();
    if((r.width<28||r.height<24)&&!e.closest('td,.favorite-actions,.rw-tool-foot,.cot-s'))
      say('③','点击目标偏小 '+Math.round(r.width)+'×'+Math.round(r.height)+'：'+txt(e).slice(0,12));});
  // ⑤ 禁用必须说明原因
  [...V.querySelectorAll('button[disabled],button[aria-disabled=true]')].filter(vis).forEach(e=>{
    if(!e.title&&!e.getAttribute('aria-describedby')&&!e.closest('.rw-bulk'))
      say('⑤','禁用但没说原因：'+txt(e).slice(0,14));});
  // ⑦ placeholder 是例子不是指令
  [...V.querySelectorAll('input[placeholder]')].filter(vis).forEach(e=>{
    if(/^请输入|^请填写/.test(e.placeholder))say('⑦','placeholder 是指令：'+e.placeholder);});
  // ⑫ 指路词
  /* 只查界面自己的文案：AI 正文里说「下方的序列特征图」是论文式的图注引用，
     不是叫用户去哪儿点，不算指路词。 */
  [...V.querySelectorAll('button,label,.hint,.t-xs,.kard-h,th,legend,[placeholder]')].filter(vis).forEach(e=>{
    const t=txt(e)+' '+(e.placeholder||'');
    const g=t.match(/点击这里|点这里|此处|下方的按钮|右侧的按钮|左侧的按钮/g);
    if(g)say('⑫','界面文案里有指路词：'+g.join('、'));});
  // ⑬ 实现术语泄漏
  const leak=txt(V).match(/undefined|NaN|\[object Object\]|TODO|FIXME|mock数据|后端还没/gi);
  if(leak)say('⑬','漏了实现痕迹：'+[...new Set(leak)].join('、'));
  // ⑮ 截断必须带 title
  [...V.querySelectorAll('td,.gs-label,.history-title,.ds-1l')].filter(vis).forEach(e=>{
    if(e.scrollWidth>e.clientWidth+2&&!e.title&&!e.querySelector('[title]'))
      say('⑮','截断了但没有 title：'+txt(e).slice(0,16));});
  // ⑱ 同一数值列对齐方式一致
  V.querySelectorAll('table').forEach(t=>{
    const rows=[...t.querySelectorAll('tbody tr')];if(rows.length<2)return;
    const n=rows[0].children.length;
    for(let i=0;i<n;i++){
      const cells=rows.map(r=>r.children[i]).filter(Boolean);
      const nums=cells.filter(c=>/^[\d,.\s%+-]+$/.test(txt(c))&&txt(c));
      if(nums.length>=2&&nums.length===cells.filter(c=>txt(c)).length){
        const al=new Set(nums.map(c=>getComputedStyle(c).textAlign));
        if(al.size>1)say('⑱','数值列对齐不一致（第'+(i+1)+'列）');
      }}});

  /* ───── B 视觉 ───── */
  // ㉒ 正文对比度
  [...V.querySelectorAll('p,td,li,span,h1,h2,h3')].filter(vis).forEach(e=>{
    const t=txt(e);if(!t||t.length<4||e.children.length)return;
    const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize);
    const need=fs>=18.66||(fs>=14&&cs.fontWeight>=700)?3:4.5;
    const cr=CR(cs.color,bg(e));
    if(cr<need)say('㉒','对比度 '+cr.toFixed(2)+'（需 '+need+'）：'+t.slice(0,16));});
  // ㉓ 字号档数
  const sizes=new Set([...V.querySelectorAll('*')].filter(vis).filter(e=>txt(e)&&!e.children.length)
    .map(e=>getComputedStyle(e).fontSize));
  if(sizes.size>8)say('㉓','一页出现 '+sizes.size+' 种字号：'+[...sizes].sort().join(' '));
  // ㉔ 同类卡片等高
  V.querySelectorAll('.rw-tool-grid,.cc-grid,.rw-cards').forEach(g=>{
    const cards=[...g.children].filter(vis);if(cards.length<2)return;
    const hs=cards.map(c=>Math.round(c.getBoundingClientRect().height));
    if(Math.max(...hs)-Math.min(...hs)>2)say('㉔','同一行卡片不等高：'+hs.join('/'));});
  // ㉖ 圆角种类
  const radii=new Set([...V.querySelectorAll('button,.rw-panel,.kard,input,select,.ctl-dd')].filter(vis)
    .map(e=>getComputedStyle(e).borderRadius).filter(r=>r&&r!=='0px'&&!r.includes('999')));
  if(radii.size>4)say('㉖','圆角有 '+radii.size+' 种：'+[...radii].join(' '));
  // ㉘ 一屏一个主按钮
  const pri=[...V.querySelectorAll('.btn-pri,.rw-btn.primary,.btn.primary')].filter(vis);
  if(pri.length>1)say('㉘','同屏 '+pri.length+' 个主按钮：'+pri.map(e=>txt(e).slice(0,8)).join('、'));
  // ㉙ 图标尺寸统一
  const icons=[...V.querySelectorAll('svg')].filter(vis).filter(s=>!s.closest('.bv-sig,.bv-pose,.dv-tree,.dv-struct,.sb-track,.dv-plddt,.cc-chart'));
  const isz=new Set(icons.map(s=>{const r=s.getBoundingClientRect();return Math.round(r.width)+'×'+Math.round(r.height)}));
  if(isz.size>6)say('㉙','图标有 '+isz.size+' 种尺寸：'+[...isz].slice(0,8).join(' '));
  // ㉚ emoji 当图标
  if(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(txt(V)))say('㉚','文案里有 emoji');
  // ㉜ 眉题（全大写拉丁小标签）
  [...V.querySelectorAll('*')].filter(vis).filter(e=>!e.children.length).forEach(e=>{
    const t=txt(e);
    if(/^[A-Z][A-Z \-&]{4,}$/.test(t)&&parseFloat(getComputedStyle(e).fontSize)<14)
      say('㉜','疑似眉题：'+t);});
  // ㉝ 渐变字
  [...V.querySelectorAll('*')].filter(vis).forEach(e=>{
    const cs=getComputedStyle(e);
    if(cs.webkitBackgroundClip==='text'||cs.backgroundClip==='text')say('㉝','渐变字：'+txt(e).slice(0,12));});
  // ㉞ 读数用 tabular-nums
  [...V.querySelectorAll('.num,.dv-v,.bv-bar .v,.rw-stat-v')].filter(vis).forEach(e=>{
    const f=getComputedStyle(e).fontVariantNumeric;
    if(!/tabular/.test(f))say('㉞','读数没用等宽数字：'+txt(e).slice(0,10));});
  // ㉟ 列不要窄到竖排
  V.querySelectorAll('td,th').forEach(c=>{
    if(!vis(c))return;const t=txt(c);if(t.length<2)return;
    const r=c.getBoundingClientRect();
    if(r.height>r.width*1.8&&r.width<60)say('㉟','列窄到内容竖排：'+t.slice(0,8));});
  // ㊲ 分隔线种类
  /* 真正的分隔线：横向铺开（宽 > 高 8 倍）、颜色不透明、
     不是 CSS 三角（.car）也不是按钮自己的描边。 */
  const lines=new Set([...V.querySelectorAll('*')].filter(vis).filter(e=>{
    const cs=getComputedStyle(e),r=e.getBoundingClientRect();
    if(cs.borderBottomWidth==='0px')return false;
    if(/rgba\(.*0\)$/.test(cs.borderBottomColor))return false;
    if(e.matches('button,.car,input,select,.ctl-dd,.ctl'))return false;
    return r.width>r.height*8&&r.width>120;
  }).map(e=>{const cs=getComputedStyle(e);return cs.borderBottomWidth+' '+cs.borderBottomColor}));
  if(lines.size>3)say('㊲','分隔线有 '+lines.size+' 种：'+[...lines].join(' | '));

  /* ───── C 研究流程（能自动查的）───── */
  // ㊶ 工具卡说清输入输出
  V.querySelectorAll('.rw-tool-card p').forEach(e=>{
    const t=txt(e);if(t&&t.length<12)say('㊶','工具说明太短，说不清它做什么：'+t);});
  // ㊸ CoT 每步有耗时
  V.querySelectorAll('.cot-s').forEach(e=>{
    if(!/\d+\s*ms|\d+\.\d+\s*s/.test(txt(e)))say('㊸','执行步骤没有耗时：'+txt(e).slice(0,18));});
  // ㊺ 演示数据要标明
  V.querySelectorAll('.kard').forEach(k=>{
    const head=k.querySelector('.kard-h');if(!head)return;
    const body=txt(k.querySelector('.kard-b')||k);
    if(!/[\d.]+%|[\d,]{3,}/.test(body))return;
    const note=txt(head.querySelector('.mut2,.t-xs'));
    if(/结论|局限|说明/.test(txt(head)))return;   /* 结论卡的依据在正文里逐条给了 */
    if(!note&&!/演示|示例|来源|参照|对照|出处/.test(body))
      say('㊺','卡片有数字但没有出处注记：'+txt(head).slice(0,14));});
  /* ───── A 续 ───── */
  // ④ 行内常驻动作不超过 3 个
  /* 只数操作列里的动作：名称那一列的链接是「打开这一条」，不是第四个动作 */
  V.querySelectorAll('tbody tr').forEach(tr=>{
    const cell=tr.lastElementChild;if(!cell)return;
    const acts=[...cell.querySelectorAll('a,button')].filter(vis);
    if(acts.length>3)say('④','操作列里 '+acts.length+' 个常驻动作：'+acts.map(a=>txt(a)).join('/'));});
  // ⑥ 空态要给下一步
  V.querySelectorAll('.rw-empty,.mv-empty,.history-empty,.gs-empty').forEach(e=>{
    if(!vis(e))return;
    if(!e.querySelector('button,a')&&txt(e).length<12)say('⑥','空态只有一句话，没给下一步：'+txt(e));});
  // ⑭ 状态值合法
  const OKST=['草稿','排队中','运行中','已完成','部分成功','异常','已终止','待补充','进行中','失败'];
  V.querySelectorAll('.tag,.rw-status,[data-status]').forEach(e=>{
    if(!vis(e))return;const t=txt(e);
    if(t&&t.length<=5&&!OKST.includes(t)&&!/^\d/.test(t))say('⑭','状态值不在清单里：'+t);});
  // ⑯ 外链要标明
  V.querySelectorAll('a[target=_blank],a[href^=http]').forEach(a=>{
    if(!vis(a))return;
    if(!/↗|外部|官方/.test(txt(a))&&!a.getAttribute('aria-label'))say('⑯','外链没标明：'+txt(a).slice(0,14));});

  /* ───── B 续 ───── */
  // ㉑ 不出现裸色值（内联 style 里）
  V.querySelectorAll('[style]').forEach(e=>{
    const st=e.getAttribute('style')||'';
    if(/#[0-9a-f]{3,6}\b/i.test(st)&&!/--/.test(st))say('㉑','内联样式里有裸色值：'+st.slice(0,40));});
  // ㉕ 间距落在阶梯上
  const STEP=new Set([0,2,4,5,6,7,8,10,12,14,16,18,20,24,28,32,36,40,48,56,64]);
  const bad=new Set();
  [...V.querySelectorAll('section,article,.kard,.rw-panel,.ds-bar')].filter(vis).forEach(e=>{
    const cs=getComputedStyle(e);
    ['marginTop','marginBottom','paddingTop','paddingBottom'].forEach(k=>{
      const v=Math.round(parseFloat(cs[k])||0);if(v&&!STEP.has(v))bad.add(k+':'+v);});});
  if(bad.size>3)say('㉕','间距不在阶梯上：'+[...bad].slice(0,6).join(' '));
  // ㉗ 阴影档数
  /* inset 的 1px 是拿阴影当描边用（条形槽、卡片高光），不是层级阴影 */
  const sh=new Set([...V.querySelectorAll('*')].filter(vis).map(e=>getComputedStyle(e).boxShadow)
    .filter(v=>v&&v!=='none').map(v=>v.split(/,(?![^(]*\))/).filter(x=>!/inset/.test(x)).join(','))
    .filter(v=>v.trim()));
  if(sh.size>3)say('㊗','浮层阴影有 '+sh.size+' 档：'+[...sh].map(x=>x.slice(0,34)).join(' | '));
  // ㉛ 单侧色条
  [...V.querySelectorAll('*')].filter(vis).forEach(e=>{
    const cs=getComputedStyle(e);
    const l=parseFloat(cs.borderLeftWidth)||0,t=parseFloat(cs.borderTopWidth)||0,
          r2=parseFloat(cs.borderRightWidth)||0,bt=parseFloat(cs.borderBottomWidth)||0;
    if(l>=3&&t===0&&r2===0&&bt===0&&!/rgba\(.*0\)$/.test(cs.borderLeftColor))
      say('㉛','单侧色条：'+(e.className||e.tagName));});
  // ㊳ 悬停不改尺寸（只能查有 transition 的属性里带不带 width/height/transform）
  [...V.querySelectorAll('button,.kard,.rw-panel')].filter(vis).forEach(e=>{
    const tp=getComputedStyle(e).transitionProperty;
    if(/\bwidth\b|\bheight\b|\bpadding\b|\bfont-size\b/.test(tp))
      say('㊳','悬停会改尺寸：'+(e.className||e.tagName)+' → '+tp);});
  // ㊴ 焦点环统一
  const rings=new Set();
  [...V.querySelectorAll('button,a,input,select')].filter(vis).slice(0,40).forEach(e=>{
    const cs=getComputedStyle(e);
    if(cs.outlineStyle!=='none'&&cs.outlineWidth!=='0px')rings.add(cs.outlineWidth+' '+cs.outlineColor);});
  if(rings.size>2)say('㊴','焦点环有 '+rings.size+' 种：'+[...rings].join(' | '));

  /* ───── C 续 ───── */
  // ㊷ 步骤名是动词＋对象，不是名词堆
  /* 只量步骤名本身，不把前面那个「工具 / 判断 / 计算」的小标签算进字数 */
  V.querySelectorAll('.cot-n').forEach(e=>{
    const k=txt(e.querySelector('.cot-k'));
    const t=txt(e).replace(k,'').trim();if(!t)return;
    if(t.length>24)say('㊷','执行步骤名太长，不像一个动作：'+t);});
  // ㊼ 阈值要写来源
  const thr=txt(V).match(/(?:阈值|截断|cutoff|threshold)[^。；]{0,60}/g);
  /* 写了具体数值的定义（<50%、±15°）或者明说「本次设定」，都算交代清楚了 */
  if(thr)thr.forEach(t=>{
    if(/来源|依据|参照|ICTV|AASM|标准|本次设定|[<>≥≤±][\d.]/.test(t))return;
    say('㊼','阈值没写依据：'+t.slice(0,26));});
  return out;
});

const run=async name=>{(await audit(name)).forEach(([r,m])=>note(r,name,m))};

for(const [name,route] of ROUTES){
  await p.evaluate(r=>go(r),route);
  await p.waitForTimeout(450);
  await run(name);
}
/* 五条板块对话 */
for(const key of TALKS){
  const ok=await p.evaluate(k=>{
    const b=[...document.querySelectorAll('#mvSidebarHistory [data-history-open]')]
      .find(x=>x.textContent.includes(k));
    if(!b)return false;b.click();return true;},key);
  if(!ok){note('—','对话 '+key,'侧栏里找不到这条对话');continue}
  await p.waitForTimeout(700);
  await run('对话·'+key);
}

const ROUND=['①','②','③','④','⑤','⑥','⑦','⑫','⑬','⑭','⑮','⑯','⑱',
 '㉑','㉒','㉓','㉔','㉕','㉖','㊗','㉘','㉙','㉚','㉛','㉜','㉝','㉞','㉟','㊲','㊳','㊴',
 '㊶','㊷','㊸','㊼','㊺'];
const NAME={'①':'实质内容','②':'可访问名','③':'点击目标','⑤':'禁用原因','⑦':'placeholder',
 '⑫':'指路词','⑬':'实现痕迹','⑮':'截断 title','⑱':'数值对齐','㉒':'对比度','㉓':'字号档数',
 '㉔':'卡片等高','㉖':'圆角种类','㉘':'主按钮','㉙':'图标尺寸','㉚':'emoji','㉜':'眉题',
 '㉝':'渐变字','㉞':'等宽数字','㉟':'窄列竖排','㊲':'分隔线','㊶':'工具说明','㊸':'步骤耗时','㊺':'数据标注',
 '④':'行内动作数','⑥':'空态出路','⑭':'状态值','⑯':'外链标明','㉑':'裸色值','㉕':'间距阶梯',
 '㊗':'阴影档数','㉛':'单侧色条','㊳':'悬停改尺寸','㊴':'焦点环','㊷':'步骤名','㊼':'阈值依据'};
console.log('════ 六十轮 tricky review · 自动部分 ════');
for(const r of ROUND){
  const hits=found.filter(f=>f[0]===r);
  if(!hits.length){console.log('  ✅ '+r+' '+NAME[r]);continue}
  console.log('  ❌ '+r+' '+NAME[r]+'（'+hits.length+'）');
  const seen=new Set();
  for(const [,pg,m] of hits){const k=pg+m.slice(0,40);if(seen.has(k))continue;seen.add(k);
    if(seen.size<=6)console.log('       · '+pg+'：'+m);}
  if(hits.length>6)console.log('       … 还有 '+(hits.length-6)+' 条');
}
console.log('\nJS 错误：'+(jsErr.length?jsErr.join(' / '):'无'));
await b.close();
})();
