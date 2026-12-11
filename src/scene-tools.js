const sceneTools=[
  {key:'protein',zh:'蛋白质理解与设计',en:'Protein Analysis & Design',name:'蛋白质理解与设计',scene:'蛋白质',summary:'查看蛋白质功能解读，比较候选方案和已有实验记录。'},
  {key:'darkvirome',zh:'病毒暗物质挖掘',en:'NexoMiner',name:'NexoMiner',scene:'病毒暗物质',summary:'按样本查阅已有研究报告、注释和证据来源。'},
  {key:'vcell',zh:'虚拟细胞',en:'Virtual Cell',name:'虚拟细胞',scene:'虚拟细胞',summary:'比较细胞扰动响应、模型评测成绩与基线结果。'},
  {key:'resist',zh:'基因序列分析',en:'CENO',name:'CENO',scene:'基因序列分析',summary:'查看作物候选变异的评分，关联基因注释与表型记录。'},
  {key:'sleep',zh:'脑机理分析',en:'SeekBrain',name:'SeekBrain',scene:'脑机理',summary:'结合神经活动和行为记录，整理统计结果与证据图。'},
  {key:'lit',zh:'文献检索',en:'Literature Search',name:'文献检索',summary:'围绕研究问题查找相关文献，并查看引用出处。'},
  {key:'database',zh:'数据库检索',en:'Database Search',name:'数据库检索',summary:'按关键词查找我的数据集和公共数据库目录中的记录。'}
];
S.useTools=(S.useTools||[]).filter(name=>!['证据链检索','eviden','Evidence Search'].includes(name));
function resolveSceneTool(value){
  if(typeof value==='object'&&value?.zh)return value;
  return sceneTools.find(t=>t.name===value||t.key===value||t.zh===value||t.en===value);
}
function toolDisplayName(value){
  const t=resolveSceneTool(value);
  return t?t.zh:(value?.name||value);
}
function toolNameMarkup(value){return esc(toolDisplayName(value)||'');}
function catalogToolName(value){
  const t=resolveSceneTool(value);
  return t?'<span class="tool-bilingual">'+esc(t.zh)+'<small>（'+esc(t.en)+'）</small></span>':esc(value?.name||value||'');
}
// 学科归属用于目录展示，对话中的场景路由仍使用工具 key。
const toolTaxonomy={
  protein:{
    group:'生物工程',category:'8. 生物工程与生物制造',path:['蛋白质与酶工程'],
    cross:['1. 分子与细胞生物学 → 生物化学与结构生物学'],
    reason:'同一工具覆盖功能解读、按需求设计和已有蛋白改造，整体归入蛋白质工程。单独看功能解读，也涉及生物化学与结构生物学。'
  },
  sleep:{
    group:'神经与行为科学',category:'3. 生理学、神经科学与行为',path:['神经科学'],label:'脑机理（SeekBrain）',
    cross:['3. 行为与认知科学','9. 生物统计与实验设计'],
    reason:'研究神经活动、脑区或神经环路与行为的关系，并通过统计分析检验这些关系。'
  },
  resist:{
    group:'遗传与基因组学',category:'2. 遗传学、基因组学与发育生物学',path:['基因组学与表观遗传学','功能基因组学'],label:'抗病基因簇（CENO）',
    cross:['9. 生物信息学与计算生物学','7. 作物科学（面向作物抗病育种时）'],
    reason:'CENO 分析 DNA 序列和变异效应。按当前能力归入功能基因组学；按作物抗病育种的应用场景建目录时，可归入作物科学。'
  },
  darkvirome:{
    group:'微生物与病毒学',category:'4. 微生物学、病毒学与免疫学',path:['病毒学'],label:'病毒暗物质挖掘（NexoMiner）',
    cross:['5. 分类与系统发育','9. 生物信息学与计算生物学'],
    reason:'研究对象是病毒，研究报告包含候选序列及其注释、评分和分类信息。'
  },
  vcell:{
    group:'计算与组学',category:'9. 计算、组学与实验方法',path:['系统生物学与生物物理学'],
    cross:['1. 分子与细胞生物学 → 细胞生物学'],
    reason:'用模型预测细胞对扰动的响应，并用留出数据评测预测效果，核心任务属于系统生物学建模。'
  }
};
const toolPaths={
  auto:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15v5m-2.5-2.5h5"/>',
  settings:'<path d="M4 7h5m4 0h7M4 17h9m4 0h3"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  protein:'<path d="M6 17c0-5 10-4 10-9 0-4-7-4-7 0s10 6 10 10c0 3-5 4-7 1"/><circle cx="6" cy="18" r="2"/>',
  darkvirome:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M7 11l2-3 2 3 2-2"/>',
  vcell:'<path d="M20 11c1 5-2 9-7 9s-10-2-10-7S8 3 12 3s7 3 8 8z"/><circle cx="12" cy="12" r="3"/>',
  resist:'<path d="M6 3c0 7 12 11 12 18M18 3c0 7-12 11-12 18M7 5h10M9 8h6M9 16h6M7 19h10"/>',
  sleep:'<path d="M10 5C8 2 5 4 5 7c-3 1-3 5-1 7-1 4 3 7 6 4m4-13c2-3 5-1 5 2 3 1 3 5 1 7 1 4-3 7-6 4M10 5v13m4-13v13M2 12h4l2-3m14 3h-4l-2 3"/>',
  lit:'<path d="M3 5c4-1 6-1 9 1 3-2 5-2 9-1v13c-4-1-6-1-9 1-3-2-5-2-9-1zM12 6v13"/>',
  database:'<ellipse cx="10" cy="5" rx="7" ry="2.5"/><path d="M3 5v10c0 1.5 3 2.5 6 2.5M17 5v3M3 10c0 1.5 3.2 2.5 7 2.5"/><circle cx="16" cy="15" r="3.5"/><path d="m18.5 17.5 3 3"/>',
  model:'<path d="m12 3 8 4.5v9l-8 4.5-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  down:'<path d="m6 9 6 6 6-6"/>'
};
function toolIcon(key){
  return '<svg class="rw-tool-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+toolPaths[key]+'</svg>';
}
function chooseSceneTool(key){
  const tool=sceneTools.find(t=>t.key===key);
  S.useTools=(S.useTools||[]).filter(name=>!sceneTools.some(t=>t.name===name));
  if(tool)S.useTools.push(tool.name);
  MV_EXPERT=tool?.scene?tool.key:null;
  if(S.route==='chat')render();else go('chat');
  document.getElementById('ask')?.focus();
}
function scenePicker(){
  const active=sceneTools.find(t=>S.useTools?.includes(t.name))?.key||'auto';
  const chips=(S.useTools||[]).map(name=>{
    const label=esc(name);
    return '<span class="rw-chosen-tool"><span class="rw-tool-name" title="'+esc(toolDisplayName(name))+'">'+toolNameMarkup(name)+'</span>'+
      '<button type="button" data-rmtool="'+label+'" aria-label="移除 '+label+'" title="移除工具">'+
      '<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 4 8 8m0-8-8 8"/></svg></button></span>';
  }).join('');
  const rows=[{key:'auto',name:'自动分配'},...sceneTools].map(t=>
    '<button type="button" data-rw="chooseTool" data-id="'+t.key+'" aria-pressed="'+(active===t.key)+'">'+toolIcon(t.key)+'<span>'+toolNameMarkup(t)+'</span></button>').join('');
  return '<span class="rw-picker"><button type="button" class="rw-picker-toggle" aria-controls="rw-tool-choices" aria-expanded="false" aria-label="工具设置">'+toolIcon('settings')+'</button>'+
    '<span popover="manual" id="rw-tool-choices" role="group" aria-label="工具设置">'+rows+'</span></span>'+
    (chips?'<span class="rw-chosen-tools">'+chips+'</span>':'');
}
function installScenePicker(){
  let timer;
  function open(button,focus){
    const panel=button.nextElementSibling;
    if(!panel.matches(':popover-open'))panel.showPopover();
    const rect=button.getBoundingClientRect(),h=panel.offsetHeight;
    const top=rect.bottom+h+6<=innerHeight-8?rect.bottom+5:Math.max(8,rect.top-h-5);
    panel.style.top=top+'px';panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-panel.offsetWidth-8))+'px';
    button.setAttribute('aria-expanded','true');
    panel.ontoggle=()=>button.setAttribute('aria-expanded',String(panel.matches(':popover-open')));
    if(focus)panel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||!e.target.closest('.rw-picker'))return;
    clearTimeout(timer);
    const button=e.target.closest('.rw-picker-toggle');
    if(button)open(button,false);
  });
  document.addEventListener('pointerout',e=>{
    const picker=e.target.closest('.rw-picker');
    if(!picker||picker.contains(e.relatedTarget))return;
    const panel=picker.querySelector('[popover]');
    timer=setTimeout(()=>{if(panel.matches(':popover-open')&&!panel.contains(document.activeElement))panel.hidePopover();},220);
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('.rw-picker-toggle');
    if(button)open(button,true);
  });
  function dismissOutside(e){
    if(!e.target.closest?.('.rw-picker'))document.querySelector('#rw-tool-choices:popover-open')?.hidePopover();
  }
  document.addEventListener('pointerdown',dismissOutside,true);
  document.addEventListener('focusin',dismissOutside);
  document.addEventListener('scroll',e=>{
    const panel=document.querySelector('#rw-tool-choices:popover-open');
    if(panel&&!panel.contains(e.target))open(panel.previousElementSibling,false);
  },true);
  window.addEventListener('resize',()=>document.querySelector('#rw-tool-choices:popover-open')?.hidePopover());
  document.addEventListener('keydown',e=>{
    const panel=document.querySelector('#rw-tool-choices:popover-open');
    if(!panel)return;
    if(e.key==='Escape'){
      const focused=panel.contains(document.activeElement);
      e.preventDefault();panel.hidePopover();if(focused)panel.previousElementSibling.focus();return;
    }
    if(!panel.contains(e.target))return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();const rows=[...panel.querySelectorAll('button')];
      rows[(rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();
    }
  });
}
installScenePicker();
function toolShelf(){
  const groups=new Map();
  for(const tool of sceneTools){
    const name=toolTaxonomy[tool.key]?.category||'通用工具';
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(tool);
  }
  const card=t=>{
    const tax=toolTaxonomy[t.key];
    return '<article class="rw-panel rw-tool-card"><span class="rw-tool-tile">'+toolIcon(t.key)+'</span><div>'+
      (tax?'<div class="rw-discipline">'+esc(tax.path.at(-1))+'</div>':'')+
      '<h3><button class="tool-detail-title" data-rw="toolDetail" data-id="'+t.key+'">'+catalogToolName(t)+'</button></h3><p>'+esc(t.summary)+'</p>'+
      btn('查看详情','toolDetail',t.key,'link')+btn('添加到对话','chooseTool',t.key,'link')+(t.key==='vcell'?btn('扰动预测评测榜单','benchOpen','','link'):'')+'</div></article>';
  };
  const ordered=[...groups].sort(([a],[b])=>(parseInt(a,10)||Infinity)-(parseInt(b,10)||Infinity));
  return page(title('工具')+'<div class="rw-tool-groups">'+ordered.map(([name,tools])=>{
    const heading=esc(toolTaxonomy[tools[0].key]?.group||name);
    return '<section aria-label="'+heading+'"><h2>'+heading+'</h2><div class="rw-tool-grid">'+tools.map(card).join('')+'</div></section>';
  }).join('')+'</div>');
}

window.replyToolLabels=function(message){
  const steps=(message.cot?.steps||[]).filter(step=>step.k==='tool'&&step.st==='ok');
  const names=new Set([...(message.usedTools||[]),...steps.map(step=>step.n)].map(toolDisplayName).filter(Boolean));
  // Older saved replies can identify their tool only through the output card.
  for(const card of message.cards||[]){
    if(card.t==='proteinReply'||card.t==='miniDesign')names.add(toolDisplayName('protein'));
    if(card.t==='dnaContinuation')names.add(toolDisplayName('resist'));
    if(card.t==='reviewRun'){
      const run=getRun(card.run);
      if(run?.largeFasta)names.add(toolDisplayName(run.tool||'resist'));
    }
  }
  if(!names.size)return '';
  const tags=Array.from(names,name=>{
    const key=resolveSceneTool(name)?.key||(name==='文件检索'?'database':'auto');
    return '<span class="reply-tool-tag" aria-label="使用的工具：'+esc(name)+'">'+toolIcon(key)+esc(name)+'</span>';
  });
  return '<div class="reply-tool-labels">'+tags.join('')+'</div>';
};

const exampleTraceSteps={
  'example-hemoglobin':['解析 UniProt 链接|从链接提取 P69905，定位人血红蛋白 α 亚基条目。','读取功能注释|核对蛋白名称、血红素结合与氧运输注释。','整理功能解读|分别说明单条 α 链和完整血红蛋白的作用。'],
  'example-pasted-protein':['读取粘贴序列|清理空白并确认氨基酸序列边界。','比对参考条目|与人血红蛋白 α 链记录核对，保留序列匹配依据。','整理注释|结合匹配结果解释氧结合功能。'],
  'example-linker':['整理设计要求|从提问提取长度、用途和交付格式。','读取候选结果|核对示例候选的序列长度与组成。','整理交付文件|将候选记录与对应的 FASTA 文件关联。'],
  'example-continuation':['读取输入片段|校验粘贴序列的字符与长度。','读取续写结果|区分原始输入和示例返回的 100 bp。','生成 FASTA|核对输出记录和下载文件。'],
  'example-batch-score':['核对批量输入|读取三个 FASTA 文件的名称和大小，合计 518 MB。','提交评分任务|为每个文件建立评分条目并加入同一任务。','返回执行进度|关联任务详情，显示已提交文件的处理状态。'],
  'example-completed-fasta':['读取任务产物|核对三个文件的完成状态和评分记录。','汇总评分|按材料对齐各项评分与总分。','生成结果排名|按总分降序排列，关联原始文件和任务记录。'],
  'example-virtual-cell-drug':['读取对照数据|从数据库引用的 H5AD 读取表达矩阵和细胞亚型。','执行扰动预测|将药物 A1 作为预测条件，生成 256 个细胞的预测表达谱。','比较组内表达|在相同尺度上统计 IL7R 平均表达和各表达区间的占比。','写出预测文件|返回 H5AD，关联矩阵预览及细胞分布图。'],
  'example-external-database':['解析检索对象|提取人、血红蛋白及 α 链三个限定条件。','匹配数据库记录|分别核对蛋白条目和相关基因条目的标识。','整理来源|按记录类型汇总命中结果并保留原始链接。'],
  'example-weekly-literature':['确认检索范围|记录单细胞多组学、空间定位和肿瘤免疫微环境，排除纯算法评测。','登记每周计划|采用北京时间每周一 09:00，首期回看七天。','整理首期周报|按示例摘要快照核对日期和历史收录情况，标明来源覆盖限制。']
};
window.exampleProcess=function(message,thread){
  if(!message.cot){
    const id=Object.keys(exampleTraceSteps).find(key=>CONV[key]===thread);
    if(!id)return '';
    const index=thread.indexOf(message);
    const clarification=id==='example-weekly-literature'&&index===1;
    if(!clarification&&!message.usedTools?.length)return '';
    const lines=clarification?['检查检索模板|核心主题、重点关注和排除项仍含占位符。','请求补充范围|等待用户确认主题和运行时间。']:exampleTraceSteps[id];
    message.cot={t:'cot',id:uid('cot'),open:true,steps:lines.map((line,i)=>{
      const [n,d]=line.split('|');return {k:i===0?'ctx':i===lines.length-1?'out':'exec',n,d};
    })};
  }
  return cardHTML(message.cot);
};
