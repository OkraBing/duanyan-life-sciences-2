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
  key:'M14.2 9.8a3.3 3.3 0 1 1 .8 3.4l-1.3 1.3H12v1.6h-1.7v1.6H7.5v-2.4l5.4-5.4M16.3 8.6h.01'
};
if(MVP){
  const pick=(k,n)=>{
    for(const g of NAV){const r=g[2].find(x=>x[0]===k);if(r)return n?[r[0],n,r[2],r[3]]:r}
    return null;
  };
  const A=[pick('workbench'),pick('chat','新建对话'),
    ['schedules','定时任务',MV_IC.sched,'按计划跑的任务'],
    ['batchjobs','批量任务',MV_IC.batch,'一次跑一批']].filter(Boolean);
  const C=[pick('data'),pick('shelf','工具')].filter(Boolean);
  NAV.length=0;
  NAV.push(['A','研究',A],['B','',[]],['C','资源',C]);
  NAVNAME.schedules='定时任务';NAVNAME.batchjobs='批量任务';NAVNAME.apikey='API Key';
  NAV_ROUTE.schedules=1;NAV_ROUTE.batchjobs=1;NAV_ROUTE.apikey=1;
  if(['projects','lab','labdet','labnew'].includes(S.route))S.route='chat';
}

/* ── 2 专家 ──────────────────────────────────────────────
   完整版里这个位置放的是「研究方向 Agent」标签（只在从方向入口进来时出现）。
   MVP 换成一个常驻的下拉：五个方向各一个专家，也可以不选。
   不选就按关键词猜方向——界面上写明是猜的，因为这一版确实没有意图模型。 */
let MV_EXPERT=null;

function mvExpertSel(){
  const opt=(v,n)=>'<option value="'+esc(v)+'"'+(MV_EXPERT===(v||null)?' selected':'')
    +'>'+esc(n)+'</option>';
  return '<span class="ctl ctl-sel ctl-mdl mv-expsel">'
   +'<select id="mvexp" aria-label="这一句交给哪个方向的专家" data-ic="model">'
   +opt('','不选专家')
   +EXPERTS.map(e=>opt(e.k,e.n)).join('')
   +'</select><span class="car" aria-hidden="true"></span></span>';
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
  const a=h.tools.length?'按关键词会叫起：'+h.tools.map(x=>esc(x.n)).join('、'):'';
  const b=h.guess?'按关键词猜是'+esc(h.guess.n):'';
  const s=[b,a].filter(Boolean).join('，');
  return s?'<p class="mv-hint" id="mvhint">'+s+'</p>':'<p class="mv-hint" id="mvhint"></p>';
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
  sel.onchange=()=>{MV_FILT=sel.value;mvHistApply()};
}
function mvHistApply(){
  const host=document.querySelector('.history-list');if(!host)return;
  host.querySelectorAll('.history-item').forEach(it=>{
    const b=it.querySelector('[data-history-open]');
    const x=b&&SESSIONS.find(s=>s.id===b.dataset.historyOpen);
    const k=mvSessMode(x);
    /* 元信息里本来写课题名，MVP 没有课题，写方向 */
    const nm=it.querySelector('.history-meta-name');
    if(nm)nm.textContent=mvModeName(k);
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
  try{mvHistFilterUI();mvHistApply()}catch(e){}
};

/* ── 绑定 ── */
const mvOriginalBind=wbBind;
wbBind=function(root){
  mvOriginalBind(root);
  if(!MVP)return;
  try{mvBind(root)}catch(e){}
};
/* API Key 挂在侧栏底部，账户上面一行 */
function mvApiNav(){
  const foot=document.getElementById('navAcct');
  if(!foot||foot.querySelector('[data-mvapi]'))return;
  const w=document.createElement('div');
  w.className='nav-group mv-apinav';
  w.innerHTML='<button class="nav" type="button" data-mvapi data-navid="apikey"'
   +(S.route==='apikey'?' aria-current="page"':'')+'>'
   +'<svg width="16" height="16" style="width:1.0625rem;height:1.0625rem" viewBox="0 0 24 24"'
   +' fill="none" aria-hidden="true"><path d="'+MV_IC.key+'" stroke="currentColor"'
   +' stroke-width="1.6" stroke-linecap="round"/></svg>'
   +'<span class="nav-tx">API Key</span></button>';
  foot.insertBefore(w,foot.firstChild);
}

function mvBind(root){
  const q=(s,f)=>root.querySelectorAll(s).forEach(f);
  mvApiNav();
  q('[data-mvapi]',b=>{b.onclick=()=>go('apikey');
    b.setAttribute('aria-current',S.route==='apikey'?'page':'false')});
  q('[data-mvgo]',b=>b.onclick=()=>go(b.dataset.mvgo));
  q('[data-mvrun]',b=>b.onclick=()=>toast('还没接进来，这一步不会真的跑。'));
  q('[data-mvnewkey]',b=>b.onclick=()=>toast('还没接进来，这一版发不出真的 key。'));
  q('[data-mvrevoke]',b=>b.onclick=()=>toast('还没接进来，停用没有真的生效。'));
  q('[data-mvdel]',b=>b.onclick=()=>{
    if(typeof ST==='undefined'||!ST.items)return;
    const left=ST.items.filter(t=>t.id!==b.dataset.mvdel);
    if(typeof stPersist==='function'&&stPersist(left))render();
  });
  q('#mvexp',el=>el.onchange=()=>{MV_EXPERT=el.value||null;render()});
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
const mvOriginalPrompts=researchPromptButtons;
researchPromptButtons=function(){
  const e=MVP&&expertBy(MV_EXPERT);
  if(!e)return mvOriginalPrompts();
  return e.asks.map(q=>'<button class="qk" type="button" data-research-prompt="'+esc(q)+'">'
    +'<span class="qk-ic">'+researchIcon('model')+'</span>'+esc(q)+'</button>').join('');
};

/* ── 批量任务 ───────────────────────────────────────────
   示例数据，界面上标着「示例」。进度是数出来的，不是编的百分比。 */
const MV_BATCH=[
 {id:'b1',n:'R5 候选 ΔTm 打分',k:'protein',done:184,all:240,st:'running',
  note:'对 R5 的 240 条候选逐条打分'},
 {id:'b2',n:'Barnase 界面残基扫描',k:'protein',done:96,all:96,st:'done',
  note:'界面上 96 个位点逐个扫一遍'},
 {id:'b3',n:'同源序列批量检索',k:'protein',done:0,all:48,st:'queued',
  note:'48 条序列各查一次同源'},
 {id:'b4',n:'vOTU 新颖度分层',k:'darkvirome',done:0,all:1260,st:'blocked',
  note:'数据还接不进来，这一批跑不了'}
];
const MV_BST={running:['进行中','is-run'],done:['已完成','is-done'],
  queued:['排队中',''],blocked:['跑不了','is-blk']};
function mvBatchCard(b){
 const pct=b.all?Math.round(b.done/b.all*100):0;
 const s=MV_BST[b.st]||MV_BST.queued;
 return '<article class="mv-bt">'
  +'<div class="row" style="gap:var(--s2);align-items:center">'
   +'<strong class="grow">'+esc(b.n)+'</strong>'
   +'<span class="mv-bt-st '+s[1]+'">'+s[0]+'</span></div>'
  +'<p class="mv-bt-n">'+esc(b.note)+'</p>'
  +'<div class="mv-bar" role="img" aria-label="进度 '+b.done+'/'+b.all+'">'
   +'<i style="width:'+pct+'%"></i></div>'
  +'<div class="row" style="gap:var(--s2);align-items:center">'
   +'<span class="mv-bt-n num grow">'+b.done+' / '+b.all+'</span>'
   +'<button class="btn" type="button" data-mvgo="batchjobs">进入</button></div>'
  +'</article>';
}

V.batchjobs=()=>`<div class="page">
  <div class="pg-hd"><h1>批量任务</h1>
  <p class="t-sm">一次跑一批：一个任务里每一条单独算、单独记。示例数据。</p></div>
  <div class="mv-bt-grid">${MV_BATCH.map(mvBatchCard).join('')}</div>
  <p class="t-sm">模型和工具还没接进来，这里的批次不会真的开始跑。</p>
</div>`;

/* ── API Key ───────────────────────────────────────────
   让别人用 API key 调这个产品。密钥只在新建时显示一次。 */
const MV_KEYS=[
 {id:'k1',n:'暗病毒组 · 线上',pre:'dy_live_7f2',at:'11-28 创建',last:'今天 09:12'},
 {id:'k2',n:'本地调试',pre:'dy_test_a41',at:'11-14 创建',last:'11-30 17:40'}
];
V.apikey=()=>`<div class="page">
  <div class="pg-hd"><h1>API Key</h1>
  <p class="t-sm">用 API key 直接调这个产品的能力，不必开界面。示例数据。</p></div>
  <div class="card" style="padding:var(--s5);display:flex;flex-direction:column;gap:var(--s3)">
    <strong>接口地址</strong>
    <code class="mv-code">POST https://duanyan.example/v1/chat</code>
    <strong>调用示例</strong>
    <pre class="mv-code mv-pre">curl https://duanyan.example/v1/chat \\
  -H "Authorization: Bearer $DUANYAN_API_KEY" \\
  -d '{"expert":"protein","input":"从 R5 选 24 条测 ΔTm"}'</pre>
    <p class="t-sm">expert 可以不传，不传就按内容分发。可选值：${MODES.map(m=>esc(m.k)).join(' / ')}</p>
  </div>
  <div class="card" style="padding:var(--s5);display:flex;flex-direction:column;gap:var(--s3)">
    <div class="row" style="align-items:center;gap:var(--s2)">
      <strong class="grow">我的 key</strong>
      <button class="btn" type="button" data-mvnewkey>新建 key</button></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>名称</th><th>前缀</th><th>创建</th><th>最近调用</th><th></th></tr></thead>
      <tbody>${MV_KEYS.map(k=>`<tr><td>${esc(k.n)}</td>
        <td class="num">${esc(k.pre)}…</td><td>${esc(k.at)}</td><td>${esc(k.last)}</td>
        <td><button class="lnk" type="button" data-mvrevoke="${esc(k.id)}">停用</button></td>
      </tr>`).join('')}</tbody></table></div>
    <p class="t-sm">完整的 key 只在新建时显示一次，之后只看得到前缀。</p>
  </div>
</div>`;

/* ── 工作台：看两种任务的结论 ───────────────────────────── */
function mvSchedRows(){
 if(typeof stLoad==='function')stLoad();
 const items=(typeof ST!=='undefined'&&ST.items)||[];
 if(!items.length)return '<p class="t-sm">还没有定时任务。</p>';
 return items.map(t=>`<article class="mv-sc">
   <div class="row" style="gap:var(--s2);align-items:center">
     <strong class="grow">${esc(t.name)}</strong>
     <span class="mv-bt-st${t.enabled?' is-run':''}">${t.enabled?'已启用':'已停用'}</span></div>
   <p class="mv-bt-n">${esc(t.content||'')}</p>
   <div class="row" style="gap:var(--s2);align-items:center">
     <span class="mv-bt-n grow">${esc((ST_PERIODS[t.period]||t.period)+' '+t.time)}</span>
     <button class="lnk" type="button" data-mvrun="${esc(t.id)}">立即触发</button>
     <button class="lnk" type="button" data-nav="schedules">编辑</button>
     <button class="lnk" type="button" data-mvdel="${esc(t.id)}">删除</button></div>
 </article>`).join('');
}
const mvOriginalWorkbench=V.workbench;
V.workbench=()=>{
 if(!MVP)return mvOriginalWorkbench();
 return `<div class="page">
  <div class="pg-hd"><h1>${esc(mvGreet())}</h1>
  <p class="t-sm">批量任务和定时任务的结论都收在这里。示例数据。</p></div>
  <div class="mv-wb">
   <section><h2 class="mv-wb-h">批量任务进展</h2>
     <div class="mv-wb-col">${MV_BATCH.map(mvBatchCard).join('')}</div></section>
   <section><h2 class="mv-wb-h">定时任务</h2>
     <div class="mv-wb-col">${mvSchedRows()}</div></section>
  </div></div>`;
};
function mvGreet(){
 const h=new Date().getHours();
 return (h<6?'夜里好':h<12?'早上好':h<18?'下午好':'晚上好')+'，张老师';
}

/* 科研对话右上角：全部对话。完整版那颗「历史对话」在这个布局里被收起来了
   （.research-top 在历史面板展开时高度压成 0），所以另给一颗，位置在页面右上。 */
const mvOriginalChatHome=researchChatHome;
researchChatHome=function(){
  const h=mvOriginalChatHome();
  if(!MVP)return h;
  return h.replace('<div class="land">',
    '<button class="btn mv-allchats" type="button" data-go="chats">全部对话</button>'
    +'<div class="land">');
};
