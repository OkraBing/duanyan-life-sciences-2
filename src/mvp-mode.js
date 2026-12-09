/* 端砚 MVP 模式（2026-12-03）

   MVP 和完整版是同一份代码、同一个外壳、同一个 logo、同一个科研对话页。
   它是个演示用的版本，不重做前端：能沿用完整版的都沿用，
   由 build.mjs 注入的 window.DY_MVP 打开，完整版里这一段一行都不生效。

   改的是这几处：
     1 导航只留：工作台 / 新建对话 / 定时任务 / 批量任务 ‖ 数据库 / 工具 ‖ API Key / 账户
     2 科研对话的输入框左下角多一个「专家」选择，可以不选
     3 输入框下面的卡片跟着专家换（卡片说的是工具的使用场景）
     4 历史对话可以按方向筛
     5 工作台改成看定时任务和批量任务的结论
     6 新增批量任务和 API Key 两页

   规矩和完整版一样：没有的能力照实说，没有的数不编。 */

const MVP=!!window.DY_MVP;

/* 导航按这一版的清单重排。路由本身一个都没删，老链接照样能打开。 */
const MV_IC={
  sched:'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5v5l3.3 1.9',
  batch:'M12 3.5 20.5 8 12 12.5 3.5 8zM3.5 12 12 16.5 20.5 12M3.5 16 12 20.5 20.5 16',
  key:'M15.4 4.9a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2M12.6 11.3 5 18.9M8.1 15.8l2 2M6.1 17.8l1.7 1.7',
  down:'M7 10l5 5 5-5'
};
/* 皮肤：石墨。只换 token，logo 和结构一个字都不动。 */
if(MVP)document.documentElement.setAttribute('data-mvp-skin','graphite');

if(MVP){
  const pick=(k,n)=>{
    for(const g of NAV){const r=g[2].find(x=>x[0]===k);if(r)return n?[r[0],n,r[2],r[3]]:r}
    return null;
  };
  const A=[pick('chat','新建对话'),['tasklist','批量任务',MV_IC.batch,'批量任务']].filter(Boolean);
  GS_FEATURES.splice(GS_FEATURES.findIndex(f=>f.id==='workbench'),1);
  Object.assign(GS_FEATURES.find(f=>f.id==='schedules'),{id:'tasklist',name:'任务',where:'研究',alias:['定时任务','批量任务','计划'],go:()=>go('tasklist')});
  NAVNAME.tasklist='任务';NAV_ROUTE.tasklist=1;
  const C=[pick('data'),pick('shelf','专家工具')].filter(Boolean);
  NAV.length=0;
  NAV.push(['A','研究',A],['B','',[]],['C','资源',C]);
  NAVNAME.schedules='定时任务';NAVNAME.batchjobs='批量任务';NAVNAME.apikey='API Key';
  NAVNAME.batchdetail='批量任务';NAVNAME.cxg='数据库';NAVNAME.scp='数据库';
  NAV_PARENT.cxg='data';NAV_PARENT.scp='data';NAV_PARENT.penew='chat';
  NAV_ROUTE.schedules=1;NAV_ROUTE.batchjobs=1;NAV_ROUTE.apikey=1;
  NAV_PARENT.batchdetail='batchjobs';
  /* 完整版里定时任务挂在工作台底下，所以侧栏会把工作台也标成当前页。
     MVP 里它是独立入口，解掉这个父子关系。 */
  delete NAV_PARENT.schedules;delete NAV_PARENT.schedulenew;
  NAV_PARENT.scheduledetail='tasklist';NAV_PARENT.batchdetail='tasklist';
  if(['workbench','projects','lab','labdet','labnew'].includes(S.route))S.route='chat';
}

/* ── 2 专家 ──────────────────────────────────────────────
   完整版里这个位置放的是「研究方向 Agent」标签（只在从方向入口进来时出现）。
   MVP 换成一个常驻的下拉：五个方向各一个专家，也可以不选。
   不选就按关键词猜方向——界面上写明是猜的，因为这一版确实没有意图模型。 */
let MV_EXPERT=null;

/* 每个专家一个图标。造型语言跟 logo 走：由圆和圆头笔画构成，
   并且各留一颗「脱出的点」——logo 那颗跑出环外的小圆就是这个意思。 */
function mvSvg(d,n){
 return '<svg width="'+(n||16)+'" height="'+(n||16)+'" viewBox="0 0 24 24" fill="none"'
  +' aria-hidden="true" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"'
  +' stroke-linejoin="round"><path d="'+d+'"/></svg>';
}
const MV_EIC={
 protein:['M6.5 16.8c1.6-3.4 3.4-5.2 5.5-5.2s3.9-1.8 5.5-5.2','M7.5 9.2h9M7.5 14.8h9','M19.6 18.4h.01'],
 darkvirome:['M12 5.2 17.4 8.3v6.2L12 17.8 6.6 14.5V8.3z','M12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8','M19.8 5.6h.01'],
 vcell:['M12 4.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8','M12 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2','M19.9 18.6h.01'],
 resist:['M5 12h4.2M14.8 12H19','M9.2 8.4h5.6v7.2H9.2z','M11 10.4h2M11 13.6h2','M20 6.2h.01'],
 sleep:['M4.6 13.6c1.8-3.6 3.1-3.6 4.9 0s3.1 3.6 4.9 0 3.1-3.6 4.9 0','M19.8 7.2h.01']
};
function mvEIcon(k,n){
 const ps=MV_EIC[k];
 const d=ps?ps.map(x=>'<path d="'+x+'"/>').join(''):'<circle cx="12" cy="12" r="6.6"/>';
 return '<svg width="'+(n||16)+'" height="'+(n||16)+'" viewBox="0 0 24 24" fill="none"'
  +' aria-hidden="true" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"'
  +' stroke-linejoin="round">'+d+'</svg>';
}
/* 名字上屏时带「专家」：选的是人，不是一个方向标签 */
function expertLabel(k){const e=expertBy(k);return e?e.n+'专家':'通用'}

function mvExpertSel(){
 const e=expertBy(MV_EXPERT);
 return '<button class="ctl mv-expb'+(e?' is-set':'')+'" type="button" data-mvexpb'
  +' aria-haspopup="menu" aria-expanded="false">'
  +(e?mvEIcon(e.k):mvSvg('M12 5.4a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2M18.9 6.1h.01'))
  +'<span class="mv-expb-t">'+esc(expertLabel(MV_EXPERT))+'</span>'
  +mvSvg(MV_IC.down,12)+'</button>';
}
function mvExpertMenu(btn){
 const row=(k,n,sub)=>'<button class="menu-i" type="button" data-pick="'+esc(k)+'">'
   +'<span class="mv-emi">'+(k?mvEIcon(k,18):mvSvg('M12 5.4a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2M18.9 6.1h.01',18))+'</span>'
   +'<span><span class="nm">'+esc(n)+'</span><span class="sb">'+esc(sub)+'</span></span></button>';
 const html=row('','通用','不指定方向，按内容判断')
   +'<div class="menu-sep"></div>'
   +EXPERTS.map(e=>row(e.k,e.n+'专家',e.who)).join('');
 menu(btn,html,v=>{MV_EXPERT=v||null;S.useTools=[];render()});
}

/* 这一句会叫起哪些工具。只按词命中，不假装有意图模型。 */
function mvHit(text){
  const t=String(text||'');
  const g=MV_EXPERT?null:guessExpert(t);
  const k=MV_EXPERT||(g&&g.k)||null;
  return {guess:g, tools:mvAgentsFor(k).filter(a=>(a.auto||[]).some(w=>t.indexOf(w)>=0))};
}

/* 输入框下面那一行：猜到了哪个方向、会叫起谁。没东西说就不出字。 */
function mvHintHtml(){
  const t=(S.ask||'').trim();
  if(!MVP||!t)return '';
  const h=mvHit(t);
  const a=h.tools.length?'将调用 '+h.tools.map(x=>esc(x.n)).join('、'):'';
  const b=h.guess?'方向 '+esc(h.guess.n)+'（按关键词判断）':'';
  return [b,a].filter(Boolean).join('，');
}

/* 把完整版的「研究方向 Agent」标签换成专家下拉 */
const mvOriginalAgentTag=researchAgentTag;
researchAgentTag=function(){return MVP?mvExpertSel():mvOriginalAgentTag()};

/* MVP 没有课题项目，所以输入框上的「关联课题」也不出现 */
const mvOriginalProjBtn=projBtn;
projBtn=function(explicit){return MVP?'':mvOriginalProjBtn(explicit)};

/* ── 3 历史对话按方向筛 ──────────────────────────────────
   方向就用完整版课题上的那个（MODES 的 k 和这里的专家一一对应），
   没关联课题的按标题猜。筛选放在「科研对话」这一行的右边。 */
let MV_FILT='all';
function mvSessMode(x){
  if(!x)return null;
  if(MV_DIR[x.id])return MV_DIR[x.id];
  const p=DB.projects.find(p=>p.id===x.pid);
  if(p){const m=modeOf(p);if(m)return m.k}
  const g=guessExpert(x.title||'');
  return g?g.k:null;
}
function mvModeName(k){const m=MODES.find(x=>x.k===k);return m?m.n:'未分方向'}

function mvHistFilterUI(){
  const head=document.querySelector('.chat-history-head');
  if(!head||head.querySelector('#mvhistfilt'))return;
  const w=document.createElement('span');
  w.className='mv-histfilt';
  w.innerHTML='<select id="mvhistfilt" aria-label="按方向筛选对话">'
   +'<option value="all">全部</option>'
   +MODES.map(m=>'<option value="'+esc(m.k)+'">'+esc(m.n)+'</option>').join('')
   +'</select>';
  head.appendChild(w);
  const sel=w.querySelector('select');
  sel.value=MV_FILT;
  sel.onchange=()=>{MV_FILT=sel.value;researchHistoryList()};
}
function mvHistApply(){
  const host=document.querySelector('.history-list');if(!host)return;
  host.querySelectorAll('.history-item').forEach(it=>{
    const b=it.querySelector('[data-history-open]');
    const x=b&&SESSIONS.find(s=>s.id===b.dataset.historyOpen);
    const k=mvSessMode(x);
    it.style.display=(MV_FILT==='all'||k===MV_FILT)?'':'none';
  });
  /* 整组都筛掉了就不留那个标题 */
  let any=false;
  [...host.children].reverse().forEach(el=>{
    if(el.classList.contains('history-group')){el.style.display=any?'':'none';any=false}
    else if(el.style.display!=='none')any=true;
  });
}
const mvOriginalHist=researchHistoryList;
researchHistoryList=function(){
  mvOriginalHist();
  if(!MVP)return;
  try{mvHistApply()}catch(e){}
  paintChatGroups();
};

/* ── 绑定 ── */
const mvOriginalBind=wbBind;
wbBind=function(root){
  mvOriginalBind(root);
  if(!MVP)return;
  try{mvBind(root)}catch(e){}
};
function mvBind(root){
  const q=(s,f)=>root.querySelectorAll(s).forEach(f);
  mvSeedDemo();
  bindTaskList(root);
  q('[data-schedule-detail]',b=>b.onclick=()=>{SC.pick=b.dataset.scheduleDetail;go('scheduledetail')});
  mvHintLine();
  try{mvPaintCalls()}catch(e){}
  try{cxgBind(root)}catch(e){}
  try{scpBind(root)}catch(e){}
  try{mvtBind(root)}catch(e){}
  try{scBind(root)}catch(e){}
  q('[data-mvgo]',b=>b.onclick=()=>go(b.dataset.mvgo));
  q('[data-mvbatch]',b=>b.onclick=()=>{MV_PICK=b.dataset.mvbatch;MV_RFILT='all';go('batchdetail')});
  q('[data-mvopen]',b=>b.onclick=()=>{const [k,v]=b.dataset.mvopen.split(':');
    if(k==='batch'){MV_PICK=v;MV_RFILT='all';go('batchdetail')}});
  q('[data-mvrfilt]',b=>b.onclick=()=>{MV_RFILT=b.dataset.mvrfilt;render()});
  q('[data-mvstop]',b=>b.onclick=()=>mvBatchAct(b.dataset.mvstop,'stop'));
  q('[data-mvretry]',b=>b.onclick=()=>mvBatchAct(b.dataset.mvretry,'retry'));
  q('[data-mvdelb]',b=>b.onclick=()=>mvBatchAct(b.dataset.mvdelb,'del'));
  q('[data-mvnewbatch]',b=>b.onclick=()=>nbOpen());
  q('[data-mvtobatch]',b=>b.onclick=()=>{
    const txt=b.dataset.mvtxt||'';
    nbOpen({tool:b.dataset.mvtobatch,
      name:txt.length>16?txt.slice(0,16)+'…':txt,
      from:txt});
  });
  q('[data-mvtosched]',b=>b.onclick=()=>{
    scOpen('',{content:b.dataset.mvtxt||'',expert:MV_EXPERT||'protein',
      tool:b.dataset.mvtosched});
  });
  q('[data-mvact]',b=>b.onclick=()=>{
    const k=b.dataset.mvact;
    if(k==='__batch'){nbOpen();return}
    go(k);
  });
  q('[data-mvsched]',b=>b.onclick=()=>{ST.pick=b.dataset.mvsched;go('scheduledetail')});
  q('[data-mvnewkey]',b=>b.onclick=mvNewKey);
  q('[data-mvkrename]',b=>b.onclick=()=>mvKeyAct(b.dataset.mvkrename,'rename'));
  q('[data-mvktoggle]',b=>b.onclick=()=>mvKeyAct(b.dataset.mvktoggle,'toggle'));
  q('[data-mvkdel]',b=>b.onclick=()=>mvKeyAct(b.dataset.mvkdel,'del'));
  q('[data-mvdel]',b=>b.onclick=()=>{
    if(typeof ST==='undefined'||!ST.items)return;
    const left=ST.items.filter(t=>t.id!==b.dataset.mvdel);
    if(typeof stPersist==='function'&&stPersist(left))render();
  });
  q('[data-mvexpb]',b=>b.onclick=ev=>{ev.stopPropagation();mvExpertMenu(b)});
  q('[data-mvfilt]',el=>el.onclick=()=>{MV_FILT=el.dataset.mvfilt;render()});
  /* 打字时只换提示那一行，不重画页面——重画会把输入法正在拼的字吞掉 */
  const t=root.querySelector('#ask');
  if(t&&!t._mvWired){
    t._mvWired=1;
    t.addEventListener('input',()=>{
      const h=document.getElementById('mvhint');
      if(h){S.ask=t.value;h.innerHTML=mvHintHtml().replace(/^<p[^>]*>|<\/p>$/g,'')}
    });
  }
}

/* ── 输入框下面的卡片：跟着专家换 ──────────────────────────
   卡片说的是「这个工具什么时候用得上」，不是工具清单本身——
   工具清单在工具页。没选专家时沿用完整版那几张。 */
/* 案例卡的缩略图：画的是这件事会处理的「数据形状」——
   表、曲线、矩阵、序列、树、清单、结构、位点。
   不放照片也不放 emoji：这里没有真实截图，画一张假的就是编。
   数据形状是真的，它由这条案例自己决定。 */
/* 案例卡的缩略图。
   画的是这件事处理的数据形状，而且分两层：
   浅色是这一批数据本身，深色是这一问要找的那部分——
   所以图是有重点的，不是一个装饰图标。
   不放照片也不放 emoji：这里没有真实截图，画一张假的就是编。 */
const MV_SHAPE={
 /* 组合突变：一张位点 × 位点的矩阵，深色是一起出现才变好的那几格 */
 grid:[
  '<g opacity=".28">'+[0,1,2,3,4].map(function(c){return [0,1,2,3].map(function(r){
    return '<rect x="'+(3+c*8.4)+'" y="'+(4+r*6.6)+'" width="6.4" height="4.8" rx="1"/>'}).join('')}).join('')+'</g>',
  '<rect x="11.4" y="10.6" width="6.4" height="4.8" rx="1"/>',
  '<rect x="28.2" y="4" width="6.4" height="4.8" rx="1"/>',
  '<rect x="19.8" y="23.8" width="6.4" height="4.8" rx="1"/>'
 ].join(''),
 /* 并入重排：几行里有一行被挪了位置 */
 table:[
  '<g opacity=".28"><rect x="3" y="4" width="42" height="4.4" rx="1.2"/>'
  +'<rect x="3" y="11.6" width="42" height="4.4" rx="1.2"/>'
  +'<rect x="3" y="26.8" width="30" height="4.4" rx="1.2"/></g>',
  '<rect x="3" y="19.2" width="42" height="4.4" rx="1.2"/>',
  '<path d="M38.4 14.4v4.2M36.6 16.9l1.8 1.9 1.8-1.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
 ].join(''),
 /* 两轮分布：浅的是上一轮，深的是这一轮，竖线是中位数 */
 curve:[
  '<path d="M3 29c6 0 7-16 12-16s7 11 12 11 6-9 12-9v14z" opacity=".22"/>',
  '<path d="M3 29c7 0 8-12 14-12s7 9 13 9 7-7 15-7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  '<path d="M25 6v23" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2.4 2.4" opacity=".6"/>'
 ].join(''),
 /* 序列保守度：一排高低不等的条，深的是最保守那几个位点 */
 seq:(function(){
   var h=[5,9,6,14,7,5,17,8,6,12,20,7,5,10,6,8];
   var out='',i;
   for(i=0;i<h.length;i++){
     var tall=h[i]>=14;
     out+='<rect x="'+(3+i*2.7)+'" y="'+(29-h[i])+'" width="1.9" height="'+h[i]+'" rx=".9"'
       +(tall?'':' opacity=".26"')+'/>';
   }
   return out;
 })(),
 /* 分类归属：一棵小树，深色那一支是新的 */
 tree:[
  '<g opacity=".3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'
  +'<path d="M6 27V9h14M20 9h10v7M20 9V5"/></g>',
  '<path d="M20 9h10v7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  '<g opacity=".3"><circle cx="6" cy="28.4" r="2.1"/><circle cx="20" cy="3.6" r="2.1"/></g>',
  '<circle cx="31" cy="16.6" r="2.8"/>'
 ].join(''),
 /* 送检清单：前几条深，后面浅 */
 list:[
  '<circle cx="6" cy="7" r="2.4"/><rect x="12" y="4.8" width="32" height="4.4" rx="1.2"/>',
  '<circle cx="6" cy="16" r="2.4"/><rect x="12" y="13.8" width="26" height="4.4" rx="1.2"/>',
  '<g opacity=".26"><circle cx="6" cy="25" r="2.4"/>'
  +'<rect x="12" y="22.8" width="30" height="4.4" rx="1.2"/></g>'
 ].join(''),
 /* 结构比对：两条带子叠在一起，深的是比对上的那条 */
 struct:[
  '<path d="M5 26c4-10 9-14 15-14s11-4 15-12" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" opacity=".22"/>',
  '<path d="M9 28c4-9 9-13 15-13s11-5 15-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  '<circle cx="39" cy="4" r="2.6"/>'
 ].join(''),
 /* 位点替换：一条轴上已试过的是实心，没试过的是空心 */
 site:[
  '<path d="M3 16.5h42" stroke="currentColor" stroke-width="1.5" opacity=".35"/>',
  '<circle cx="9" cy="16.5" r="2.6"/><circle cx="19" cy="16.5" r="2.6"/>',
  '<circle cx="29" cy="16.5" r="4.4"/>',
  '<g opacity=".3"><circle cx="39" cy="16.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></g>',
  '<path d="M29 7.4v3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
 ].join('')
};
/* 能用真数据画就用真的；画不出来才退回示意图，并且在卡片上标明。 */
function mvShape(k,expertK){
 const real=(typeof mvsReal==='function')?mvsReal(expertK,k):'';
 return '<svg class="mv-cc-ic'+(real?' is-real':'')+'" viewBox="0 0 48 32"'
  +' fill="currentColor" aria-hidden="true">'
  +(real||MV_SHAPE[k]||MV_SHAPE.table)+'</svg>'
  +(real?'':'<span class="mv-cc-tag">示意</span>');
}
/* 案例卡上的照片。
   真实照片，全部取自 Wikimedia Commons，可商用许可，
   作者和许可逐张记在 assets/cases/CREDITS.md。

   说清楚一件事：这些是**说明这个方向在研究什么**的示例图片，
   不是任何一次真实分析的产出。所以卡片上不写图注，
   也不会出现「这是你的数据」这种暗示。 */
const MV_PHOTO={
 protein:['p1','p2','p3'],
 darkvirome:['d1','d3','d2'],
 vcell:['v2','v1','v3'],
 resist:['r3','r1'],
 sleep:['s3','s2']
};
function mvPhoto(k,i){
 const L=MV_PHOTO[k];
 if(!L||!L.length)return '';
 return 'assets/cases/'+L[i%L.length]+'.jpg';
}

const mvOriginalPrompts=researchPromptButtons;
researchPromptButtons=function(){
  const e=MVP&&expertBy(MV_EXPERT);
  if(!e)return mvOriginalPrompts();
  /* 案例从一行字换成卡片：缩略图说明它处理什么形状的数据，
     标题是真会打出来的那句话，描述说这一下会得到什么。 */
  let ci=0;
  const card=a=>{
    const q=a.q||a, d=a.d||'', sh=a.s||'table';
    const ph=mvPhoto(MV_EXPERT,ci++);
    return '<button class="mv-cc" type="button" data-research-prompt="'+esc(q)+'">'
     +'<span class="mv-cc-th">'
     +(ph?'<img class="mv-cc-img" src="'+esc(ph)+'" alt="" loading="lazy">'
         :mvShape(sh,MV_EXPERT))+'</span>'
     +'<span class="mv-cc-b"><span class="mv-cc-t">'+esc(q)+'</span>'
     +(d?'<span class="mv-cc-d">'+esc(d)+'</span>':'')+'</span></button>';
  };
  const n=e.pickAt||e.asks.length;
  const see=e.asks.slice(0,n), pick=e.asks.slice(n);
  const acts=[['penew','开一轮改造',MV_EXPERT==='protein'],
              ['__batch','建一个批量任务',true],
              ['data','挑一份数据',true]]
    .filter(x=>x[2])
    .map(([k,n2])=>'<button class="qk is-go" type="button" data-mvact="'+esc(k)+'">'
      +'<span class="qk-ic">'+researchIcon('des')+'</span>'+esc(n2)+'</button>').join('');
  const grp=(t,list)=>list.length
    ? '<div class="mv-qg"><p class="mv-qg-t">'+esc(t)+'</p>'
      +'<div class="mv-ccs">'+list.map(card).join('')+'</div></div>'
    : '';
  const credit=mvPhoto(MV_EXPERT,0)
   ? '<p class="mv-credit">卡片配图为示例，说明这个方向在研究什么，不是分析产出。'
     +'图片来自 Wikimedia Commons，署名与许可见 assets/cases/CREDITS.md。</p>'
   : '';
  return '<div class="mv-acts">'+acts+'</div>'
   +grp('看这批数据',see)+grp('挑下一批',pick)+credit;
};

/* 示例数据里的对话和定时任务原本都挂在蛋白质那一个课题下，
   五个方向的筛选就看不出效果。这里给另外四个方向各补几条示例——
   和完整版里那些一样是示例，界面上都带「示例」标。 */
const MV_DIR={};                       /* id → 方向，MVP 专用的覆盖 */
const MV_DEMO_CHATS=[
 ['darkvirome','这批 vOTU 里哪些是科级新','11-29 15:08'],
 ['darkvirome','召回率和最强基线差多少','11-26 10:22'],
 ['vcell','按扰动划留出集还是按细胞划','11-25 14:51'],
 ['resist','这个区间里有几个完整的 NB-LRR','11-24 09:33'],
 ['sleep','N1 的一致率为什么这么低','11-22 20:14']
];
/* 定时任务那几条模板写的是「课题」，MVP 里没有课题这个东西，改成方向。
   只换词，页面本身还是完整版那一页。 */
function mvFixScheduleCopy(){
 const sw=t=>String(t||'').replace(/课题进展/g,'研究进展').replace(/课题相关/g,'方向相关')
   .replace(/课题文献库/g,'方向文献库').replace(/课题/g,'方向');
 try{
  if(typeof ST_TEMPLATES!=='undefined')ST_TEMPLATES.forEach(t=>{t[1]=sw(t[1]);t[2]=sw(t[2])});
  (ST.items||[]).forEach(t=>{if(t.example){t.name=sw(t.name);t.content=sw(t.content);
    t.sources=sw(t.sources)}});
 }catch(e){}
}
function mvSeedDemo(){
 if(!MVP||mvSeedDemo.done)return;mvSeedDemo.done=1;
 try{
  if(typeof stLoad==='function')stLoad();
  /* 四条示例定时任务分到四个方向上，省得筛选看起来没反应 */
  const dirs=['protein','darkvirome','vcell','sleep'];
  (ST.items||[]).forEach((t,i)=>{if(t.example)MV_DIR[t.id]=dirs[i%dirs.length]});
  mvFixScheduleCopy();
 }catch(e){}
}

/* ── 批量任务 ───────────────────────────────────────────
   一个批量任务 = 一个工具 × 一批条目。它只有两件事值得看：
   现在是什么状态，以及这一批里有多少条已经出结果、多少条失败了。

   不画进度条：批次是提交出去的，中途拿不到「跑到百分之几」。
   进度条会让人以为这个数是实时的，而它做不到。用状态标签 + 计数，
   数是数出来的，状态是状态机里的，这两样都站得住。 */
const MV_BST={
 queued :{n:'排队中',tone:'c-mut'},
 running:{n:'进行中',tone:'c-dry'},
 done   :{n:'已完成',tone:'c-ok'},
 partial:{n:'部分失败',tone:'c-err'},
 failed :{n:'失败',tone:'c-err'},
 stopped:{n:'已停止',tone:'c-mut'},
 blocked:{n:'缺数据',tone:'c-mut'}
};
/* 状态决定能做什么，和完整版的任务状态机一个规矩：
   跑着的不能删，要先停；没跑完的没有结果可看。 */
const MV_BACT={
 queued :{stop:1,del:0,retry:0,open:1},
 running:{stop:1,del:0,retry:0,open:1},
 done   :{stop:0,del:1,retry:0,open:1},
 partial:{stop:0,del:1,retry:1,open:1},
 failed :{stop:0,del:1,retry:1,open:1},
 stopped:{stop:0,del:1,retry:1,open:1},
 blocked:{stop:0,del:1,retry:0,open:1}
};
let MV_BATCH=[
 {id:'b1',n:'R5 候选 ΔTm 打分',k:'protein',st:'running',tool:'ΔΔG 预测',
  all:240,done:184,fail:3,at:'今天 09:40',from:'用实测数据训一个 ΔTm 打分器',
  note:'对 R5 的候选逐条打分，结果写回候选库'},
 {id:'b2',n:'Barnase 界面残基扫描',k:'protein',st:'done',tool:'结构预测',
  all:96,done:96,fail:0,at:'昨天 14:05',from:'结合界面上哪几个残基最保守',
  note:'界面上每个位点各跑一次'},
 {id:'b3',n:'同源序列批量检索',k:'protein',st:'queued',tool:'同源检索',
  all:48,done:0,fail:0,at:'今天 11:20',from:'检索同源序列',
  note:'48 条序列各查一次同源'},
 {id:'b4',n:'vOTU 新颖度分层',k:'darkvirome',st:'blocked',tool:'病毒暗物质挖掘',
  all:1260,done:0,fail:0,at:'11-29 15:12',from:'这批 vOTU 里哪些是科级新',
  note:'vOTU 表未接入，该批次无法提交'},
 {id:'b5',n:'K562 扰动预测对基线',k:'vcell',st:'partial',tool:'虚拟细胞',
  all:320,done:296,fail:24,at:'11-25 10:31',from:'这个扰动的预测和 mean baseline 比怎么样',
  note:'24 条缺对照，未产出结果'}
];
function mvBatchBy(id){return MV_BATCH.find(b=>b.id===id)}
/* 状态用 6px 色点加文字，不用色块——无彩的底子上，色块会变成一片片灰疙瘩。 */
const MV_BDOT={queued:'is-mut',running:'is-run',done:'is-ok',partial:'is-err',
  failed:'is-err',stopped:'is-mut',blocked:'is-mut'};
function mvBTag(st){const x=MV_BST[st]||MV_BST.queued;
 return '<span class="mv-st2 '+(MV_BDOT[st]||'is-mut')+'">'+esc(x.n)+'</span>'}
/* 这一批的计数。只说数得出来的三个数。 */
function mvBCount(b){
 const left=b.all-b.done-b.fail;
 return [b.all+' 条',
   b.done?'已出 '+b.done:'',
   b.fail?'失败 '+b.fail:'',
   (b.st==='running'||b.st==='queued')&&left>0?'待跑 '+left:''
 ].filter(Boolean).join(' · ');
}
function mvBatchCard(b){
 const a=MV_BACT[b.st]||MV_BACT.queued;
 return '<article class="mv-bt" data-mvk="'+esc(b.k)+'">'
  +'<div class="row" style="gap:var(--s2);align-items:center">'
   +'<strong class="grow">'+esc(b.n)+'</strong>'
   +'<span class="rs-tag">示例</span>'+mvBTag(b.st)+'</div>'
  +'<p class="mv-bt-n">'+esc(mvModeName(b.k))+' · '+esc(b.tool)+'<br>'
   +'<span class="num">'+esc(mvBCount(b))+'</span></p>'
  +'<p class="mv-bt-n">'+esc(b.at)+' 提交 · 来自「'+esc(b.from)+'」</p>'
  +'<div class="row" style="gap:var(--s2);align-items:center;margin-top:auto">'
   +'<span class="grow"></span>'
   +(a.retry?'<button class="lnk" type="button" data-mvretry="'+esc(b.id)+'">重试失败的</button>':'')
   +(a.stop?'<button class="lnk" type="button" data-mvstop="'+esc(b.id)+'">停止</button>':'')
   +(a.del?'<button class="lnk" type="button" data-mvdelb="'+esc(b.id)+'">删除</button>':'')
   +'<button class="btn" type="button" data-mvbatch="'+esc(b.id)+'">打开</button></div>'
  +'</article>';
}

let mvTaskType='定时任务';
let mvTaskStatus='全部';
let mvTaskQuery='';
let mvManaging=false;
function selectTaskTab(tab){
  mvTaskType=tab;mvTaskStatus='全部';mvTaskQuery='';mvManaging=false;
}
function taskCardsData(){
  if(mvTaskType==='批量任务')return MV_BATCH.map(b=>({
    id:b.id,name:b.n,description:b.note||b.tool,status:MV_BST[b.st]?.n||b.st,
    left:b.tool,right:'已完成 '+b.done+' / '+b.all,attr:'data-mvbatch'
  }));
  return scItems().map(t=>({
    id:t.id,name:t.name,description:t.content,status:t.enabled?'进行中':'已暂停',
    left:scCadence(t),right:t.enabled?'下次 '+(scWhen(t)||'待定'):'已暂停',
    attr:'data-schedule-detail',enabled:t.enabled
  }));
}
function taskCard(t){
  const id=esc(t.id);
  const control=mvTaskType==='定时任务'
    ? '<button type="button" class="task-switch" data-sctoggle="'+id+'" role="switch" aria-checked="'+!!t.enabled+'" aria-label="'+esc(t.name)+'开关"></button>'
    : '<span class="task-status">'+esc(t.status)+'</span>';
  return '<article class="task-card" data-task-text="'+esc(t.name+' '+t.description)+'">'+
    '<div class="task-card-head">'+(mvManaging?'<input type="checkbox" aria-label="选择 '+esc(t.name)+'" data-task-select="'+id+'">':'')+
    '<button type="button" class="task-title" '+t.attr+'="'+id+'" title="'+esc(t.name)+'">'+esc(t.name)+'</button>'+control+'</div>'+
    '<p>'+esc(t.description)+'</p><footer><span>'+esc(t.left)+'</span><span>'+esc(t.right)+'</span></footer></article>';
}
V.tasklist=()=>{
  mvSeedDemo();
  const tabs=['定时任务','批量任务','运行记录'];
  const toolbar='<header class="task-toolbar"><div class="task-tabs">'+tabs.map(tab=>'<button aria-pressed="'+(tab===mvTaskType)+'" data-task-tab="'+tab+'">'+tab+'</button>').join('')+'</div>'+
    '<div class="task-actions"><input class="input" type="search" placeholder="搜索任务" aria-label="搜索任务" data-task-search value="'+esc(mvTaskQuery)+'">'+
    (mvTaskType==='定时任务'?'<button class="btn" data-task-manage>'+(mvManaging?'退出管理':'批量管理')+'</button>':'')+
    '<button class="btn btn-pri" data-task-new>新建 ▾</button></div></header>';
  let body;
  if(mvTaskType==='运行记录'){
    const records=scItems().flatMap(t=>scRuns(t).map(r=>({t,r}))).sort((a,b)=>b.r.at.localeCompare(a.r.at,undefined,{numeric:true}));
    body='<h2 class="task-record-label">定时任务运行记录 · 示例</h2>'+records.map(({t,r})=>'<div class="task-record" data-task-text="'+esc(t.name)+'"><button class="lnk" data-schedule-detail="'+esc(t.id)+'">'+esc(t.name)+'</button><span>'+esc(r.say)+'</span><time>'+esc(r.at)+'</time></div>').join('');
  }else{
    const items=taskCardsData();
    const statuses=mvTaskType==='定时任务'?['进行中','已暂停']:[...new Set(items.map(t=>t.status))];
    const visible=items.filter(t=>mvTaskStatus==='全部'||t.status===mvTaskStatus);
    body='<div class="task-status-tabs">'+['全部',...statuses].map(s=>'<button aria-pressed="'+(mvTaskStatus===s)+'" data-task-status="'+s+'">'+s+' ('+(s==='全部'?items.length:items.filter(t=>t.status===s).length)+')</button>').join('')+'</div>'+
      (mvManaging?'<div class="task-actions task-bulk"><button class="btn" data-task-enable="1">启用所选</button><button class="btn" data-task-enable="0">暂停所选</button></div>':'')+
      '<div class="task-grid">'+visible.map(taskCard).join('')+'</div>';
  }
  return '<div class="page task-page">'+toolbar+body+'<p class="mut" data-task-empty hidden>没有匹配的任务</p></div>';
};
function bindTaskList(root){
  const page=root.querySelector('.task-page');if(!page)return;
  const search=page.querySelector('[data-task-search]');
  function filter(){
    mvTaskQuery=search.value;
    let count=0;
    for(const row of page.querySelectorAll('[data-task-text]')){
      row.hidden=!row.dataset.taskText.toLowerCase().includes(mvTaskQuery.trim().toLowerCase());
      if(!row.hidden)count++;
      else{const check=row.querySelector('[data-task-select]');if(check)check.checked=false}
    }
    page.querySelector('[data-task-empty]').hidden=!!count;
  }
  search.oninput=filter;filter();
  page.querySelectorAll('[data-task-tab]').forEach(b=>b.onclick=()=>{selectTaskTab(b.dataset.taskTab);render()});
  page.querySelectorAll('[data-task-status]').forEach(b=>b.onclick=()=>{mvTaskStatus=b.dataset.taskStatus;render()});
  const add=page.querySelector('[data-task-new]');
  add.onclick=()=>menu(add,'<button class="menu-i" data-pick="schedule">新建定时任务</button><button class="menu-i" data-pick="batch">新建批量任务</button>',k=>k==='schedule'?scOpen(''):nbOpen());
  const manage=page.querySelector('[data-task-manage]');
  if(manage)manage.onclick=()=>{mvManaging=!mvManaging;render()};
  page.querySelectorAll('[data-task-enable]').forEach(b=>b.onclick=()=>{
    const ids=new Set([...page.querySelectorAll('[data-task-select]:checked')].map(c=>c.dataset.taskSelect));
    if(!ids.size){toast('请先选择任务');return}
    const items=scItems().map(t=>ids.has(t.id)?{...t,enabled:b.dataset.taskEnable==='1'}:t);
    if(stPersist(items)){mvManaging=false;render()}
  });
}
function mvBatchRow(b){
 const a=MV_BACT[b.st]||MV_BACT.queued;
 const left=Math.max(0,b.all-b.done-b.fail);
 return `<tr>
  <td><button class="lnk mvb-n" type="button" data-mvbatch="${esc(b.id)}">${esc(b.n)}</button>
    <span class="rs-tag">示例</span></td>
  <td>${mvBTag(b.st)}</td>
  <td class="t-sm">${esc(b.tool)}</td>
  <td class="num mvb-c">${b.all} · ${b.done} · ${b.fail}${
    (b.st==='running'||b.st==='queued')&&left?' <span class="mut2">待跑 '+left+'</span>':''}</td>
  <td class="num t-sm">${esc(b.at)}</td>
  <td class="t-sm mvb-src" title="${esc(b.from)}">「${esc(b.from)}」</td>
  <td class="mvb-a">
    ${a.retry?'<button class="lnk" type="button" data-mvretry="'+esc(b.id)+'">重试</button>':''}
    ${a.stop?'<button class="lnk" type="button" data-mvstop="'+esc(b.id)+'">停止</button>':''}
    ${a.del?'<button class="lnk" type="button" data-mvdelb="'+esc(b.id)+'">删除</button>':''}
    <button class="lnk" type="button" data-mvbatch="${esc(b.id)}">打开</button></td>
 </tr>`;
}
V.batchjobs=()=>`<div class="page">
  <div class="pg-hd"><div class="row wrap" style="align-items:flex-end;gap:var(--s4)">
    <h1 class="grow">批量任务</h1>
    <button class="btn btn-pri" type="button" data-mvnewbatch>＋ 新建批量任务</button></div></div>
  ${MV_BATCH.length?`<div class="tbl-wrap"><table class="mvb-t">
    <thead><tr><th>任务名称</th><th>状态</th><th>工具</th>
      <th class="num">条数 · 已出 · 失败</th><th class="num">提交</th><th>来源</th>
      <th><span class="sr">操作</span></th></tr></thead>
    <tbody>${MV_BATCH.map(mvBatchRow).join('')}</tbody></table></div>`
   :`<div class="mv-empty"><h2>还没有批量任务</h2>
      <p>从一段对话提交批次，或者直接新建一个。</p>
      <button class="btn btn-pri" type="button" data-mvnewbatch>＋ 新建批量任务</button></div>`}
</div>`;

/* 详情：这一批里每一条的状态。
   计数直接来自这一批的三个数，不从样本里数——320 条只列前 50 条的话，
   24 条失败一条都排不进来，而失败恰恰是打开这一页要看的东西。
   所以每个状态各自取自己的前 50 条。 */
function mvBCounts(b){
 const left=Math.max(0,b.all-b.done-b.fail);
 const c={done:b.done,failed:b.fail,queued:0,running:0,blocked:0,stopped:0};
 if(b.st==='running'){c.running=Math.min(1,left);c.queued=left-c.running}
 else if(b.st==='queued')c.queued=left;
 else if(b.st==='blocked')c.blocked=left;
 else if(b.st==='stopped')c.stopped=left;
 else c.queued=left;
 return c;
}
const MV_RST={done:'已出结果',failed:'失败',running:'进行中',queued:'待跑',
  blocked:'缺数据',stopped:'已停止'};
const MV_RWHY={failed:'缺对照，未产出结果',blocked:'上游数据未接入',stopped:'批次已停止'};
function mvBatchRows(b,st){
 const K=(MODES.find(m=>m.k===b.k)||{}).cand;
 const pre=(typeof CANDKIND!=='undefined'&&CANDKIND[K]&&CANDKIND[K].pre)||'ITEM';
 const c=mvBCounts(b);
 const order=['failed','running','queued','blocked','stopped','done'];
 const want=st==='all'?order:[st];
 const out=[];let seq=0;
 order.forEach(k=>{
  for(let i=0;i<(c[k]||0);i++){
   seq++;
   if(want.indexOf(k)>=0&&out.length<50)out.push({id:pre+'-'+String(seq).padStart(3,'0'),st:k});
  }
 });
 return out;
}
let MV_PICK=null, MV_RFILT='all';
V.batchdetail=()=>{
 const b=mvBatchBy(MV_PICK);
 if(!b)return `<div class="page"><div class="pg-hd">
   <button class="lnk pg-back" type="button" data-mvgo="batchjobs">← 任务</button>
   <h1>批量任务</h1></div>
   <div class="mv-empty"><h2>这个任务不在了</h2><p>可能已经删掉。</p></div></div>`;
 const a=MV_BACT[b.st]||MV_BACT.queued;
 const rows=mvBatchRows(b,MV_RFILT);
 const c=mvBCounts(b);
 const tabs=[['all','全部',b.all],['failed','失败',c.failed],['done','已出结果',c.done],
   ['queued','待跑',c.queued],['blocked','缺数据',c.blocked],['stopped','已停止',c.stopped]]
   .filter(([k,,n])=>k==='all'||n>0);
 return `<div class="page">
  <div class="pg-hd">
    <button class="lnk pg-back" type="button" data-mvgo="batchjobs">← 任务</button>
    <div class="row wrap" style="gap:var(--s4);align-items:flex-end">
      <div class="col grow" style="gap:6px;min-width:0">
        <div class="row" style="gap:var(--s2);align-items:center">
          <h1 style="margin:0">${esc(b.n)}</h1>
          <span class="rs-tag">示例</span>${mvBTag(b.st)}</div>
        <p class="t-sm">${esc(b.note)}</p></div>
      ${a.retry?'<button class="btn" type="button" data-mvretry="'+esc(b.id)+'">重试失败的</button>':''}
      ${a.stop?'<button class="btn" type="button" data-mvstop="'+esc(b.id)+'">停止</button>':''}
      ${a.del?'<button class="btn" type="button" data-mvdelb="'+esc(b.id)+'">删除</button>':''}
    </div>
  </div>
  <div class="card mv-meta">
    <dl>
      <dt>方向</dt><dd>${esc(mvModeName(b.k))}</dd>
      <dt>用的工具</dt><dd>${esc(b.tool)}<span class="chip c-mut" style="margin-left:6px">未接入</span></dd>
      <dt>来自</dt><dd><button class="lnk" type="button" data-mvgo="chat">${esc(b.from)}</button></dd>
      <dt>提交</dt><dd>${esc(b.at)}</dd>
      <dt>条目</dt><dd class="num">${esc(mvBCount(b))}</dd>
    </dl>
  </div>
  <div class="mv-pills" role="group" aria-label="按条目状态筛">
    ${tabs.map(([k,n,num])=>`<button type="button" class="pill${MV_RFILT===k?' on':''}"
      data-mvrfilt="${k}" aria-pressed="${MV_RFILT===k}">${esc(n)} <small>${num}</small></button>`).join('')}
  </div>
  ${rows.length?`<div class="tbl-wrap"><table>
    <thead><tr><th>编号</th><th>状态</th><th>说明</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td class="num">${esc(r.id)}</td>
      <td>${esc(MV_RST[r.st]||r.st)}</td>
      <td class="t-sm">${esc(MV_RWHY[r.st]||'')}</td>
    </tr>`).join('')}</tbody></table></div>
   ${rows.length>=50?`<p class="t-sm">只列了前 50 条。</p>`:''}`
  :`<div class="mv-empty"><h2>这个筛选下没有条目</h2></div>`}
</div>`;
};

/* ── API Key ───────────────────────────────────────────
   这一页要回答三件事：调用方式、可用能力、我的 Key 现在什么情况。
   key 可以改名、可以停用；不能改的是 key 本身——完整值只在新建时出现一次。 */
let MV_KEYS=[
 {id:'k1',n:'暗病毒组 · 线上',pre:'dy_live_7f2',at:'11-28',last:'今天 09:12',calls:1284,on:true},
 {id:'k2',n:'本地调试',pre:'dy_test_a41',at:'11-14',last:'11-30 17:40',calls:96,on:true},
 {id:'k3',n:'离职同学的 key',pre:'dy_live_0b9',at:'10-02',last:'11-02 08:21',calls:0,on:false}
];
V.apikey=()=>`<div class="page">
  <div class="pg-hd"><h1>API Key</h1></div>

  <section class="mv-sec">
    <h2 class="mv-wb-h">调用方式</h2>
    <div class="card mv-meta" style="display:flex;flex-direction:column;gap:var(--s3)">
      <code class="mv-code">POST https://duanyan.example/v1/chat</code>
      <pre class="mv-code mv-pre">${esc([
        'curl https://duanyan.example/v1/chat \\',
        '  -H "Authorization: Bearer $DUANYAN_API_KEY" \\',
        '  -d \'{"expert":"protein","input":"从 R5 选 24 条测 ΔTm"}\''
      ].join('\n'))}</pre>
      <p class="t-sm">不传 expert 时按内容分发，与界面上的「通用」是同一套判断。</p>
    </div>
  </section>

  <section class="mv-sec">
    <h2 class="mv-wb-h">可用能力</h2>
    <div class="tbl-wrap"><table>
      <thead><tr><th>expert</th><th>方向</th><th>这个方向的工具</th></tr></thead>
      <tbody>${EXPERTS.map(e=>`<tr>
        <td class="num">${esc(e.k)}</td>
        <td>${esc(e.n)}</td>
        <td class="t-sm">${mvAgentsFor(e.k).map(a=>esc(a.n)).join('、')}</td>
      </tr>`).join('')}</tbody></table></div>
    <p class="t-sm">工具均未接入，调用将排队。</p>
  </section>

  <section class="mv-sec">
    <div class="row" style="align-items:baseline;gap:var(--s2)">
      <h2 class="mv-wb-h grow">我的 Key</h2>
      <button class="btn" type="button" data-mvnewkey>新建 key</button></div>
    ${MV_KEYS.length?`<div class="tbl-wrap"><table>
      <thead><tr><th>名称</th><th>前缀</th><th>创建</th><th>最近调用</th>
        <th>近 30 天</th><th>状态</th><th><span class="sr">操作</span></th></tr></thead>
      <tbody>${MV_KEYS.map(k=>`<tr>
        <td>${esc(k.n)} <span class="rs-tag">示例</span></td>
        <td class="num">${esc(k.pre)}…</td>
        <td class="num">${esc(k.at)}</td>
        <td class="num">${esc(k.last)}</td>
        <td class="num">${k.calls}</td>
        <td>${k.on?'<span class="chip c-ok">已启用</span>':'<span class="chip c-mut">已停用</span>'}</td>
        <td><button class="lnk" type="button" data-mvkrename="${esc(k.id)}">改名</button>
          <button class="lnk" type="button" data-mvktoggle="${esc(k.id)}">${k.on?'停用':'启用'}</button>
          <button class="lnk" type="button" data-mvkdel="${esc(k.id)}">删除</button></td>
      </tr>`).join('')}</tbody></table></div>
      <p class="t-sm">完整 Key 仅在新建时显示一次，之后只保留前缀。停用立即生效；删除不可恢复。</p>`
    :`<div class="mv-empty"><h2>还没有 key</h2>
       <p>新建一个，即可在界面之外调用这些能力。</p>
       <button class="btn btn-pri" type="button" data-mvnewkey>新建 key</button></div>`}
  </section>
</div>`;

function mvKeyAct(id,act){
 const k=MV_KEYS.find(x=>x.id===id);if(!k)return;
 if(act==='rename'){
  const n=prompt('这个 key 叫什么？',k.n);
  if(n&&n.trim()){k.n=n.trim();render();toast('已改名')}
  return}
 if(act==='toggle'){k.on=!k.on;render();toast(k.on?'已启用':'已停用');return}
 if(act==='del'){
  if(!confirm('删除「'+k.n+'」？用它的调用会立即失败，且不可恢复。'))return;
  MV_KEYS=MV_KEYS.filter(x=>x.id!==id);render();toast('已删除');return}
}

/* 工作台上的任务行：一眼扫完就行，细节在各自那一页。
   所以这里只给名称、状态和那三个数，不重复卡片上的来源和按钮。 */
function mvWbRow(b){
 return '<li><button class="mv-wbr" type="button" data-mvbatch="'+esc(b.id)+'">'
  +'<span class="mv-wbr-t">'+esc(b.n)+'</span>'
  +mvBTag(b.st)
  +'<span class="mv-wbr-c num">'+b.all+' · '+b.done+' · '+b.fail+'</span>'
  +'</button></li>';
}

/* ── 工作台 ─────────────────────────────────────────────
   打开产品第一眼要回答三件事：有没有事等我处理、什么在跑、今天会自动发生什么。
   所以这一页只展示状态和结论，不在这里做管理——改名、删除、开关都在各自那一页，
   否则工作台会慢慢变成第二个任务管理页。 */
function mvNeedsYou(){
 const out=[];
 MV_BATCH.forEach(b=>{
  if(b.st==='partial'||b.st==='failed')
   out.push({t:b.n,d:b.fail+' 条失败',go:'batch:'+b.id,k:'is-err'});
  else if(b.st==='blocked')
   out.push({t:b.n,d:b.note,go:'batch:'+b.id,k:''});
  else if(b.st==='done')
   out.push({t:b.n,d:'已完成 · '+b.done+' 条结果',go:'batch:'+b.id,k:'is-ok'});
 });
 return out;
}
function mvSchedRows(){
 if(typeof stLoad==='function')stLoad();
 const items=((typeof ST!=='undefined'&&ST.items)||[]).filter(t=>t.enabled);
 if(!items.length)return '<div class="mv-empty"><h2>没有开着的定时任务</h2>'
  +'<p>开一个，它会按计划自己跑。</p>'
  +'<button class="btn" type="button" data-mvgo="schedules">去定时任务</button></div>';
 return '<ul class="mv-sched">'+items.map(t=>{
  const next=(typeof stNext==='function'&&typeof stWhen==='function')
    ?stWhen(stNext(t),t.zone):'';
  return '<li><button class="mv-sched-b" type="button" data-mvsched="'+esc(t.id)+'">'
   +'<span class="mv-sched-t">'+esc(t.name)+'</span>'
   +'<span class="mv-sched-m">'+esc(mvModeName(MV_DIR[t.id]))
   +(next?' · 下次 '+esc(next):'')+'</span>'
   +'<span class="mv-sched-r">'+esc((ST_PERIODS[t.period]||t.period)+' '+t.time)+'</span>'
   +'</button></li>';
 }).join('')+'</ul>';
}
const mvOriginalWorkbench=V.workbench;
V.workbench=()=>{
 if(!MVP)return mvOriginalWorkbench();
 const need=mvNeedsYou();
 const run=MV_BATCH.filter(b=>b.st==='running'||b.st==='queued');
 const sch=((typeof ST!=='undefined'&&ST.items)||[]).filter(t=>t.enabled);
 return `<div class="page">
  <div class="pg-hd">
    <h1>${esc(mvGreet())}</h1>
    <p class="t-sm">${need.length?need.length+' 项待办':'暂无待办'} ·
      ${run.length} 个批量任务运行中 · ${sch.length} 个定时任务已启用</p>
  </div>
  ${need.length?`<section class="mv-sec">
    <h2 class="mv-wb-h">待办事项</h2>
    <ul class="mv-need">${need.map(x=>`<li>
      <button class="mv-need-b" type="button" data-mvopen="${esc(x.go)}">
        <span class="mv-need-dot ${x.k||''}"></span>
        <span class="mv-need-t">${esc(x.t)}</span>
        <span class="mv-need-d">${esc(x.d)}</span></button></li>`).join('')}</ul>
  </section>`:''}
  <div class="mv-wb">
   <section>
     <div class="row" style="align-items:baseline;gap:var(--s2)">
       <h2 class="mv-wb-h grow">批量任务</h2>
       <button class="lnk" type="button" data-mvgo="batchjobs">全部</button></div>
     ${MV_BATCH.length
       ? '<ul class="mv-wbl">'+MV_BATCH.slice(0,4).map(mvWbRow).join('')+'</ul>'
       : '<div class="mv-empty"><h2>还没有批量任务</h2>'
         +'<p>从一段对话提交批次，或者直接新建一个。</p>'
         +'<button class="btn" type="button" data-mvnewbatch>＋ 新建批量任务</button></div>'}
   </section>
   <section>
     <div class="row" style="align-items:baseline;gap:var(--s2)">
       <h2 class="mv-wb-h grow">定时任务</h2>
       <button class="lnk" type="button" data-mvgo="schedules">全部</button></div>
     ${mvSchedRows()}</section>
  </div></div>`;
};

/* ── 这一句叫起了谁 ─────────────────────────────────────
   用完整版自己的卡片壳（.kard），挂在每一条用户消息下面。
   不改发送管线：卡片是渲染完之后按这句话的内容补上去的，
   内容只由这句话决定，刷新也是同一张。 */
function mvCallCard(txt){
 const h=mvHit(txt);
 const picked=(mvCallCard.pick&&mvCallCard.pick[txt])||[];
 const all=picked.concat(h.tools.filter(t=>picked.indexOf(t)<0));
 if(!all.length)return '';
 const e=expertBy(MV_EXPERT)||h.guess;
 const why=[e?(MV_EXPERT?e.n:'按关键词判断：'+e.n):'通用',
   picked.length?'@ 指定 '+picked.length+' 个':'',
   h.tools.length?'关键词命中 '+h.tools.length+' 个':''].filter(Boolean).join(' · ');
 return '<section class="kard mv-call"><div class="kard-h">'
  +'<strong>调用 '+all.length+' 个工具</strong><span class="grow"></span>'
  +'<span class="t-xs mut2">'+esc(why)+'</span></div>'
  +'<div class="kard-b col" style="gap:var(--s2)">'
  +all.map(a=>'<div class="mv-call-r">'
    +'<span class="mv-bt-st'+(a.wired?' is-run':'')+'">'+(a.wired?'可调用':'未接入')+'</span>'
    +'<span class="mv-call-n">'+esc(a.n)+'</span>'
    +'<span class="mv-call-d">'+esc(a.kind==='agent'?'多步，会自行调用下列工具':a.outs)+'</span>'
    +(a.slow?'<span class="t-xs mut2">慢</span>':'')
    +'</div>').join('')
  +'</div>'
  /* 任务是从对话里长出来的：这一句已经命中了工具，
     那「把这一批都跑一遍」和「以后每天都问一次」就只差一步。
     主工具取第一个——@ 指定的优先，否则是关键词命中的第一个。 */
  +'<div class="mv-call-f">'
   +'<button class="lnk" type="button" data-mvtobatch="'+esc(all[0].k)+'"'
     +' data-mvtxt="'+esc(txt)+'">建成批量任务</button>'
   +'<button class="lnk" type="button" data-mvtosched="'+esc(all[0].k)+'"'
     +' data-mvtxt="'+esc(txt)+'">定期问这句</button>'
  +'</div></section>';
}
/* 输入框底下那一行：判断成了哪个方向、会用到哪些工具。
   完整版的输入框里没有这一行，所以渲染完补一个空壳，内容由打字时更新。 */
function mvHintLine(){
  const box=document.querySelector('.ask .ask-b');
  if(!box)return;
  let h=document.getElementById('mvhint');
  if(!h){h=document.createElement('p');h.className='mv-hint';h.id='mvhint';
    h.setAttribute('aria-live','polite');box.appendChild(h)}
  h.innerHTML=mvHintHtml().replace(/^<p[^>]*>|<\/p>$/g,'');
}

/* 把卡片补到每一条用户消息后面 */
function mvPaintCalls(){
 if(S.route!=='chat')return;
 document.querySelectorAll('.chat-flow .turn-me').forEach(t=>{
  if(t.nextElementSibling&&t.nextElementSibling.classList.contains('mv-call-w'))return;
  const b=t.querySelector('.turn-b');if(!b)return;
  const html=mvCallCard(b.textContent||'');
  if(!html)return;
  const w=document.createElement('div');
  w.className='turn turn-ai mv-call-w';
  w.innerHTML='<span class="turn-g" aria-hidden="true"></span><div class="turn-b">'+html+'</div>';
  t.parentNode.insertBefore(w,t.nextSibling);
 });
}

/* ── @ 挂工具：把这个方向的工具并进完整版那张工具清单 ── */
const mvOriginalToolMenu=toolMenu;
toolMenu=function(btn){
 if(!MVP)return mvOriginalToolMenu(btn);
 const mine=mvAgentsFor(MV_EXPERT);
 const row=a=>'<button class="menu-i" type="button" data-pick="mv:'+esc(a.k)+'">'
   +'<span class="ck"></span><span><span class="nm">'+esc(a.n)+'</span>'
   +'<span class="sb">'+esc(a.kind==='agent'?'多步 agent':a.outs)+'</span></span></button>';
 const html='<div class="menu-l">'+esc(expertName(MV_EXPERT))+'的工具</div>'
   +mine.map(row).join('')
   +'<div class="menu-sep"></div>'
   +'<button class="menu-i" type="button" data-pick="mv:__exp"><span class="ck"></span>'
   +'<span><span class="nm">换一个专家</span><span class="sb">工具跟着换</span></span></button>';
 menu(btn,html,v=>{
  const k=v.slice(3);
  if(k==='__exp'){const b2=document.querySelector('[data-mvexpb]');if(b2)mvExpertMenu(b2);return}
  const a=agentBy(k);if(!a)return;
  S.useTools=(S.useTools||[]).concat((S.useTools||[]).indexOf(a.n)>=0?[]:[a.n]);
  /* 记下这一句是 @ 指定的，发出去之后卡片才说得出「@ 指定」 */
  mvCallCard.pick=mvCallCard.pick||{};
  mvCallCard.pending=(mvCallCard.pending||[]).concat([a]);
  render();
 });
};

/* 发出去之前记一下这一句挂了哪些工具，卡片才说得出「@ 指定」 */
const mvOriginalAgentSend=agentSend;
agentSend=function(){
 if(MVP){
  try{
   const ta=document.getElementById('ask');
   const txt=((ta&&ta.value)||S.ask||'').trim();
   const picked=(S.useTools||[]).map(n=>AGENTS.find(a=>a.n===n)).filter(Boolean);
   if(txt&&picked.length){mvCallCard.pick=mvCallCard.pick||{};mvCallCard.pick[txt]=picked}
  }catch(e){}
 }
 return mvOriginalAgentSend();
};

/* 新建 key：完整的 key 只在这里出现一次，关掉就只看得到前缀。
   演示环境没有后端，生成的是一串示例值，弹窗里写明了。 */
function mvNewKey(){
 const rnd=[...crypto.getRandomValues(new Uint8Array(16))]
   .map(x=>x.toString(16).padStart(2,'0')).join('');
 const key='dy_live_'+rnd;
 const d=document.createElement('dialog');
 d.className='dlg';
 d.innerHTML='<div class="dlg-b col" style="gap:var(--s4);padding:var(--s5);max-width:30rem">'
  +'<strong>新的 key</strong>'
  +'<code class="mv-code">'+esc(key)+'</code>'
  +'<p class="t-sm">仅显示一次。关闭后只保留前缀 '+esc(key.slice(0,11))+'…</p>'
  +'<p class="t-sm">演示环境，该 Key 不可用于真实调用。</p>'
  +'<div class="row" style="gap:var(--s2);justify-content:flex-end">'
  +'<button class="btn btn-pri" type="button" data-mvclose>知道了</button></div></div>';
 document.body.appendChild(d);
 d.querySelector('[data-mvclose]').onclick=()=>{d.close();d.remove()};
 d.addEventListener('close',()=>d.remove());
 d.showModal();
}

function mvGreet(){
 const h=new Date().getHours();
 return h<6?'夜里好':h<12?'早上好':h<18?'下午好':'晚上好';
}

/* 批量任务上的动作。状态机说了算：跑着的只能停，停了才能删。
   这一版没有后端，所以动作只改本地这份示例数据，并且说清楚。 */
function mvBatchAct(id,act){
 const b=mvBatchBy(id);if(!b)return;
 const a=MV_BACT[b.st]||{};
 if(act==='stop'&&a.stop){b.st='stopped';toast('已停止「'+b.n+'」');render();return}
 if(act==='retry'&&a.retry){
  b.done+=b.fail;b.fail=0;b.st=b.done>=b.all?'done':'running';
  toast('失败条目已重新排入队列');render();return}
 if(act==='del'&&a.del){
  if(!confirm('删除「'+b.n+'」？该批次及其结果将不再保留。'))return;
  MV_BATCH=MV_BATCH.filter(x=>x.id!==id);
  if(MV_PICK===id)MV_PICK=null;
  if(S.route==='batchdetail')go('batchjobs');else render();
  toast('已删除');return}
}
