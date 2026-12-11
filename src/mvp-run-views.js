const btn=(label,action,id='',style='')=>'<button type="button" class="rw-btn '+style+'" data-rw="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
const tag=s=>'<span class="rw-status" data-tone="'+(['已完成','完成','已启用'].includes(s)?'ok':s==='失败'?'error':['部分成功','待补充'].includes(s)?'warn':'neutral')+'">'+esc(s)+'</span>';
const hint=t=>'<p class="rw-hint">'+esc(t)+'</p>';
const title=(t,sub='',action='')=>'<header class="rw-head"><div><h1>'+esc(t)+'</h1>'+ (sub?hint(sub):'')+'</div>'+action+'</header>';
const page=html=>'<div class="page rw-page">'+html+'</div>';
const options=(values,current)=>values.map(v=>'<option'+(v===current?' selected':'')+'>'+esc(v)+'</option>').join('');
const field=(label,html)=>'<label class="rw-field"><span>'+label+'</span>'+html+'</label>';
const table=(headers,rows)=>'<div class="rw-table" tabindex="0"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const td=c=>'<td>'+c+'</td>';
const tr=c=>'<tr>'+c.map(td).join('')+'</tr>';
const short=t=>'<span class="rw-code">'+esc(t)+'</span>';
function chartBody(r){
  const categories=[['完成',count(r,'完成'),'#526690'],['失败',count(r,'失败'),'#a74858'],['等待',count(r,'等待'),'#788298'],['已停止',count(r,'已停止'),'#9c9fac']];
  const bars=categories.map(([name,n,color],i)=>'<g transform="translate(0 '+(55+36*i)+')"><circle cx="12" cy="3" r="5" fill="'+color+'"/><text x="25" y="8">'+name+'</text><rect x="78" y="-7" width="'+(220*n/Math.max(1,r.entries.length))+'" height="17" fill="'+color+'"/><text x="310" y="8">'+n+' 份</text></g>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 200" role="img" aria-label="输入文件状态分布，单位为份"><title>输入文件状态分布（份）</title><g font-family="sans-serif" font-size="14" fill="#232735"><text x="8" y="22">输入文件状态分布（份）</text>'+bars+'</g></svg>';
}
function reportBody(r){return '共检查 '+r.entries.length+' 份输入文件，'+runSummary(r)+'。数据范围为'+r.scope+'。';}
function outputPreview(r,compact=false){
  if(r.artifact){
    const a=r.artifact;
    const preview=a.id==='CEN-201'?'<p><code>ACGTTCAGGTCA<mark>TACGGTAC</mark></code></p>'+hint('1–12 输入 · 第 13 位为续写起点 · 20 bp'):('<pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(a.body)+'</pre>');
    return '<section class="rw-output"><small>本地演示 · v1</small><h3>'+esc(a.file)+'</h3>'+preview+'<footer>'+btn('下载','download',r.id)+btn(runState.collection?.[r.id]?'已加入':'加入我的数据集','collectResult',r.id)+(a.id==='CEN-201'?btn('仅下载新增段','teachingTail',r.id):'')+(a.file==='LNK-01.fasta'?btn('解读此候选','teachingInterpret',r.id):'')+'</footer></section>';
  }
  const good=r.entries.filter(e=>e.status==='完成');
  if(!good.length)return hint('本次运行尚无可预览的产出。');
  if(r.format==='report'||r.format==='chart'){
    const isChart=r.format==='chart';
    return '<section class="rw-output"><small>'+ (isChart?'统计图':'摘要报告')+' · 本地演示</small><h3>'+esc(outputName(r))+'</h3>'+
      (isChart?chartBody(r):'<p>'+esc(reportBody(r))+'</p>')+'<footer>'+btn('引用到对话','ref',r.id,'primary')+btn(isChart?'下载 SVG':'下载报告','download',r.id)+short(outputId(r))+'</footer></section>';
  }
  const rows=good.slice(0,compact?2:4).map(e=>tr([esc(e.name),esc(e.version),e.records??'—','通过']));
  return '<section class="rw-output"><header><div><small>表格产物 · 本地演示</small><h3>'+esc(outputName(r))+'</h3></div><span>'+good.length+' 行 × 4 列</span></header>'+
    table(['文件 / 条目','输入版本','记录数（条）','检查结果'],rows)+
    '<footer>'+btn('引用到对话','ref',r.id,'primary')+btn('下载 CSV','download',r.id)+short(outputId(r))+'</footer></section>';
}
function runSummary(r){
  return count(r,'完成')+' 份完成 · '+count(r,'失败')+' 份失败'+(count(r,'等待')?' · '+count(r,'等待')+' 份等待':'');
}
function runCard(r){
  if(!r)return hint('这次运行的本地记录暂不可用。');
  if(r.artifact)return outputPreview(r)+btn('查看运行','run',r.id);
  return '<section class="rw-run-card"><small>运行 · 本地演示</small><header><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</header>'+
    hint(r.state==='待补充'?(r.need||'还需要一份输入文件或演示文件清单。'):runSummary(r))+
    btn('查看运行','run',r.id)+(count(r,'完成')?'<details><summary>预览汇总表</summary>'+outputPreview(r,true)+'</details>':'')+'</section>';
}
CARD.reviewRun=c=>runCard(getRun(c.run));
function executionType(r){return r.plan?'定时任务':r.batch?'批量任务':'';}
function runTable(records){
  if(!records.length)return hint('暂无匹配的运行。可调整筛选条件，或从对话发起任务。');
  return table(['执行记录 / 时间','任务类型','已完成 / 总数','状态'],records.slice().sort((a,b)=>b.at-a.at).map(r=>
    '<tr data-rw-row="'+esc(r.id)+'">'+[
      btn(r.name,'run',r.id,'link')+'<small>'+stamp(r.at)+' · '+esc(r.id)+'</small>',esc(executionType(r))+(r.parent?' · 重试':''),
      count(r,'完成')+' / '+r.entries.length,tag(r.state)
    ].map(td).join('')+'</tr>'));
}
const attentionStates=['部分成功','失败'];
const needsAttention=state=>attentionStates.includes(state);
function statusMatches(state){return !ui.statuses.length||ui.statuses.includes(state);}
function batchActions(r){
  const download=count(r,'完成')?btn('结果下载','download',r.id,'link'):'<button class="rw-btn link" disabled>结果下载</button>';
  const retry=r.state==='部分成功'?'仅重跑失败项':r.state==='失败'?'重跑':'';
  return '<div class="batch-row-actions">'+download+btn('详情','batch',r.batch,'link')+(retry?btn(retry,'retry',r.id,'link'):'')+'</div>';
}
function taskContent(){
  if(ui.tab==='定时任务')return watchListContent();
  const q=ui.query.trim().toLowerCase();
  const batches=runs().filter(r=>r.batch&&!r.parent&&statusMatches(r.state)&&(r.name+r.id+r.batch+stamp(r.at)).toLowerCase().includes(q));
  return batches.length?table(['任务名称','总数','完成','失败','状态','操作'],batches.map(r=>tr([btn(r.name,'batch',r.batch,'link')+'<small>'+esc(r.batch)+'</small>',r.entries.length,count(r,'完成'),count(r,'失败'),tag(r.state),batchActions(r)]))):hint('没有匹配的任务。');
}
function taskPage(){
  const states=ui.tab==='定时任务'?['已启用','已暂停']:['排队中','运行中','已完成','部分成功','失败','已停止'];
  const selected=ui.statuses;
  const filters='<details class="task-state-filter"><summary>'+esc(selected.join('、')||'全部状态')+'</summary><div>'+['全部状态',...states].map((v,i)=>'<label><input type="checkbox" data-task-state="'+(i?v:'')+'" '+((i?selected.includes(v):!selected.length)?'checked':'')+'>'+v+'</label>').join('')+'</div></details>';
  return page(title('批量任务')+
    '<nav class="rw-tabs">'+['定时任务','批量任务'].map(t=>btn(t,'tab',t,ui.tab===t?'active':'')).join('')+'</nav>'+
    '<div class="rw-filters"><input type="search" data-rw-query placeholder="搜索名称或编号" aria-label="搜索任务" value="'+esc(ui.query)+'">'+filters+
    (ui.tab==='定时任务'?btn('新建定时任务','watchEdit','','primary watch-create'):'')+
    '</div><div id="rw-task-body">'+taskContent()+'</div>');
}
function batchPage(){
  const records=related('batch',ui.batch),r=records.find(r=>!r.parent)||records[0];
  if(!r)return page(btn('返回批量任务','list')+hint('找不到该批次。'));
  return page(btn('← 返回批量任务','list','','back')+title(r.name,'批次 '+r.batch+' · 本地演示')+hint(runSummary(r))+
    btn('查看条目与结果','run',r.id,'primary')+'<h2>执行记录</h2>'+runTable(records));
}
function runBackLabel(){
  const names={tasklist:'批量任务',chat:'对话',data:'我的文件',researchdesk:'工作台',watchdetail:'定时任务详情',batchdetail:'批量任务详情'};
  return '← 返回'+(names[ui.origin]||NAVNAME[ui.origin]||'批量任务');
}
function runDetail(){
  const r=getRun(ui.run);if(!r)return page(btn('返回批量任务','list')+hint('该运行在当前浏览器中不可用。'));
  if(r.batch)return batchRunDetail(r);
  const failed=count(r,'失败'),waiting=count(r,'等待'),child=runs().find(x=>x.parent===r.id);
  const next=r.state==='待补充'?btn('补充演示文件','supply',r.id,'primary'):r.state==='排队中'?btn('开始演示运行','start',r.id,'primary'):r.state==='运行中'?btn('完成剩余演示条目','finish',r.id,'primary'):'';
  const message={'排队中':'正在等候本地演示执行位。','待补充':r.need||'缺少输入文件，可补充一份本地演示清单后继续。','已停止':'剩余条目已停止，已完成的结果仍可使用。','失败':r.entries.find(e=>e.reason)?.reason+'。可重试失败项。'};
  return page(btn(runBackLabel(),'back','','back')+
    title(r.name,r.id+' · '+stamp(r.at)+' · 本地演示',tag(r.state))+
    '<section class="rw-overview"><div class="rw-metrics">'+[['输入文件',r.entries.length],['已完成',count(r,'完成')],['失败',failed]].map(([n,v])=>'<div><small>'+n+'</small><b>'+v+'</b></div>').join('')+'</div>'+
    (message[r.state]?hint(message[r.state]):'')+'<div class="rw-actions">'+next+
    (failed?(btn('仅重试 '+failed+' 个失败项','retry',r.id,'primary')):'')+
    (r.parent?btn('查看原运行','run',r.parent):'')+(waiting&&['排队中','运行中','待补充'].includes(r.state)?btn('停止剩余工作','stop',r.id):'')+'</div></section>'+
    '<h2>结果预览</h2>'+outputPreview(r)+'<h2>步骤与输入来源</h2><section class="rw-panel">'+hint(r.scope)+
    '<p>登记输入　→　逐项检查　→　生成汇总表</p><div class="rw-actions">'+(r.batch?btn('所属批次','batch',r.batch):'')+(r.session?btn('来源对话','thread',r.session):'')+'</div></section>'+
    '<div class="rw-section-head"><h2>输入条目</h2><input data-sample-find aria-label="查找样本编号" placeholder="查找样本编号" value="'+esc(ui.sampleQuery||'')+'"><select aria-label="条目状态" data-rw-filter="items">'+options(['全部','完成','失败','等待','已停止','输入有误'],ui.items)+'</select></div>'+
    '<div data-sample-rows>'+itemRows(r)+'</div>');
}
function batchRunDetail(r){
  if(r.largeFasta)fastaProgress(r);
  const failed=count(r,'失败'),done=count(r,'完成'),waiting=count(r,'等待');
  const terminal=r.entries.length-waiting-count(r,'运行中');
  const history=related('batch',r.batch);
  const plan=getPlan(r.plan);
  const child=history.find(x=>x.parent===r.id);
  const controls={'排队中':['开始演示运行','start'],'运行中':['完成剩余演示条目','finish'],'待补充':['补充演示文件','supply']};
  const control=r.largeFasta?null:controls[r.state];
  const states=[...new Set(r.entries.map(e=>e.status))];
  return page(btn(runBackLabel(),'back','','back')+title(r.name,'批量任务 · 本地演示',tag(r.state))+
    '<section class="rw-panel"><h2>任务概览</h2><dl><dt>输入范围</dt><dd>'+esc(r.scope)+'</dd><dt>来源</dt><dd>'+esc(r.source)+(r.session?'　'+btn('查看来源对话','thread',r.session,'link'):'')+'</dd></dl>'+
    hint('已结束 '+terminal+' / '+r.entries.length+' 条')+
    '<progress aria-label="执行进度" max="'+Math.max(1,r.entries.length)+'" value="'+terminal+'"></progress>'+
    hint(states.map(s=>s+' '+count(r,s)+' 条').join(' · '))+
    (control?btn(control[0],control[1],r.id):'')+(waiting&&control?btn('停止剩余工作','stop',r.id):'')+
    (failed?(btn('重试失败的 '+failed+' 条','retry',r.id)):'')+
    '<details><summary>运行信息</summary><dl><dt>运行编号</dt><dd>'+esc(r.id)+'</dd><dt>提交时间</dt><dd>'+stamp(r.at)+'</dd>'+
    (r.started?'<dt>开始时间</dt><dd>'+stamp(r.started)+'</dd>':'')+
    (r.parent?'<dt>重试来源</dt><dd>'+btn(r.parent,'run',r.parent,'link')+'</dd>':'')+'</dl></details></section>'+
    '<div class="rw-section-head"><h2>逐条执行明细</h2><input type="search" data-sample-find aria-label="搜索名称或编号" placeholder="搜索名称或编号" value="'+esc(ui.sampleQuery||'')+'"><select data-rw-filter="items" aria-label="条目状态">'+options(['全部',...new Set([...states,ui.items])].filter((x,i,a)=>x&&a.indexOf(x)===i),ui.items)+'</select></div>'+
    '<div data-sample-rows>'+itemRows(r)+'</div><h2>结果与下载</h2>'+
    btn('下载执行明细 CSV','entryCsv',r.id)+(failed?btn('下载失败清单','failedCsv',r.id):'')+
    (r.largeFasta?fastaTask(r,true):done?outputPreview(r):hint('条目完成后可在这里查看结果。'))+
    ('<h2>执行记录</h2>'+runTable(history)));
}
function itemRows(r){
  const filtered=r.entries.filter(e=>(ui.items==='全部'||e.status===ui.items)&&(!ui.sampleQuery||e.name.toLowerCase().includes(ui.sampleQuery.toLowerCase())));
  const limit=ui.limit||30;
  const child=runs().some(x=>x.parent===r.id);
  const rows=filtered.slice(0,limit).map(e=>{
    const key=r.id+'/'+r.entries.indexOf(e);
    const summary=e.reason||(e.status==='完成'?(e.score!=null?'得分 '+e.score:e.records!=null?'记录数 '+e.records:'已完成处理'):'—');
    const action=e.status==='完成'?btn('查看结果','entryResult',key,'link'):e.status==='失败'?btn('重试此项','entryRetry',key,'link'):'—';
    return tr([esc(e.name),esc(e.version),tag(e.status),esc(summary),action]);
  });
  return (rows.length?table(['文件 / 条目','输入版本','状态','结果摘要 / 原因','操作'],rows):hint('没有匹配的条目。'))+(filtered.length>limit?btn('显示更多条目','moreItems'):'');
}
