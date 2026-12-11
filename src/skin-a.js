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
  const model=det.querySelector('#askmdl')?.closest('.ctl-sel');
  if(!model)return;
  const wrap=document.createElement('span');
  wrap.className='skin-pick';
  wrap.append(model);
  det.replaceWith(wrap);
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
    if(b.querySelector('.group-custom-icon'))return;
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


/* ── 5 数据库页：三个「我的」页签合成「我的文件」，来源改成筛选器 ──
   原来是五个平级页签：个人收藏 · 文件导入 · 任务结果 · 公共数据集 · 综合检索。
   前三个说的是同一件事——都是「我这儿的文件」，只是来路不同。
   来路是文件的一个属性，不是三个不同的地方，所以它该是筛选条件，
   不该是三个互斥的页签：想看「我所有的 FASTA」时，旧结构要翻三遍。

   合成一个「我的文件」，下面放三个可叠加的来源筛选器（默认全开），
   列也统一成一套：名称 · 类别 · 格式 · 状态 · 来源。
   三段原本各有各的列（收藏有序列、结果有运行号），放不进同一张表的那些
   留在各自的详情里，列表只负责「找到它」。 */
const SKIN_DBKINDS=[['favorites','个人收藏'],['imports','文件导入'],['results','任务结果']];
const SKIN_DBF={favorites:true,imports:true,results:true};
const SKIN_DBNAME=Object.fromEntries(SKIN_DBKINDS);

/* 合并视图自己是一个「段」，这样 datasetViews / selectedDatasets /
   批量条 / 搜索框全都不用改——它们认的都是 DBT.section。 */
if(typeof datasetViews!=='undefined')datasetViews.all={query:'',ids:new Set()};

/* 合并后的表里，「状态」和「来源」原本带 <br>，一格两行，行高直接到 88px。
   列表的任务是让人扫一眼找到文件，不是把原文念完：收成一行，
   原文放进 title，鼠标停下来还看得到。 */
function skin1l(html){
  const raw=String(html==null?'':html);
  const plain=raw.replace(/<br\s*\/?>/gi,' · ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  if(!plain)return '—';
  return '<span class="ds-1l" title="'+esc(plain)+'">'+raw.replace(/<br\s*\/?>/gi,' · ')+'</span>';
}
function skinExt(name){
  const n=String(name||'');
  return n.includes('.')?n.split('.').pop().toUpperCase():'—';
}
if(typeof datasetRows==='function'){
  const skinPrevRows=datasetRows;
  datasetRows=function(key){
    if(key!=='all')return skinPrevRows.apply(this,arguments);
    const out=[];
    for(const [k,label] of SKIN_DBKINDS){
      if(!SKIN_DBF[k])continue;
      for(const r of skinPrevRows(k)){
        const c=r.cells;
        const name=document.createElement('template');
        name.innerHTML=c[0];
        const preview=k==='favorites'?btn('预览','libraryDetail',r.id,'link'):!r.tools?btn('预览','previewImportedFile',r.id,'link'):'';

        const 来源=k==='favorites'?c[3]:k==='imports'?c[3]:c[1];
        out.push(Object.assign({},r,{kind:k,
          tools:preview+r.tools,cells:[esc(name.content.textContent),esc(label),esc(skinExt(r.name)),skin1l(来源)],
          search:r.search+' '+label.toLowerCase()}));
      }
    }
    return out;
  };
}
if(typeof datasetTable==='function'){
  const skinPrevTable2=datasetTable;
  datasetTable=function(key){
    if(key!=='all')return skinPrevTable2.apply(this,arguments);
    const view=datasetViews.all,rows=datasetRows('all');
    const q=view.query.trim().toLowerCase();
    const visible=rows.filter(r=>r.search.includes(q));
    for(const id of view.ids)if(!rows.some(r=>r.id===id))view.ids.delete(id);
    const available=visible.filter(r=>!r.unavailable);
    const box='<input type="checkbox" aria-label="全选当前搜索结果" data-dataset-all '+
      (available.length&&available.every(r=>view.ids.has(r.id))?'checked':'')+'>';
    const bulk='<div class="rw-bulk'+(view.ids.size?'':' is-idle')+'"><span>已选 '+view.ids.size+' 项</span>'+
      [['批量引用到对话','datasetRefs'],['批量下载','datasetZip']]
      .map(([l,a])=>'<button class="rw-btn" data-rw="'+a+'" '+(view.ids.size?'':'disabled')+'>'+l+'</button>').join('')+'</div>';
    const none=Object.values(SKIN_DBF).every(v=>!v)
      ? hint('三个来源都关掉了，所以没有东西可列。打开上面任意一个来源。')
      : hint('没有匹配的文件。换个关键词，或者打开更多来源。');
    return bulk+(visible.length?table([box,'名称','类别','格式','来源','操作'],
      visible.map(r=>tr(['<input type="checkbox" data-dataset-id="'+esc(r.id)+'" aria-label="选择 '+esc(r.ref.name)+'" '+
        (r.unavailable?'disabled':view.ids.has(r.id)?'checked':'')+'>',...r.cells,
        '<span class="favorite-actions">'+btn('引用到对话','datasetRef',r.id,'link')+r.tools+
        btn('下载','datasetDownload',r.id,'link')+btn('删除','removeMyFile',r.kind+':'+r.id,'link is-danger')+'</span>']))):none);
  };
}
/* 筛选器只重画表身和这三颗按钮，不整页重绘——整页重绘会把搜索框的焦点弄丢 */
actions.dbKind=k=>{
  if(!(k in SKIN_DBF))return;
  SKIN_DBF[k]=!SKIN_DBF[k];
  const b=document.querySelector('[data-rw="dbKind"][data-id="'+k+'"]');
  if(b){b.classList.toggle('on',SKIN_DBF[k]);b.setAttribute('aria-pressed',String(SKIN_DBF[k]))}
  const body=document.querySelector('[data-dataset-body]');
  if(body)body.innerHTML=datasetTable('all');else go('data');
};
function skinMineFiles(){
  DBT.section='all';
  const view=datasetViews.all;
  const counts=Object.fromEntries(SKIN_DBKINDS.map(([k])=>{
    const on=SKIN_DBF[k];SKIN_DBF[k]=true;
    const n=datasetRows('all').filter(r=>r.kind===k).length;SKIN_DBF[k]=on;return [k,n];
  }));
  const chips='<div class="ds-kinds" role="group" aria-label="按来源筛选">'+
    SKIN_DBKINDS.map(([k,n])=>'<button type="button" class="ds-kind'+(SKIN_DBF[k]?' on':'')+
      '" aria-pressed="'+!!SKIN_DBF[k]+'" data-rw="dbKind" data-id="'+k+'">'+esc(n)+
      '<span class="num">'+counts[k]+'</span></button>').join('')+'</div>';
  return '<div class="ds-bar"><div class="rw-filters">'+chips+
    '<input type="search" data-dataset-search aria-label="搜索我的文件" placeholder="搜索名称、编号或来源" value="'+esc(view.query)+'">'+
    btn('导入文件','openFileImport')+'<input type="file" hidden multiple data-personal-import>'+
    '</div></div><div data-dataset-body data-ds-section="all">'+datasetTable('all')+'</div>';
}
const SKIN_DBTABS=[['external','综合检索'],['mine','我的文件'],['pub','公共数据集']];
actions.openImportedFiles=()=>{
  Object.assign(SKIN_DBF,{favorites:false,imports:true,results:false});
  datasetViews.all.query='';
  actions.dbPick('mine');
};
actions.dbPick=id=>{DBT.tab=String(id);go('data')};
if(typeof V!=='undefined'&&V.data){
  V.data=()=>{
    const tabs='<div class="db-tabs is-flat" role="tablist">'+SKIN_DBTABS.map(([k,n])=>
      '<button role="tab" aria-selected="'+(k===DBT.tab)+'" class="db-tab'+(k===DBT.tab?' on':'')+
      '" data-rw="dbPick" data-id="'+k+'">'+esc(n)+'</button>').join('')+'</div>';
    const body=DBT.tab==='pub'?ccList():DBT.tab==='external'?externalSearchPage():skinMineFiles();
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
    /* 走查量到：弹窗打开后焦点直接落在「删除」上，回车就删掉了，没有回头路。
       不可恢复的操作不该是回车的默认目标——焦点给「取消」，
       要删得自己走过去或者用鼠标点。 */
    document.querySelector('#dlg [value="cancel"]')?.focus();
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
    groups.get(toolTaxonomy.vcell?.category||'通用工具').push({key:'vcbench'});
    const card=t=>{
      if(t.key==='vcbench')return '<article class="rw-panel rw-tool-card" role="button" tabindex="0" data-rw="benchOpen" aria-label="虚拟细胞评测　查看详情"><span class="rw-tool-tile">'+toolIcon('vcell')+'</span><div><div class="rw-discipline">模型评测</div><h3><span class="tool-bilingual">虚拟细胞评测<small>VCBench</small></span></h3><p>比较扰动预测方法的泛化表现，评测已接入的模型。</p></div><footer class="rw-tool-foot">'+btn('新建评测任务','benchSubmit','','rw-btn-outline')+btn('查看详情','benchOpen','','tool-detail-button')+'</footer></article>';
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
        +' data-id="'+esc(t.key)+'">添加到对话</button>'+btn('查看详情','toolDetail',t.key,'tool-detail-button')+'</footer></article>';
    };
    const ordered=[...groups].sort(([a],[b])=>(parseInt(a,10)||Infinity)-(parseInt(b,10)||Infinity));
    /* 这一页只有 8 个工具、6 个分组，其中 5 个组各只有 1 个——
       按组做筛选芯片的话，筛选器比内容还多，点进去永远是一张卡。
       真正会发生的是「只记得它是干什么的，不记得叫什么」：
       所以只放一个搜索框，搜的范围是卡片上的全部文字
       （中文名、英文名、学科、用途说明），说明里被截断的那部分也能搜到。 */
    const bar='<div class="ds-bar"><div class="rw-filters">'
      +'<input type="search" data-tool-query aria-label="搜索工具"'
      +' placeholder="搜索工具名称或用途" value="'+esc(SKIN_TOOLQ)+'">'
      +'<span class="ds-count" data-tool-count aria-live="polite"></span>'
      +'</div></div>';
    return page(title('工具')+bar+'<div class="rw-tool-groups">'+ordered.map(([name,tools])=>{
      const heading=esc(toolTaxonomy[tools[0].key]?.group||name);
      return '<section '+(tools.some(t=>t.key==='vcbench')?'class="vc-tool-pair" ':'')+'aria-label="'+heading+'"><h2>'+heading+'</h2>'
        +'<div class="rw-tool-grid">'+tools.map(card).join('')+'</div></section>';
    }).join('')+'</div>'
    +'<p class="hint" data-tool-empty hidden></p>');
  };
  /* mvp-review.js 里是 V.shelf=toolShelf，按引用存的——
     只改函数名，路由还指着旧的那个。这一行才是真正换上去。 */
  if(typeof V!=='undefined')V.shelf=toolShelf;
}

/* 筛选直接在 DOM 上做，不重绘整页：重绘会把输入框的焦点和光标位置弄丢，
   而且这一页每张卡都是一次布局。 */
let SKIN_TOOLQ='';
function skinToolFilter(){
  const host=document.querySelector('#view .rw-tool-groups');
  if(!host)return;
  const q=SKIN_TOOLQ.trim().toLowerCase();
  let shown=0,total=0;
  host.querySelectorAll('section').forEach(sec=>{
    let any=false;
    sec.querySelectorAll('.rw-tool-card').forEach(c=>{
      total++;
      const hit=!q||c.textContent.toLowerCase().includes(q);
      c.hidden=!hit;
      if(hit){any=true;shown++}
    });
    sec.hidden=!any;
  });
  /* 条数只在筛的时候说：没筛的时候写「共 8 个」是填位置，数一眼就知道 */
  const count=document.querySelector('[data-tool-count]');
  if(count)count.textContent=q?('显示 '+shown+' / '+total+' 个'):'';
  const empty=document.querySelector('[data-tool-empty]');
  if(empty){
    empty.hidden=!(q&&!shown);
    if(!empty.hidden)empty.textContent='没有名称或用途里带「'+SKIN_TOOLQ.trim()+'」的工具。';
  }
}
document.addEventListener('input',e=>{
  if(!e.target.matches||!e.target.matches('[data-tool-query]'))return;
  SKIN_TOOLQ=e.target.value;
  skinToolFilter();
});
/* 离开这一页时把关键词清掉：下次进来应该看到全部工具，
   而不是上次搜剩下的那一张 */
if(typeof go==='function'){
  const skinPrevGo=go;
  go=function(route){
    if(route!=='shelf')SKIN_TOOLQ='';
    return skinPrevGo.apply(this,arguments);
  };
}
/* 整张卡可点：键盘也要能进去 */
document.addEventListener('keydown',e=>{
  const card=e.target.closest&&e.target.closest('.rw-tool-card[data-rw]');
  if(!card||e.target!==card)return;
  if(e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();card.click();
});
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
const SKIN_EXT_TRY=['人血红蛋白 α 链','P69905','HBA1','U49845.1','SRR390728'];
if(typeof externalSearchPage==='function'){
  externalSearchPage=function(){
    const s=extState,rows=s.rows.filter(r=>s.filter==='全部'||r.source===s.filter);
    const chips=SKIN_EXT_TRY.map(q=>
      '<button type="button" class="skin-try" data-rw="extExample" data-id="'+esc(q)+'">'+
      esc(q)+'</button>').join('');
    return '<section class="rw-panel ext-search"><h2>综合检索</h2>'+
      '<form data-ext-form class="rw-filters">'+
      '<input name="query" type="search" required maxlength="240" aria-label="公共数据库关键词"'+
      ' placeholder="输入名称、物种、条目编号或官方链接" value="'+esc(s.query)+'">'+
      '<button class="rw-btn primary">搜索</button></form>'+
      '<div class="skin-tries"><span class="skin-tries-l">试试</span>'+chips+'</div>'+
      hint('数据源：UniProtKB、NCBI Gene、ENA、NCBI SRA。')+
      '</section>'+
      (s.pending?hint('正在查询公共数据库…'):s.notes.length?
        '<section class="rw-panel ext-results"><div class="dataset-sections" role="group"'+
        ' aria-label="按数据库来源筛选">'+['全部',...extSources].map(k=>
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
actions.previewImportedFile=async id=>{
  const row=datasetRows('imports').find(r=>r.id===id);
  if(!row)return;
  const dialog=formDialog(row.name,'<pre style="white-space:pre-wrap;overflow-wrap:anywhere">正在读取文件…</pre>','关闭',()=>{});
  dialog.querySelector('[data-cancel]').hidden=true;
  const preview=dialog.querySelector('pre');
  try{
    const {blob}=await datasetFile(row);
    const text=await blob.slice(0,16000).text();
    preview.textContent=/[\u0000\uFFFD]/.test(text)?'二进制文件 · '+blob.size+' 字节':text+(blob.size>16000?'\n…':'');
  }catch{preview.textContent='无法读取此文件的内容。';}
};
function searchFileOpen(kind,row){
  DBT.tab='mine';SKIN_DBF[kind]=true;datasetViews.all.query=row.name;go('data');
  if(kind==='favorites')return actions.libraryDetail(row.id);
  if(kind==='results')return openOutput(row.r);
  if(row.id===virtualRef.id)return actions.tcellOpen();
  if(/\.(fa|faa|fna|fasta)$/i.test(row.name))return actions.openSequenceFile(row.id);
  const body=row.file?.body;
  const dialog=formDialog(row.name,body?'<pre style="white-space:pre-wrap">'+esc(String(body).slice(0,8000))+'</pre>':hint('此文件可在「我的文件」中查看或下载。'),'关闭',()=>{});
  dialog.querySelector('[data-cancel]').hidden=true;
}
const searchTime=value=>typeof value==='number'?value:Date.parse(value)||0;
const previousSearchIndex=gsIndex;
gsIndex=()=>{
  const rows=previousSearchIndex().map(r=>r.sub==='侧栏入口'?{...r,sub:''}:r);
  rows.push({kind:'功能',key:'quick-import',label:'导入文件',sub:'',hay:'导入文件 上传',open:()=>{
    DBT.tab='mine';SKIN_DBF.imports=true;datasetViews.all.query='';go('data');actions.openFileImport();
  }});
  for(const kind of ['imports','results','favorites']){
    for(const r of datasetRows(kind)){
      const at=searchTime(r.file?.at||r.r?.at||r.version?.at||runState.collection?.[r.id]?.at);
      rows.push({kind:'文件',key:'file:'+kind+':'+r.id,label:r.name,sub:datasetTabs[kind],hay:r.search,at,open:()=>searchFileOpen(kind,r)});
    }
  }
  return rows;
};
GS_ORDER.push('文件');
const previousSearch=gsSearch;
gsSearch=q=>{
  const filter=GS.category||'全部';
  if(q.trim())return previousSearch(q).filter(r=>filter==='全部'||r.kind===filter);
  const rows=gsIndex();
  const shortcuts=['f:chat','quick-import'].map(key=>({...rows.find(r=>r.key===key),group:'快捷操作'}));
  const chats=rows.filter(r=>r.kind==='对话').sort((a,b)=>searchTime(b.sub)-searchTime(a.sub)).slice(0,5).map(r=>({...r,group:'最近对话'}));
  const seen=new Set();
  const files=rows.filter(r=>r.kind==='文件').sort((a,b)=>b.at-a.at).filter(r=>{
    if(seen.has(r.label))return false;seen.add(r.label);return true;
  }).slice(0,5).map(r=>({...r,group:'最近文件'}));
  return [...shortcuts,...chats,...files].filter(r=>filter==='全部'||r.kind===filter);
};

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

/* ── 15 侧栏「最近」不再把分组里的对话再列一遍 ───────────────
   走查量到的：侧栏一共 27 个对话条目，其中 13 个出现了两次
   （分组里一次、「最近」里再一次），置顶那条出现三次。
   「分组」段 768px、「最近」段 468px，侧栏一半的长度是同一批名字。

   三段各管各的：置顶 = 钉住的，分组 = 已经归档好的，
   「最近」留给还没归组的那些，所以改名「未分组」并把已归组的滤掉。
   全都归好组时这一段整个消失，而不是留一个空壳。

   同时去掉这一段标题右边的放大镜：侧栏顶部的搜索框（⌘K）已经能搜对话，
   同一个能力不摆两个入口。 */
if(typeof researchHistoryList==='function'){
  const skinPrevHistoryList=researchHistoryList;
  researchHistoryList=function(){
    skinPrevHistoryList.apply(this,arguments);
    const host=document.querySelector('#mvSidebarHistory .history-list');
    if(!host)return;
    const before=host.querySelectorAll('.history-item').length;
    if(before){
      const filed=new Set();
      if(typeof chatGroups!=='undefined')
        (chatGroups||[]).forEach(g=>(g.members||[]).forEach(id=>filed.add(id)));
      (typeof SESSIONS!=='undefined'?SESSIONS:[]).forEach(s=>{if(s.pin)filed.add(s.id)});
      host.querySelectorAll('[data-history-open]').forEach(b=>{
        if(filed.has(b.dataset.historyOpen))b.closest('.history-item')?.remove();
      });
    }
    const left=host.querySelectorAll('.history-item').length;
    const head=host.parentElement&&host.parentElement.querySelector('.chat-history-head');
    if(head){
      const lbl=head.querySelector('.lbl');
      if(lbl&&lbl.textContent.trim()==='最近')lbl.textContent='未分组';
      head.querySelector('.history-search-trigger')?.remove();
      head.hidden=before>0&&left===0;
    }
    if(before>0&&left===0)host.innerHTML='';
  };
  if(typeof paintResearchHistory==='function')paintResearchHistory();
}

/* ── 16 这个构建不发站外文献请求 ────────────────────────────
   走查时控制台里一屏 CORS 报错：启动就往 api.crossref.org 发了五到八个请求。
   它们来自工作台的「课题相关发现」——而这个构建的侧栏只有五个入口，
   根本没有工作台，拿回来的结果没有任何地方显示。
   更要紧的是，请求里带的是订阅关键词（"五分期"、"Plasmodiophora brassicae"
   这类课题线索），在 file:// 和 localhost 下被 CORS 挡住只是吵，
   发到 https 的 Pages 上就是真的送出去了。
   既然这个构建没有消费方，就不发；精选文献照旧可用。 */
if(typeof wbLoadPapers==='function'){
  wbLoadPapers=async function(){
    if(typeof WB==='undefined')return;
    WB.papersBusy=false;WB.paperPending=false;WB.papersError='';
    if(typeof wbCurated==='function'&&typeof wbMergePapers==='function'){
      try{WB.papers=wbMergePapers(wbCurated());WB.papersSource='课题相关文献精选';}catch(e){}
    }
    if(typeof wbPapersPaint==='function'&&typeof S!=='undefined'&&S.route==='workbench')wbPapersPaint();
  };
}

/* ── 17 首页：场景只负责筛工具，不替你选工具 ────────────────
   走查量到的：刚进首页时「分子与序列」是选中的，但下面三个工具一个都没选，
   输入框里也没有工具；只要点一下任意一个场景，它就自动把该场景的第一个工具
   挂到输入框里。同一个画面，点之前点之后含义不一样——
   而且只是想看看「数据检索」里有什么，回头发消息就带上了数据库检索。

   场景那一排是筛选，工具那一排才是选择。所以切场景时不替用户做决定；
   原来选的工具若不在新场景里，就一起清掉，免得输入框挂着一个看不见的工具。 */
if(typeof actions!=='undefined'&&typeof startScenes!=='undefined'){
  actions.startScene=id=>{
    startScene=Number(id);
    const active=sceneTools.find(t=>S.useTools?.includes(t.name));
    if(active&&!startScenes[startScene].tools.includes(active.key))chooseSceneTool(null);
    else render();
  };
}

/* ── 18 一行里不摆四个动作 ──────────────────────────────────
   模型服务接入那张表的操作列有四个：测试 / 模型管理 / 编辑 / 删除，
   而且后两个对内置系列永远是禁用的——表里只有一行，于是永远挂着
   两颗点不动的按钮。设计规范里写的是「超过三个收进菜单」。

   把多出来的移进一个 ··· 里，不是重做按钮：直接搬 DOM 节点，
   原来的事件、disabled 和 title（「内置系列不可编辑」）都跟着走。 */
function skinFoldActs(){
  document.querySelectorAll('#view .acts').forEach(acts=>{
    if(acts.querySelector('.skin-more'))return;
    const btns=[...acts.children].filter(e=>e.tagName==='BUTTON'||e.tagName==='A');
    if(btns.length<=3)return;
    const d=document.createElement('details');
    d.className='skin-more';
    d.innerHTML='<summary aria-label="更多操作" title="更多操作">···</summary><div class="skin-more-list"></div>';
    const list=d.querySelector('.skin-more-list');
    btns.slice(2).forEach(b=>list.appendChild(b));
    acts.appendChild(d);
  });
}
if(typeof render==='function'){
  const skinPrevRender=render;
  render=function(){const r=skinPrevRender.apply(this,arguments);try{skinFoldActs()}catch(e){}return r};
}
/* 点别处就收起来 */
document.addEventListener('click',e=>{
  document.querySelectorAll('details.skin-more[open]').forEach(d=>{
    if(!d.contains(e.target))d.open=false;});
});

}
/* Results and built-in examples may also belong to a task or conversation.
   Keep those records when removing a file from the personal library. */
const allFileReferences=databaseReferenceRows;
databaseReferenceRows=function(){
  const removed=runState.removedFiles||{};
  return allFileReferences().filter(({category,ref})=>{
    if(category===datasetTabs.results)return !removed.results?.includes(ref.id);
    if(category===datasetTabs.imports)return !removed.imports?.includes(ref.id);
    return true;
  });
};
actions.removeMyFile=key=>{
  const cut=key.indexOf(':'),kind=key.slice(0,cut),id=key.slice(cut+1);
  const file=datasetRows(kind).find(r=>r.id===id);
  if(!file)return;
  confirmRemoval('从我的文件中删除「'+file.ref.name+'」？',()=>{
    const removed=runState.removedFiles||={};
    const rememberRemoval=()=>{
      const ids=removed[kind]||=[];
      if(!ids.includes(id))ids.push(id);
    };
    if(kind==='favorites'){
      delete runState.collection[id];
      rememberRemoval();
    }else if(kind==='imports'){
      const stored=runState.imports?.find(f=>f.id===id);
      if(!stored||id.startsWith('chat-upload:'))rememberRemoval();
      if(stored)runState.imports=runState.imports.filter(f=>f.id!==id);
    }else rememberRemoval();
    for(const view of Object.values(datasetViews))view.ids.delete(id);
    save();render();toast('已删除文件');
  });
};
