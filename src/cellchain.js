const ccPaper='https://arxiv.org/abs/2610.16346v2';
const ccCatalog=[
  {key:'gene',name:'基因依赖性判断',cases:240,instances:960,options:['强依赖','中等依赖','弱依赖或无依赖'],desc:'结合基因功能、通路和扰动后的转录响应，判断细胞对目标基因的依赖程度。',source:'Replogle Perturb-seq、UniProtKB、Reactome；参考答案来自 DepMap。',rule:'比较预测类别与保留的 DepMap 依赖性类别。',conditions:['功能注释','功能注释与转录响应'],samples:[
    ['匿名细胞模型对基因 G1 的依赖程度属于哪一类？','G1 与细胞周期调控有关。','扰动后，多项细胞周期相关转录特征下降。','强依赖'],
    ['匿名细胞模型对基因 G2 的依赖程度属于哪一类？','G2 参与一种代谢过程。','扰动后，同一过程出现补偿性转录响应。','弱依赖或无依赖']]},
  {key:'axis',name:'细胞因子轴识别',cases:110,instances:440,options:['轴 A','轴 B','轴 C','轴 D'],desc:'读取刺激后的细胞转录响应，结合过程注释和细胞背景，从四个候选轴中识别刺激来源。',source:'PBMC Parse10M；参考答案由实验刺激记录映射至配体–受体轴。',rule:'预测轴与实验记录对应的轴一致时得分。',conditions:['转录响应','转录响应与过程注释'],samples:[
    ['哪条候选轴最符合样本 C1 的响应？','匿名响应特征 R1 上升，R2 下降。','候选轴 C 的参考过程注释覆盖 R1 和 R2。','轴 C'],
    ['哪条候选轴最符合样本 C2 的响应？','匿名响应特征 R3 和 R4 同时升高。','候选轴 B 关联的过程包含 R3 和 R4。','轴 B']]},
  {key:'drug',name:'药物敏感性比较',cases:240,instances:960,options:['模型 A','模型 B'],desc:'在同一化合物下比较两个细胞模型，观察转录证据与参考药物响应历史如何影响敏感性判断。',source:'Tahoe-100M、PRISM；参考答案来自保留的药物响应 AUC。',rule:'选择参考 AUC 较低的模型。论文交换候选顺序，先对同一案例的两次判断取平均。',conditions:['转录响应','转录响应与匹配参考历史'],samples:[
    ['对于化合物 D1，哪个细胞模型更敏感？','模型 A 的转录变化幅度大于模型 B。','开发集参考化合物中，模型 B 的敏感反应更常见。','模型 B'],
    ['对于化合物 D2，哪个细胞模型更敏感？','两个模型的转录变化幅度接近。','开发集参考历史中，模型 A 多次出现敏感反应。','模型 A']]}
];
const ccView={key:'gene',index:0};
const ccDataset=()=>ccCatalog.find(d=>d.key===ccView.key);
function ccRecords(d){
  return d.samples.flatMap(([question,base,extra,answer],i)=>d.conditions.map((condition,j)=>({
    case_id:'demo-'+d.key+'-'+(i+1),task:d.name,version:'demo-1',condition,question,options:d.options,
    evidence:(j?[base,extra]:[base]).map(text=>({text,source:'原型自编示例'})),reference_answer:answer,scoring:d.rule
  })));
}
function ccList(){
  return '<section class="cc-public"><h2>评测集</h2>'+
    '<div class="cc-grid">'+ccCatalog.map(d=>'<article class="cc-card"><span class="cc-family">CellChain</span><h3>'+btn(d.name,'ccOpen',d.key,'link')+'</h3><p>'+esc(d.desc)+'</p><small>'+d.cases+' 个案例 · '+d.instances+' 个证据条件实例</small><footer>'+btn('查看详情','ccOpen',d.key)+btn('下载','ccDownload',d.key,'link')+'</footer></article>').join('')+'</div></section>';
}
function ccDetail(){
  const d=ccDataset(),pair=ccRecords(d).slice(2*ccView.index,2*ccView.index+2),s=pair[0];
  return page(btn('‹ 返回公共数据集','ccBack','','back')+title(d.name,'CellChain · 虚拟细胞')+
    '<section class="rw-panel"><p>'+esc(d.desc)+'</p><dl><dt>论文规模</dt><dd>'+d.cases+' 个案例 × 4 种证据条件，共 '+d.instances+' 个实例</dd><dt>数据来源</dt><dd>'+d.source+'</dd><dt>评分方式</dt><dd>'+d.rule+'</dd><dt>文献</dt><dd><a target="_blank" rel="noopener" href="'+ccPaper+'">CellChain · arXiv:2610.16346v2 · 表 2</a></dd></dl></section>'+
    '<h2>抽样预览</h2>'+hint('自编配对样例 · demo-1 · 2 个案例，每个案例展示 2 种证据条件。正式数据文件与许可待项目方提供。')+
    '<section class="rw-panel"><div class="cell-controls">'+d.samples.map((_,i)=>btn('案例 '+(i+1),'ccSample',String(i),i===ccView.index?'active':'')).join('')+short(s.case_id)+'</div><h3>'+esc(s.question)+'</h3>'+hint(s.options.map((v,i)=>String.fromCharCode(65+i)+'. '+v).join('　'))+
    table(['证据条件','模型可见证据'],pair.map(r=>tr([esc(r.condition),r.evidence.map(e=>esc(e.text)).join('<br>')])))+
    '<details><summary>查看参考答案与评分说明</summary><p>'+esc(s.reference_answer)+' · '+esc(s.scoring)+'</p></details></section><footer class="rw-actions">'+btn('下载','ccDownload',d.key,'primary')+btn('引用样例到对话','ccRef',d.key)+'</footer>');
}
actions.ccOpen=key=>{ccView.key=key;ccView.index=0;sessionStorage.setItem('cc-subset',key);go('ccdetail');};
if(ccCatalog.some(d=>d.key===sessionStorage.getItem('cc-subset')))ccView.key=sessionStorage.getItem('cc-subset');
actions.ccBack=()=>{DBT.tab='pub';go('data');};
actions.ccSample=index=>{ccView.index=Number(index);render();};
function ccFile(key){return ccRecords(ccCatalog.find(d=>d.key===key)).map(r=>JSON.stringify(r)).join('\n')+'\n';}
actions.ccDownload=key=>{
  const d=ccCatalog.find(item=>item.key===key);
  formDialog('下载 · '+d.name,hint('完整评测集（'+d.cases+' 个案例）等待项目方提供正式发布包。当前可获取原型预览文件，包含 2 个案例、4 条 JSONL 记录。'),'下载预览文件',()=>ccPreviewDownload(key));
};
const ccPreviewDownload=key=>downloadDatasetBlob(new Blob([ccFile(key)],{type:'application/x-ndjson;charset=utf-8'}),'CellChain-'+key+'-demo-1.jsonl');
actions.ccRef=key=>addRef({id:'CellChain/'+key+'/demo-1',version:'demo-1',name:'CellChain · '+ccCatalog.find(d=>d.key===key).name+'样例',body:ccFile(key)});
V.ccdetail=ccDetail;NAV_PARENT.ccdetail='data';NAVNAME.ccdetail='数据集详情';NAV_ROUTE.ccdetail=1;
