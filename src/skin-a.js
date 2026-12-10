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

}
