/* ── 皮肤 A 的行为层 ─────────────────────────────────────────
   只做三件和图标有关的事，别的全在 skin-a.css 里：
     1 把图标表塞进页面
     2 执行过程的每一步按类型配一个图标，关键步骤标朱
     3 渲染后给侧栏分组和面板标题补图标

   为什么用「渲染后扫一遍 DOM」而不是改那几个文件的本体：
   v3.6 的 chat-groups.js、tool-details.js 都是整块的，从中间替换容易误删
   （这个坑踩过一次）。扫 DOM 慢一点，但改不坏别人的文件。 */

if(typeof MVP!=='undefined'&&MVP){

/* ── 1 图标表 ─────────────────────────────────────────────
   统一 24×24、描边 2、圆头圆角、不填充、跟随文字色。
   小尺寸（15px）下笔画必须少——脑和病毒都重画过，原稿在 15px 下糊成一团。 */
const SKIN_ICONS={
 chat:'<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4 3.5v-3.5h-1.5z"/>',
 batch:'<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
 db:'<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8V6M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>',
 tools:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M17 13.5v7M13.5 17h7"/>',
 brain:'<path d="M15.6 4.6a5.4 5.4 0 0 0-8.9 3.1 4 4 0 0 0 .6 7.2v2.5a2 2 0 0 0 2 2h4.7"/><path d="M12 8.2c1.4 0 2.2 1.1 2.2 2.3S13.2 13 11.8 13"/>',
 virus:'<circle cx="12" cy="12" r="5"/><path d="M12 7V3.8M12 20.2V17M7 12H3.8M20.2 12H17"/>',
 cell:'<circle cx="12" cy="12" r="8"/><circle cx="13.6" cy="10.4" r="2.8"/>',
 helix:'<path d="M7 3c0 7 10 11 10 18M17 3c0 7-10 11-10 18M8 6h8M9.5 9.5h5M9.5 14.5h5M8 18h8"/>',
 gene:'<path d="M6 3v3.5c0 4.7 12 6.8 12 11.5V21M18 3v3.5C18 11.2 6 13.3 6 18v3"/><path d="M8 7h8M8.8 17h6.4"/>',
 think:'<circle cx="12" cy="12" r="8.3"/><path d="m15.3 8.7-2.1 4.5-4.5 2.1 2.1-4.5z"/>',
 ctx:'<path d="M6 3.6h7.6L19 9v11.4H6zM13.4 3.6V9H19M8.8 13h7.4M8.8 16.6h4.6"/>',
 tool:'<path d="M9.6 3.6v5.1L5.2 17a2.4 2.4 0 0 0 2.1 3.6h9.4A2.4 2.4 0 0 0 18.8 17l-4.4-8.3V3.6M8.4 3.6h7.2M6.8 13.6h10.4"/>',
 calc:'<path d="M5 7.5h8M5 16.5h8M15.5 6.5l4 4M19.5 6.5l-4 4M15.5 14.5h4M15.5 18h4"/>',
 exec:'<path d="M12 3.4 19.6 6v6c0 4-3.1 7.3-7.6 8.6C7.5 19.3 4.4 16 4.4 12V6z"/><path d="m9.2 12 2 2 3.6-3.8"/>',
 out:'<path d="M5.5 4.4h9.3l4.2 4.2v11H5.5zM9 12.4h6M9 16h3.6M14.8 4.4v4.2H19"/>',
 stat:'<path d="M4.2 20h15.6M7 20V11M12 20V5.6M17 20v-6"/>',
 hist:'<path d="M3.6 19.4h16.8M6 19.4v-4.6M9.4 19.4V9.6M12.8 19.4V6.2M16.2 19.4v-7.6M19.6 19.4v-3"/>',
 steps:'<path d="M4.4 6.4h2.4v2.4H4.4zM4.4 15.2h2.4v2.4H4.4zM10 7.6h9.6M10 16.4h9.6M5.6 8.8v6.4"/>',
 check:'<path d="M4.4 12.4 9 17l10.6-10.6"/>',
 recipe:'<path d="M5 4.6c3-.9 5.4-.5 7 1 1.6-1.5 4-1.9 7-1v13.8c-3-.9-5.4-.5-7 1-1.6-1.5-4-1.9-7-1zM12 5.6v13.8"/>',
 tier:'<path d="M4.4 6.4h15.2M4.4 11h10.8M4.4 15.6h7M4.4 20h3.4"/>',
 code:'<path d="m8.6 8.4-4.2 3.8 4.2 3.8M15.4 8.4l4.2 3.8-4.2 3.8M13.4 5.4l-2.8 13.4"/>',
 wave:'<path d="M2.6 12h3l2-5 3 11 2.5-8 2 4h6.3"/>',
 file:'<path d="M6 3.6h7.6L19 9v11.4H6zM13.4 3.6V9H19"/>'
};
function skinIcon(name,cls){
  const d=SKIN_ICONS[name];if(!d)return '';
  return '<svg class="'+(cls||'ic')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    +' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
}

/* ── 2 执行过程：每一步按类型配图标 ─────────────────────────
   判断、工具、执行这三类是「这一步做了实事」，标朱；
   上下文、计算、成稿是过程，保持灰。 */
const SKIN_STEP={think:'think',ctx:'ctx',tool:'tool',calc:'calc',exec:'exec',out:'out',
  model:'think',write:'out'};
const SKIN_KEY={think:1,tool:1,exec:1};
if(typeof cotRow==='function'){
  const prevCotRow=cotRow;
  cotRow=function(x){
    const html=prevCotRow(x);
    if(Array.isArray(x)||!x||!x.k)return html;
    const ic=skinIcon(SKIN_STEP[x.k]||'ctx','ic-s');
    if(!ic)return html;
    /* 图标插在第一个子元素（那个色点）之后；关键步骤给行加一个类 */
    return html
      .replace('<div class="cot-s','<div class="cot-s'+(SKIN_KEY[x.k]?' is-key':''))
      .replace('</span>\n    <span class="cot-n"','</span>'+ic+'\n    <span class="cot-n"');
  };
}

/* ── 3 渲染后补图标 ───────────────────────────────────────── */
/* 分组名 → 图标和身份色。认的是组名里的关键词，不是顺序。 */
const SKIN_GROUP=[
 [/蛋白/,       'helix','m-protein'],
 [/基因|CENO/,  'gene', 'm-gene'],
 [/虚拟细胞|细胞/,'cell','m-vcell'],
 [/脑机理|睡眠|神经/,'brain','m-brain'],
 [/病毒|暗物质|vOTU/i,'virus','m-virome'],
 [/工具|通用/,  'tools',''],
];
/* 面板标题 → 图标。只给认得出的，认不出就不加——宁可少，不要错。 */
const SKIN_H2=[
 [/文件信息/,'file'],[/文件结构/,'steps'],[/时序信号/,'wave'],[/整夜分期/,'wave'],
 [/关键点轨迹/,'hist'],[/事件表/,'tier'],[/reads 预览/i,'code'],[/原文/,'code'],
 [/组装结果/,'tier'],[/命中列表/,'tier'],[/新颖度分层/,'tier'],[/聚类表/,'tier'],
 [/分类层级/,'tier'],[/结构与保守基序/,'cell'],[/结构比对命中/,'tier'],
 [/送检对账/,'stat'],[/回传明细/,'tier'],[/综合检索/,'db'],[/命中/,'tier'],
];

/* 纯数值单元格标成 .num：表格是通用 tr() 拼的，没有列语义，
   所以按内容判断——整列都是数字才算数值列，免得把「3 分」这种也右对齐。 */
function skinNumCols(root){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('.rw-table table').forEach(t=>{
    if(t._skinNum)return;t._skinNum=1;
    const rows=[...t.tBodies[0]?.rows||[]];
    if(rows.length<2)return;
    const n=rows[0].cells.length;
    for(let c=0;c<n;c++){
      const vals=rows.map(r=>(r.cells[c]?.textContent||'').trim());
      /* 小数也算数值：vOTU 表的 aai 列是 0.41 / 0.58 这种，原来的正则漏了点号 */
      if(!vals.every(v=>/^[\d,]+(\.\d+)?$/.test(v)))continue;
      rows.forEach(r=>r.cells[c]&&r.cells[c].classList.add('num'));
      const th=t.tHead?.rows[0]?.cells[c];if(th)th.classList.add('num');
    }
  });
}

/* ── 6 Harness 和模型拆成两个选项 ────────────────────────────
   v3.6 把这两个 .ctl-sel 一起塞进了同一个 <details class="rw-settings">，
   摘要只显示模型名——于是「这次用哪个 Harness」既看不见也要点两层才改得了。

   它们是两个不同的决定：Harness 决定谁来跑，模型决定谁来答。
   拆成并排两个带标签的选择器，当前值各自写在脸上。 */
function skinSplitPickers(root){
  if(!root||!root.querySelector)return;
  const box=root.querySelector('.research-send-controls');if(!box)return;
  const det=box.querySelector('details.rw-settings');if(!det)return;
  const sels=[...det.querySelectorAll('.ctl-sel')];
  if(sels.length<2)return;
  const frag=document.createDocumentFragment();
  ['Harness','模型'].forEach((name,i)=>{
    if(!sels[i])return;
    const wrap=document.createElement('span');
    wrap.className='skin-pick';
    const lab=document.createElement('span');
    lab.className='skin-pick-l';lab.textContent=name;
    wrap.append(lab,sels[i]);
    frag.append(wrap);
  });
  det.replaceWith(frag);
}

/* ── 8 侧栏：入口不跟着历史滚 ────────────────────────────────
   #side 本身不滚，滚的是中间那个 flex:1 的容器——可是四个入口
   （新建对话 / 批量任务 / 数据库 / 专家工具）和对话历史都在它里面，
   所以历史一滚，入口跟着滚走了。

   历史是会长到一千多像素的，入口永远只有那四个。把入口挪到滚动区外面，
   只留历史在里面滚。render 之后再做一次，因为导航是会重绘的。 */
function skinSidebarSplit(){
  const side=document.getElementById('side');if(!side)return;
  const sc=[...side.children].find(e=>getComputedStyle(e).overflowY==='auto');
  if(!sc)return;
  const hist=sc.querySelector('#mvSidebarHistory');
  if(!hist||sc.firstChild===hist)return;          /* 已经分好了 */
  let top=side.querySelector(':scope>.skin-side-top');
  if(!top){top=document.createElement('div');top.className='skin-side-top';
    sc.parentNode.insertBefore(top,sc);}
  while(sc.firstChild&&sc.firstChild!==hist)top.append(sc.firstChild);
}
function skinPaint(root){
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('.group-name').forEach(b=>{
    if(b._skin)return;b._skin=1;
    const name=b.textContent||'';
    const hit=SKIN_GROUP.find(([re])=>re.test(name));
    if(!hit)return;
    if(hit[2])b.classList.add(hit[2]);
    /* 原本开头是一个 ▸/▾ 的 span，图标插在它后面，不动折叠标记 */
    const mark=b.querySelector('span[aria-hidden]');
    (mark||b).insertAdjacentHTML(mark?'afterend':'afterbegin',skinIcon(hit[1],'ic-s'));
  });
  skinNumCols(root);
  skinSplitPickers(root);
  root.querySelectorAll('.rw-panel>h2').forEach(h=>{
    if(h._skin)return;h._skin=1;
    const t=h.textContent||'';
    const hit=SKIN_H2.find(([re])=>re.test(t));
    if(hit)h.insertAdjacentHTML('afterbegin',skinIcon(hit[1],'ic-h'));
  });
}
const skinPrevRender=render;
render=function(){
  const r=skinPrevRender.apply(this,arguments);
  skinPaint(document.getElementById('view'));
  skinPaint(document.getElementById('side'));
  skinSidebarSplit();
  return r;
};
/* 侧栏的分组是单独重绘的，不走 render */
if(typeof paintChatGroups==='function'){
  const skinPrevGroups=paintChatGroups;
  paintChatGroups=function(){
    const r=skinPrevGroups.apply(this,arguments);
    skinPaint(document.getElementById('chatGroups'));
    return r;
  };
}


/* ── 4 数据库页的壳：二级页签和搜索并行，批量条按需出现 ───────
   只做两处字符串外科手术，不碰 dataset-workspace.js 本体。 */
if(typeof datasetWorkspace==='function'){
  const skinPrevWorkspace=datasetWorkspace;
  datasetWorkspace=function(){
    const html=skinPrevWorkspace.apply(this,arguments);
    /* 页签拍平之后，原来那一排二级页签要从 DOM 里拿掉，不能只用 CSS 藏：
       role=tablist 还在，屏幕阅读器和键盘照样会走到一排看不见的页签。
       从 .dataset-sections 开头一直删到 .rw-filters 之前。 */
    return html
      .replace(/<div class="dataset-sections"[\s\S]*?<div class="rw-filters">/,
               '<div class="ds-bar"><div class="rw-filters">')
      .replace('<div data-dataset-body>',
               '</div><div data-dataset-body data-ds-section="'+(DBT.section||'favorites')+'">');
  };
}
if(typeof datasetTable==='function'){
  const skinPrevTable=datasetTable;
  datasetTable=function(key){
    const html=skinPrevTable.apply(this,arguments);
    const idle=!(datasetViews[key]&&datasetViews[key].ids.size);
    return idle?html.replace('<div class="rw-bulk">','<div class="rw-bulk is-idle">'):html;
  };
}


/* 英文名改成单独一行后，那对全角括号就多余了（行首一个「（」很难看）。 */
if(typeof catalogToolName==='function'){
  const skinPrevCatalog=catalogToolName;
  catalogToolName=function(v){
    return skinPrevCatalog(v).replace('<small>（','<small>').replace('）</small>','</small>');
  };
}


/* 三个示例链接后面挂的「↗」是模板化痕迹（设计规范里点名禁止的那类）：
   它既不表示外链，也不表示方向，纯装饰。去掉。 */
if(typeof startGuide==='function'){
  const skinPrevGuide=startGuide;
  startGuide=function(){return skinPrevGuide.apply(this,arguments).split(' ↗<').join('<');};
}


/* ── 5 数据库页：两层页签拍平成一层 ──────────────────────────
   上一轮我把二级页签和一级统一成同一种语言，结果是两排一模一样的
   下划线页签叠在一起——tab 套 tab 反而更实了。

   其实「我的数据集」这一级没有内容，它只是三个子页签的筐。筐里的东西
   摆出来，筐本身就不用占一行：
     个人收藏 · 文件导入 · 任务结果 · 公共数据集 · 综合检索
   五个平级，一行放完，少一层嵌套也少一行高度。 */
const SKIN_DBTABS=[
 ['mine:favorites','个人收藏'],['mine:imports','文件导入'],['mine:results','任务结果'],
 ['pub:','公共数据集'],['external:','综合检索']
];
actions.dbPick=id=>{
  const [tab,sec]=String(id).split(':');
  DBT.tab=tab; if(sec)DBT.section=sec;
  go('data');
};
if(typeof V!=='undefined'&&V.data){
  V.data=()=>{
    const cur=DBT.tab==='mine'?('mine:'+(DBT.section||'favorites')):(DBT.tab+':');
    const tabs='<div class="db-tabs is-flat" role="tablist">'+SKIN_DBTABS.map(([k,n])=>
      '<button role="tab" aria-selected="'+(k===cur)+'" class="db-tab'+(k===cur?' on':'')+
      '" data-rw="dbPick" data-id="'+k+'">'+esc(n)+'</button>').join('')+'</div>';
    const body=DBT.tab==='pub'?ccList():DBT.tab==='external'?externalSearchPage():mineData();
    return page(title('数据库')+tabs+body);
  };
}


/* ── 7 删除对话的弹窗：不要两个标题 ──────────────────────────
   原来标题是「删除对话」，正文第一行又放了一个 <strong> 写对话名，
   于是一个弹窗里两级标题叠在一起，而且那个名字孤零零一行，
   既不是标题也不像句子的一部分。

   对话名本来就该长在句子里：「删除「新对话」后，…」。
   不改 index.html 本体，整函数覆盖掉。 */
if(typeof sessDel==='function'){
  sessDel=function(x){
    modal('删除对话',
      '<p class="t-md" style="margin:0;line-height:1.7">删除「<strong>'+esc(x.title)+
      '</strong>」后，这条对话不再出现在列表里，且无法恢复。'+
      '由它发起的任务与结果不受影响，仍留在所属项目里。</p>','删除',()=>{
      const i=SESSIONS.indexOf(x);if(i>=0)SESSIONS.splice(i,1);
      if(S.sid===x.id)S.sid=null;
      setTimeout(render,0);toast('已删除');
    });
    /* 产品自己就有 .btn-danger。只加不减的话 .btn-pri 还在同一个按钮上，
       两个类打架、黑色实心赢——不可恢复的操作看起来反而像默认的安全选项。
       所以是把 btn-pri 摘掉，换成 btn-danger，不是叠上去。 */
    const ok=document.querySelector('#dlg [value="ok"]');
    if(ok){ok.classList.remove('btn-pri');ok.classList.add('btn-danger');}
  };
}


/* ── 9 工具卡重做 ────────────────────────────────────────────
   四条改动：
     1 整张卡可点，点进详情 —— 所以「查看详情」这个链接没必要存在了，
       卡片本身就是那个链接
     2 「添加到对话」从文字链改成线框按钮：它是这张卡上唯一的动作，
       该长得像个动作
     3 卡片定高，每行对齐；描述超出就截断（完整的在详情页）
     4 「扰动预测评测榜单」挪进详情页

   第 4 条多说一句。那行字只有虚拟细胞这一张卡有，挤在底部会把这张卡
   顶高一行，整行就不齐了；而且卡片现在只负责两件事——这是什么工具、
   加不加进对话。一个只属于某个工具的二级入口是第三件事，它该待在详情页，
   那儿有地方说清楚它是什么。 */
if(typeof toolShelf==='function'){
  toolShelf=function(){
    const groups=new Map();
    for(const tool of sceneTools){
      const name=toolTaxonomy[tool.key]?.category||'通用工具';
      if(!groups.has(name))groups.set(name,[]);
      groups.get(name).push(tool);
    }
    const card=t=>{
      const tax=toolTaxonomy[t.key];
      return '<article class="rw-panel rw-tool-card" role="button" tabindex="0"'
        +' data-rw="toolDetail" data-id="'+esc(t.key)+'"'
        +' aria-label="'+esc(t.zh)+'　查看详情">'
        +'<span class="rw-tool-tile">'+toolIcon(t.key)+'</span><div>'
        +(tax?'<div class="rw-discipline">'+esc(tax.path.at(-1))+'</div>':'')
        +'<h3>'+catalogToolName(t)+'</h3>'
        +'<p>'+esc(t.summary)+'</p></div>'
        +'<footer class="rw-tool-foot">'
        +'<button type="button" class="rw-btn rw-btn-outline" data-rw="chooseTool"'
        +' data-id="'+esc(t.key)+'">添加到对话</button></footer></article>';
    };
    const ordered=[...groups].sort(([a],[b])=>(parseInt(a,10)||Infinity)-(parseInt(b,10)||Infinity));
    return page(title('工具')+'<div class="rw-tool-groups">'+ordered.map(([name,tools])=>{
      const heading=esc(toolTaxonomy[tools[0].key]?.group||name);
      return '<section aria-label="'+heading+'"><h2>'+heading+'</h2>'
        +'<div class="rw-tool-grid">'+tools.map(card).join('')+'</div></section>';
    }).join('')+'</div>');
  };
  /* mvp-review.js 里是 V.shelf=toolShelf，按引用存的——
     只改函数名，路由还指着旧的那个。这一行才是真正换上去。 */
  if(typeof V!=='undefined')V.shelf=toolShelf;
}
/* 整张卡可点：键盘也要能进去 */
document.addEventListener('keydown',e=>{
  const card=e.target.closest&&e.target.closest('.rw-tool-card[data-rw]');
  if(!card||e.target!==card)return;
  if(e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();card.click();
});
/* 评测榜单挪进详情页 */
if(typeof V!=='undefined'&&V.tooldetail){
  const skinPrevDetail=V.tooldetail;
  V.tooldetail=function(){
    const html=skinPrevDetail.apply(this,arguments);
    if(currentDetailTool!=='vcell')return html;
    return html.replace('</nav>',btn('扰动预测评测榜单','benchOpen','','link')+'</nav>');
  };
}


/* ── 10 评测集卡片：和工具卡同一套 ──────────────────────────
   原来一张卡上有三个可点的东西：标题是链接、「查看详情」是按钮、
   「下载」是文字链——三个入口里有两个去同一个地方。
   和工具卡同样处理：整张卡可点进详情，标题不再单独做链接，
   只留「下载」一个动作，做成线框按钮。 */
if(typeof ccList==='function'){
  ccList=function(){
    return '<section class="cc-public"><h2>评测集</h2><div class="cc-grid">'+
      ccCatalog.map(d=>
        '<article class="cc-card" role="button" tabindex="0" data-rw="ccOpen"'+
        ' data-id="'+esc(d.key)+'" aria-label="'+esc(d.name)+'　查看详情">'+
        '<span class="cc-family">CellChain</span>'+
        '<h3>'+esc(d.name)+'</h3><p>'+esc(d.desc)+'</p>'+
        '<small>'+d.cases+' 个案例 · '+d.instances+' 个证据条件实例</small>'+
        '<footer><button type="button" class="rw-btn rw-btn-outline"'+
        ' data-rw="ccDownload" data-id="'+esc(d.key)+'">下载</button></footer></article>'
      ).join('')+'</div></section>';
  };
}
/* 整张卡可点的那几类，键盘都要能进去 */
document.addEventListener('keydown',e=>{
  const card=e.target.closest&&e.target.closest('.cc-card[data-rw]');
  if(!card||e.target!==card)return;
  if(e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();card.click();
});


/* ── 11 综合检索：试搜改成填槽 ───────────────────────────────
   原来「试搜：人血红蛋白 α 链」点下去直接就搜了——它既是例子又是动作，
   于是人没机会看清楚这个框到底能输入什么，也没机会在搜之前改一改。

   改成：点候选只把词填进输入框并聚焦，搜不搜由「搜索」键决定。
   候选也从一个变成三个，因为这个框接受三种不同形状的输入
   （中文名、UniProt 编号、基因符号），一个例子说明不了这件事。 */
const SKIN_EXT_TRY=['人血红蛋白 α 链','P69905','HBA1'];
if(typeof externalSearchPage==='function'){
  externalSearchPage=function(){
    const s=extState,rows=s.rows.filter(r=>s.filter==='全部'||r.source===s.filter);
    const chips=SKIN_EXT_TRY.map(q=>
      '<button type="button" class="skin-try" data-rw="extExample" data-id="'+esc(q)+'">'+
      esc(q)+'</button>').join('');
    return '<section class="rw-panel ext-search"><h2>综合检索</h2>'+
      '<form data-ext-form class="rw-filters">'+
      '<input name="query" type="search" required maxlength="240" aria-label="公共数据库关键词"'+
      ' placeholder="输入基因名、蛋白质编号或官方链接" value="'+esc(s.query)+'">'+
      '<button class="rw-btn primary">搜索</button></form>'+
      '<div class="skin-tries"><span class="skin-tries-l">试试</span>'+chips+'</div>'+
      hint('跨 UniProtKB 和 NCBI Gene 查找。点候选只会把词填进去，搜不搜由你决定。')+
      '</section>'+
      (s.pending?hint('正在查询公共数据库…'):s.notes.length?
        '<section class="rw-panel ext-results"><div class="dataset-sections" role="group"'+
        ' aria-label="按数据库来源筛选">'+['全部','UniProtKB','NCBI Gene'].map(k=>
          '<button aria-pressed="'+(k===s.filter)+'" data-rw="extFilter" data-id="'+k+'">'+k+
          '</button>').join('')+'</div>'+hint(s.notes.join('　｜　'))+
        (rows.length?extRows(rows):hint('暂无匹配结果，可更换来源、关键词或编号。'))+'</section>':'');
  };
}
/* 只填，不搜 */
actions.extExample=q=>{
  extState.query=String(q||'');
  render();
  const input=document.querySelector('[data-ext-form] [name=query]');
  if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}
};


/* ── 12 外部数据库检索换成联网图标 ──────────────────────────
   external-search.js 里是 toolPaths.externaldb=toolPaths.database，
   两个检索工具共用同一个圆柱——图标的职责是「一眼分出这是哪个」，
   两个长一样等于没有图标。

   外部检索的关键差别不是「数据库」，是「要出网去别人家查」，
   所以换成地球：一个圆加一条经线一条纬线，15px 下也认得出。 */
if(typeof toolPaths!=='undefined'){
  toolPaths.externaldb='<circle cx="12" cy="12" r="8.2"/>'+
    '<path d="M3.8 12h16.4"/>'+
    '<path d="M12 3.8c2.1 2.3 3.3 5.2 3.3 8.2s-1.2 5.9-3.3 8.2c-2.1-2.3-3.3-5.2-3.3-8.2s1.2-5.9 3.3-8.2z"/>';
}

/* ── 13 快捷搜索：删掉每行重复的那句话 ──────────────────────
   MVP 的五个入口，副标题都是「侧栏入口」，五行一模一样；
   分组标题又每条都带「全部能力 · 」前缀。两处都是填位置，删掉。 */
if(typeof gsIndex==='function'){
  const skinPrevGsIndex=gsIndex;
  gsIndex=()=>skinPrevGsIndex().map(r=>r.sub==='侧栏入口'?{...r,sub:''}:r);
}
if(typeof gsSearch==='function'){
  const skinPrevGsSearch=gsSearch;
  gsSearch=q=>skinPrevGsSearch(q).map(r=>
    r.group?{...r,group:r.group.replace(/^全部能力\s*·\s*/,'')}:r);
}

/* ── 14 给卡片根写上类型，图表才知道自己属于哪条线 ───────────
   cardHTML 原来只写 data-card（实例 id），同一张卡里的条形、树、矩阵
   各自为政。补一个 data-ct=类型名，身份色就能从卡片根继承下去。 */
if(typeof cardHTML==='function'){
  const skinPrevCardHTML=cardHTML;
  cardHTML=c=>{
    const h=skinPrevCardHTML(c);
    if(!h||!c||!c.t)return h;
    return h.replace(/^(\s*<(?:section|div)\b)/,'$1 data-ct="'+String(c.t).replace(/"/g,'')+'"');
  };
}

}
