// Figure 5 and the authors' core-mean-ranks.csv. Store the unrounded values for sorting.
const vcRankSource='https://github.com/maoxinjie/VCBench-demo/blob/main/assets/results/core-mean-ranks.csv';
const vcTasks=[
  ['细胞系留出','Context','测试训练时未见的细胞系'],
  ['供体留出','Patient','测试训练时未见的供体'],
  ['遗传扰动留出','Genetic','测试训练时未见的遗传扰动'],
  ['化学扰动留出','Chemical','测试训练时未见的化学扰动']
];
const vcRanks=[
  ['Decoder Only',6.444444444444444,4,3.5416666666666665,4.958333333333333],
  ['GenePert',5.333333333333333,7.25,5.375,6.583333333333334],
  ['Linear Additive',3.944444444444444,2.5,5.458333333333333,7.541666666666666],
  ['Latent Additive',6.055555555555556,5.333333333333333,3.2916666666666665,1.75],
  ['CPA',2.9444444444444446,3.8333333333333335,4.666666666666666,4.125],
  ['BioLORD',2.777777777777778,5,5.125,3.6666666666666665],
  ['PRNet',5.055555555555555,6.416666666666667,6.208333333333333,4.291666666666667],
  ['scLambda',4,5.166666666666667,5.25,4.041666666666667],
  ['SAMS-VAE',8.444444444444445,5.5,6.083333333333334,8.041666666666668]
];
const vcBaseline=[0,2,3];
const vcMetrics=[
  ['Response MSE','响应均方误差','↓'],['Response MAE','响应平均绝对误差','↓'],['PDCorr','响应的 Pearson 相关系数','↑']
];
let vcTask=0;
function vcBoard(){
  const task=vcTasks[vcTask], col=vcTask+1;
  const sorted=[...vcRanks].sort((a,b)=>a[col]-b[col]);
  const tabs=vcTasks.map(([name],i)=>'<button role="tab" aria-selected="'+(i===vcTask)+'" data-rw="benchTask" data-id="'+i+'">'+name+'</button>').join('');
  return page(btn('‹ 返回专家工具','benchShelf','','back')+
    title('虚拟细胞评测','VCBench · 扰动预测与分布外泛化评测',btn('新建评测任务','benchSubmit','','primary'))+
    '<section class="rw-panel"><h2>工具概述</h2><p>用于比较不同方法在留出条件下的扰动预测表现。切换任务可查看公开基准排名，点击方法旁的「对比基线」可查看名次差异。</p><p>新建评测时选择评测任务、已接入模型及指标。提交后可在批量任务中查看运行状态、各项指标和评测报告。</p></section>'+
    '<div class="dataset-sections" role="tablist" aria-label="评测任务">'+tabs+'</div>'+
    '<section class="rw-panel"><h2>'+task[0]+'</h2><p>'+task[2]+'。按六项核心指标的平均名次升序排列，越接近 1 越好。</p>'+
    table(['排名','方法','类别','平均名次 ↓','操作'],sorted.map((r,i)=>tr([i+1,r[0],vcBaseline.includes(vcRanks.indexOf(r))?'基线':'预测模型',r[col].toFixed(3),btn('对比基线','benchCompare',String(vcRanks.indexOf(r)),'link')])))+
    '<details><summary>成绩来源与计算方法</summary><p>在各留出设置内先对三个随机种子的指标取均值，再对九个方法排名。各核心指标和设置等权，排除随机划分。名次差不代表统计显著性。</p><a href="https://arxiv.org/html/2604.27646v2" target="_blank" rel="noopener">VCBench 论文</a> · <a href="'+vcRankSource+'" target="_blank" rel="noopener">作者发布的成绩表</a></details></section>');
}
actions.benchShelf=()=>go('shelf');
actions.benchOpen=()=>go('vcbench');
actions.benchTask=id=>{vcTask=Number(id);render();};
V.vcbench=vcBoard;NAV_ROUTE.vcbench=1;NAV_PARENT.vcbench='shelf';NAVNAME.vcbench='虚拟细胞评测';
actions.benchCompare=id=>{
  const row=vcRanks[Number(id)],col=vcTask+1;
  const body='<p>'+vcTasks[vcTask][0]+' · '+row[0]+' 平均名次 <b>'+row[col].toFixed(3)+'</b></p>'+
    table(['对照基线','基线平均名次','相对基线'],vcBaseline.map(i=>{
      const base=vcRanks[i],gap=base[col]-row[col];
      return tr([base[0],base[col].toFixed(3),gap===0?'相同':(gap>0?'领先 ':'落后 ')+Math.abs(gap).toFixed(3)+' 名']);
    }));
  const d=formDialog(row[0]+' · 基线对比',body,'关闭',()=>{});d.querySelector('[data-cancel]').hidden=true;
};
actions.benchSubmit=()=>{
  const models=msPairs();
  const options=models.map((m,i)=>'<label class="vc-model-option"><input type="checkbox" data-bench-model name="model'+i+'"> '+esc(m.label)+'</label>').join('');
  const checks=vcMetrics.map(([key,label,dir],i)=>'<label style="display:block;margin:10px 0"><input type="checkbox" name="metric'+i+'" checked> '+key+' '+dir+' · '+label+'</label>').join('');
  const dialog=formDialog('新建评测任务',field('评测任务名称','<input name="name" required maxlength="80" placeholder="输入评测任务名称">')+
    field('评测场景','<select name="task">'+vcTasks.map(([name],i)=>'<option value="'+i+'" '+(i===vcTask?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>')+
    '<fieldset class="vc-model-options"><legend>评测模型（可多选）</legend>'+options+'</fieldset>'+
    '<fieldset><legend>评测指标</legend>'+checks+'</fieldset>'+hint('本地演示使用固定样例预测计算指标。模型名称来自接入列表，原型不会调用外部服务。'),'提交',v=>{
      const task=Number(v.task),selected=models.filter((_,i)=>v['model'+i]),metrics=vcMetrics.filter((_,i)=>v['metric'+i]);
      if(!v.name.trim()||!selected.length||!metrics.length)return;
      const r=record({name:v.name.trim(),source:'批量执行',batch:uid('BATCH'),state:'排队中',scope:vcTasks[task][0],entries:selected.flatMap(m=>metrics.map(([name])=>({name,model:m.label,status:'等待',version:'演示 v1'})))});
      r.vcBench={models:selected.map(m=>m.label),task,version:'演示响应向量 v1'};
      save();showRun(r.id);
    });
  const submit=dialog.querySelector('button.primary');
  function validate(){submit.disabled=!dialog.querySelector('[name=name]').value.trim()||!dialog.querySelector('[data-bench-model]:checked')||!dialog.querySelector('[name^=metric]:checked');}
  dialog.addEventListener('input',validate);validate();
  if(!models.length)dialog.querySelector('fieldset').insertAdjacentHTML('beforebegin',hint('接入列表为空，请先在模型接入中配置模型。'));
};
// Synthetic response vectors provide a reproducible demonstration, independent of the selected endpoint.
function vcDemoScore(metric,task){
  const target=[-1,0.5,1.2,0.3],pred=[-0.7,0.6,1.1-task*0.08,0.5];
  const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
  const delta=pred.map((p,i)=>p-target[i]);
  if(metric==='Response MSE')return mean(delta.map(x=>x*x));
  if(metric==='Response MAE')return mean(delta.map(Math.abs));
  const a=pred.map(x=>x-mean(pred)),b=target.map(x=>x-mean(target));
  return mean(a.map((x,i)=>x*b[i]))/Math.sqrt(mean(a.map(x=>x*x))*mean(b.map(x=>x*x)));
}
function advanceVcBench(r){
  if(!['排队中','运行中'].includes(r.state))return false;
  const elapsed=Math.floor((Date.now()-r.at)/1200);
  if(elapsed<1)return false;
  const previous=r.state+count(r,'完成');
  r.entries.forEach((e,i)=>{
    e.status=elapsed>i+1?'完成':elapsed===i+1?'运行中':'等待';
    if(e.status==='完成')e.score=vcDemoScore(e.name,r.vcBench.task);
  });
  r.state=r.entries.every(e=>e.status==='完成')?'已完成':'运行中';
  if(r.state==='已完成')r.artifact={file:r.id+'-评测结果.csv',body:[['运行','模型','任务','来源','指标','数值'],...r.entries.map(e=>[r.id,e.model||r.vcBench.model,r.scope,'本地演示',e.name,e.score.toFixed(5)])].map(row=>row.map(csvCell).join(',')).join('\r\n')};
  return previous!==r.state+count(r,'完成');
}
function vcReport(r){
  const done=count(r,'完成');
  return page(btn('‹ 返回批量任务','list','','back')+title(r.name,r.batch+' · '+stamp(r.at),tag(r.state))+
    '<section class="rw-panel"><h2>评测配置</h2><p>外部接入模型　'+esc(r.vcBench.models?.join('、')||r.vcBench.model)+'</p><p>留出任务　'+esc(r.scope)+'　·　'+esc(r.vcBench.version)+'</p></section>'+
    '<section class="rw-panel"><h2>评测结果预览</h2><p>已完成 '+done+' / '+r.entries.length+' 项。以下数值由本地固定样例计算，不计入论文榜单。</p>'+
    table(['模型','指标','方向','状态','演示结果'],r.entries.map(e=>tr([esc(e.model||r.vcBench.model),esc(e.name),vcMetrics.find(m=>m[0]===e.name)[2],tag(e.status),e.score==null?'—':e.score.toFixed(5)])))+
    (r.artifact?btn('下载结果 CSV','download',r.id):'')+btn('查看论文榜单','benchRunBoard',r.id,'link')+'</section>');
}
actions.benchRunBoard=id=>{vcTask=getRun(id).vcBench.task;go('vcbench');};
const vcPreviousRun=V.runview,vcPreviousBatch=V.batchdetail;
V.runview=()=>{
  const r=getRun(ui.run);
  return r?.vcBench?vcReport(r)+page('<h2>执行记录</h2>'+runTable(related('batch',r.batch))):vcPreviousRun();
};
V.batchdetail=()=>{const r=related('batch',ui.batch).find(item=>item.vcBench);return r?vcReport(r):vcPreviousBatch();};
setInterval(()=>{
  const changed=runs().filter(r=>r.vcBench).map(advanceVcBench).some(Boolean);
  if(changed){save();if(['runview','batchdetail','tasklist','runnotices'].includes(S.route)&&!document.querySelector('dialog[open]'))render();}
},800);
