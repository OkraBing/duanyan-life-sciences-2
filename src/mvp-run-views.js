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
  return '<section class="rw-run-card"><small>运行 · 本地演示</small><header><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</header>'+
    hint(r.state==='待补充'?(r.need||'还需要一份输入文件或演示文件清单。'):runSummary(r))+
    btn('查看运行','run',r.id)+(count(r,'完成')?'<details><summary>预览汇总表</summary>'+outputPreview(r,true)+'</details>':'')+'</section>';
}
CARD.reviewRun=c=>runCard(getRun(c.run));
CARD.reviewPlan=c=>{const p=getPlan(c.plan);return '<section class="rw-run-card"><small>定时任务 · 本地演示</small><h3>'+esc(c.name)+'</h3>'+
  hint(c.scope+' · '+stPlan(c)+' · '+c.zone)+hint('产出：文件质量汇总表（CSV） · 下次 '+scWhen(c))+
  (p?btn('查看计划','plan',p.id):btn('确认并启用计划','confirmPlan',c.id,'primary'))+'</section>';};
function runTable(records){
  if(!records.length)return hint('暂无匹配的运行。可调整筛选条件，或从对话发起任务。');
  return table(['运行 / 时间','来源','关联计划 / 批次','已完成 / 总数','状态'],records.slice().sort((a,b)=>b.at-a.at).map(r=>
    '<tr data-rw-row="'+esc(r.id)+'">'+[
      btn(r.name,'run',r.id,'link')+'<small>'+stamp(r.at)+' · '+esc(r.id)+'</small>',esc(r.source),
      esc(getPlan(r.plan)?.name||'—')+'<small>'+esc(r.batch)+'</small>',count(r,'完成')+' / '+r.entries.length,tag(r.state)
    ].map(td).join('')+'</tr>'));
}
function planCard(p){
  const r=related('plan',p.id).filter(x=>x.source==='定时执行').sort((a,b)=>b.at-a.at)[0];
  return '<article class="rw-plan"><header>'+ (managing?'<input type="checkbox" aria-label="选择 '+esc(p.name)+'" data-rw-select="'+esc(p.id)+'" '+(selected.has(p.id)?'checked':'')+'>':'')+
    btn(p.name,'plan',p.id,'link')+tag(p.enabled?'已启用':'已暂停')+'</header><p>'+esc(p.sources||p.content)+'</p>'+
    '<dl><dt>执行周期</dt><dd>'+esc(stPlan(p))+'</dd><dt>下次触发</dt><dd>'+esc(p.enabled?scWhen(p)+' · '+p.zone:'已暂停')+'</dd></dl>'+
    '<footer><span>最近运行　'+(r?btn(r.state,'run',r.id,'link'):'暂无记录')+'</span>'+btn(p.enabled?'暂停':'启用','toggle',p.id,'quiet')+'</footer></article>';
}
function taskContent(){
  const q=ui.query.trim().toLowerCase(),any=(s)=>ui.status==='全部'||ui.status===s;
  if(ui.tab==='定时任务'){
    const items=plans().filter(p=>any(p.enabled?'已启用':'已暂停')&&(p.name+' '+p.content).toLowerCase().includes(q));
    return '<div class="rw-grid">'+items.map(planCard).join('')+'</div>'+(items.length?'':hint('没有匹配的计划。'));
  }
  const records=runs().filter(r=>(r.name+r.id+r.source+r.batch+stamp(r.at)).toLowerCase().includes(q)&&any(r.state));
  if(ui.tab==='运行记录')return runTable(records.filter(r=>ui.source==='全部'||r.source===ui.source));
  const batches=records.filter(r=>r.batch&&!r.parent);
  return batches.length?table(['批次','总数','完成','失败','状态'],batches.map(r=>tr([btn(r.name,'batch',r.batch,'link')+'<small>'+esc(r.batch)+'</small>',r.entries.length,count(r,'完成'),count(r,'失败'),tag(r.state)]))):hint('没有匹配的批次。');
}
function taskPage(){
  const isPlan=ui.tab==='定时任务',states=isPlan?['已启用','已暂停']:['排队中','运行中','待补充','已完成','部分成功','失败','已停止'];
  return page(title('任务','本地演示 · 计划、批次与每次运行',ui.tab==='运行记录'?'':btn(isPlan?'＋ 新建计划':'＋ 新建批次',isPlan?'createPlan':'createBatch','','primary'))+
    '<nav class="rw-tabs">'+['定时任务','批量任务','运行记录'].map(t=>btn(t,'tab',t,ui.tab===t?'active':'')).join('')+'</nav>'+
    '<div class="rw-filters"><input type="search" data-rw-query placeholder="搜索名称或编号" aria-label="搜索任务" value="'+esc(ui.query)+'">'+
    '<select aria-label="状态" data-rw-filter="status">'+options(['全部',...states],ui.status).replace('>全部<','>全部状态<')+'</select>'+
    (ui.tab==='运行记录'?'<select aria-label="来源" data-rw-filter="source">'+options(['全部','定时执行','批量执行','对话分析','重试'],ui.source).replace('>全部<','>全部来源<')+'</select>':'')+
    (isPlan?btn(managing?'退出管理':'批量管理','manage'):'')+'</div>'+
    (managing?'<div class="rw-bulk"><span>已选 '+selected.size+' 个</span>'+['启用','暂停'].map(a=>'<button class="rw-btn" data-rw="bulk" data-id="'+a+'" '+(!selected.size?'disabled':'')+'>'+a+'所选</button>').join('')+'</div>':'')+
    '<div id="rw-task-body">'+taskContent()+'</div>');
}
function planPage(){
  const p=getPlan(ui.plan);if(!p)return page(btn('返回任务','list')+hint('找不到该计划。'));
  const records=related('plan',p.id);
  return page(btn('← 任务列表','list','','back')+title(p.name,p.id+' · 本地演示',tag(p.enabled?'已启用':'已暂停'))+
    '<section class="rw-panel"><h2>执行安排</h2>'+hint(p.content)+'<dl><dt>周期</dt><dd>'+esc(stPlan(p)+' · '+p.zone)+'</dd><dt>下次触发</dt><dd>'+esc(p.enabled?scWhen(p):'已暂停')+'</dd></dl>'+
    btn('修改计划','editPlan',p.id)+btn(p.enabled?'暂停计划':'启用计划','toggle',p.id)+'</section><h2>历次运行</h2>'+runTable(records));
}
function batchPage(){
  const records=related('batch',ui.batch),r=records.find(r=>!r.parent)||records[0];
  if(!r)return page(btn('返回任务','list')+hint('找不到该批次。'));
  return page(btn('← 任务列表','list','','back')+title(r.name,'批次 '+r.batch+' · 本地演示')+hint(runSummary(r))+
    btn('查看条目与结果','run',r.id,'primary')+'<h2>本批次的运行</h2>'+runTable(records));
}
function runDetail(){
  const r=getRun(ui.run);if(!r)return page(btn('返回运行记录','list')+hint('该运行在当前浏览器中不可用。'));
  const failed=count(r,'失败'),waiting=count(r,'等待'),child=runs().find(x=>x.parent===r.id);
  const next=r.state==='待补充'?btn('补充演示文件','supply',r.id,'primary'):r.state==='排队中'?btn('开始演示运行','start',r.id,'primary'):r.state==='运行中'?btn('完成剩余演示条目','finish',r.id,'primary'):'';
  const message={'排队中':'正在等候本地演示执行位。','待补充':r.need||'缺少输入文件，可补充一份本地演示清单后继续。','已停止':'剩余条目已停止，已完成的结果仍可使用。','失败':r.entries.find(e=>e.reason)?.reason+'。可重试失败项。'};
  return page(btn('← 返回'+(ui.origin==='chat'?'对话':ui.origin==='data'?'我的数据集':'列表'),'back','','back')+
    title(r.name,r.id+' · '+stamp(r.at)+' · 本地演示',tag(r.state))+
    '<section class="rw-overview"><div class="rw-metrics">'+[['输入文件',r.entries.length],['已完成',count(r,'完成')],['失败',failed]].map(([n,v])=>'<div><small>'+n+'</small><b>'+v+'</b></div>').join('')+'</div>'+
    (message[r.state]?hint(message[r.state]):'')+'<div class="rw-actions">'+next+
    (failed?(child?btn('查看重试运行','run',child.id):btn('仅重试 '+failed+' 个失败项','retry',r.id,'primary')):'')+
    (r.parent?btn('查看原运行','run',r.parent):'')+(waiting&&['排队中','运行中','待补充'].includes(r.state)?btn('停止剩余工作','stop',r.id):'')+'</div></section>'+
    '<h2>结果预览</h2>'+outputPreview(r)+'<h2>步骤与输入来源</h2><section class="rw-panel">'+hint(r.scope)+
    '<p>登记输入　→　逐项检查　→　生成汇总表</p><div class="rw-actions">'+(r.plan?btn('所属计划','plan',r.plan):'')+(r.batch?btn('所属批次','batch',r.batch):'')+(r.session?btn('来源对话','thread',r.session):'')+'</div></section>'+
    '<div class="rw-section-head"><h2>输入条目</h2><select aria-label="条目状态" data-rw-filter="items">'+options(['全部','完成','失败','等待','已停止'],ui.items)+'</select></div>'+
    itemRows(r));
}
function itemRows(r){
  const filtered=r.entries.filter(e=>ui.items==='全部'||e.status===ui.items);
  const limit=ui.limit||30;
  return (filtered.length?table(['文件 / 条目','输入版本','状态','原因'],filtered.slice(0,limit).map(e=>tr([esc(e.name),esc(e.version),tag(e.status),esc(e.reason||'—')]))):hint('没有匹配的条目。'))+(filtered.length>limit?btn('显示更多条目','moreItems'):'');
}
