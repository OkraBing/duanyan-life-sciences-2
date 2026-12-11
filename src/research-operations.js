const literatureBrief=`你是我的科研文献助理。请每周执行一次文献检索，关注指定领域的新研究，并用中文撰写周报。

【研究范围】
- 核心主题：[例如：单细胞多组学在肿瘤免疫微环境中的应用]
- 重点关注：[具体科学问题、技术方法、疾病或应用场景]
- 排除内容：[不感兴趣的方向]
- 我的背景：[专业方向及熟悉程度]
- 我的用途：[选题 / 实验设计 / 方法跟踪 / 产品研发]

【时间与检索】
1. 首次运行检索过去 7 天；后续从上次成功检索的截止时间开始，适度重叠时间窗口，避免遗漏。
2. 根据主题选择适合的数据源，如 PubMed、Europe PMC、期刊官网、bioRxiv、medRxiv、arXiv、OpenAlex、Semantic Scholar；仅使用实际可访问的来源。
3. 使用主题词、英文同义词和相关技术名称进行检索。列出实际使用的数据源、检索式及时间范围。
4. 区分首次公开日期、期刊发表日期和数据库收录日期：
   - 本周新研究：首次公开时间在本次窗口内；
   - 更新研究：已有预印本的新版本或正式发表；
   - 补充发现：本周检索到但更早公开的相关研究。
5. 按 DOI、预印本编号及标题去重；同一研究的预印本与期刊版本合并关联。若能读取历史周报，避免重复推荐；若不能，明确说明。
6. 不得编造文献、链接、日期或研究结果。来源不可访问时说明覆盖缺口。

【筛选标准】
优先考虑：
- 与我的核心问题直接相关；
- 有明确的方法、数据或实验证据；
- 提供实质性新发现、新方法，或能改变现有判断；
- 对我的研究或工作具有具体参考价值。

不要仅根据期刊影响力或引用量筛选。新论文引用少不构成降级理由。
每周精选最多 5 篇深入解读，另列最多 10 篇值得关注的研究。
没有足够高质量结果时少列，不为凑数纳入低相关论文。
综述、评论与原创研究分开标注。

【每篇精选论文的解读】
1. 基本信息：标题、作者、期刊或平台、日期、DOI 或原文链接。
2. 研究状态：预印本 / 已经同行评审；原创研究 / 综述等。
3. 一句话结论：这篇研究最值得关注的发现是什么？
4. 研究问题：它试图解决什么问题？
5. 方法与证据：使用了什么数据、样本、实验或分析方法？关键结果是什么？
6. 新意：相较于已有研究具体推进了什么？若判断依赖既有文献，附来源。
7. 局限：样本、对照、偏差、泛化能力或验证方面有哪些不足？
8. 对我的价值：与我的关注方向如何关联，有什么可借鉴的方法或后续问题？
9. 阅读建议：精读 / 浏览 / 暂存，并给出理由。

尽量获取全文后解读。只能获取摘要时，显著标注“基于摘要”，不推断未见到的实验细节。
明确区分作者结论、证据支持的结论和你的推测。
关键定量结果注明实验背景；无法确认的数据不填写。

【周报格式】
一、本周概览
用 3—5 条概括最值得关注的进展；证据不足时不强行归纳趋势。

二、精选论文解读
按与我关注方向的相关性排序，依次解读。

三、其他值得关注的论文
用表格列出标题、日期、研究类型、关注理由和链接。

四、对我工作的启发
提出最多 3 条有依据、可行动的建议，并关联具体论文。

五、检索记录与覆盖限制
列出检索时间范围、实际数据源、检索式、筛选情况，以及全文获取和历史去重的限制。

中文输出，保留必要的英文术语。优先保证准确性和相关性，避免宣传式评价。`;
const watchSession='example-weekly-literature',watchId='PLAN-LIT-WEEKLY';
const watchScope='单细胞多组学在肿瘤免疫微环境中的应用；关注空间定位与细胞互作，排除纯算法评测。面向熟悉单细胞分析的产品研发人员，用于方法跟踪。';
const watchPlans=()=>Object.values(runState.plans).filter(p=>p.researchSchedule);
const watchRuns=p=>runs().filter(r=>r.plan===p.id).sort((a,b)=>b.at-a.at);
const watchClock=p=>p.enabled?stamp(p.next):'已暂停';
const watchDate=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(t);
function ensureWatchThread(p){
  p.session ||= 'chat-'+p.id;
  if(!SESSIONS.some(x=>x.id===p.session))SESSIONS.unshift({id:p.session,title:p.name,at:nowStamp()});
  if(!CONV[p.session]?.length)CONV[p.session]=[
    {role:'me',text:p.content},
    {role:'ai',text:'已创建「'+p.name+'」，执行时间为'+stPlan(p)+'（北京时间）。后续结果会更新在这条对话中。',cards:[{t:'watchCard',id:uid('card'),plan:p.id}]}
  ];
}
function watchExecute(p,trigger,at=Date.now()){
  const prior=watchRuns(p)[0],start=prior?prior.at-86400000:at-7*86400000;
  const example=p.id===watchId&&p.content===literatureBrief&&p.scope===watchScope;
  const known=example&&watchRuns(p).some(r=>r.paperId==='34450029');
  const window=watchDate(start)+' 至 '+watchDate(at);
  const report=example?[
    ['本周概览','本轮检查本地文献快照 1 条。本周新研究 0 条，更新研究 0 条，'+(known?'历史已收录 1 条。':'补充发现 1 条。')+'窗口内缺少新增证据，暂不归纳趋势。'],
    ['精选论文解读','本轮没有满足本周精选条件的记录。'],
    ['其他值得关注的论文',known?'历史周报已收录该研究，本期略过。':'补充发现 · 基于摘要\nSpatially organized multicellular immune hubs in human colorectal cancer\nKarin Pelka 等 · Cell · 同行评审原创研究 · 在线发表于 2021-08-26，刊期 2021-09-02。\n研究结合单细胞转录与空间定位，报告了结直肠癌中免疫细胞与邻近细胞的空间组织。适合浏览其多模态证据组织方式。\nhttps://pubmed.ncbi.nlm.nih.gov/34450029/'],
    ['对我工作的启发',known?'本轮没有新增的证据支持新的建议。':'设计细胞互作结果页时，可将转录关联和空间共定位分列，让读者回查各自证据。此为产品建议，依据为上述 Pelka 等研究。'],
    ['检索记录与覆盖限制',window+'（北京时间）。本地 PubMed 摘要快照按 single-cell、colorectal、immune 匹配，按 PMID / DOI 核对历史。首次公开日与收录日未核实。未执行实时数据库检索，预印本与其他来源未覆盖。']
  ]:[['执行指令',p.content],['输入范围',p.scope],['执行记录',window+' · 已记录本地演示触发。自定义指令需接入执行器后生成实际分析结果。']];
  const r=record({name:p.name,source:'定时执行',session:p.session,plan:p.id,state:'已完成',at,scope:p.scope,entries:[{name:example?'周报预览':'执行记录',status:'完成',version:'演示 v1'}]});
  r.watchReport=report;r.trigger=trigger;if(example)r.paperId='34450029';
  r.artifact={file:p.name+'_'+watchDate(at)+'.md',body:report.map(([h,t])=>'## '+h+'\n\n'+t).join('\n\n')};
  if(p.session&&CONV[p.session]?.length){
    CONV[p.session].push({role:'ai',text:'本次'+p.name+'已完成。'+report[0][1],cards:[{t:'watchResult',id:uid('card'),run:r.id}]});
    setHistoryUpdate(p.session,!(S.route==='chat'&&S.sid===p.session&&!document.hidden));
    const session=SESSIONS.find(x=>x.id===p.session);
    if(session)session.at=nowStamp();
    keepNow();
  }
  save();return r;
}
CARD.watchResult=c=>{const r=getRun(c.run);return r?'<section class="rw-panel rw-run-card watch-chat-card"><header><strong>'+esc(r.artifact.file)+'</strong>'+tag(r.state)+'</header>'+hint(r.trigger+' · '+stamp(r.at))+'<footer class="rw-actions">'+btn('阅读报告','run',r.id,'link')+btn('下载','download',r.id,'link')+'</footer></section>':'';};
function seedWatch(){
  const session=SESSIONS.find(item=>item.id===watchSession);
  if(runState.watchSeeded&&session&&CONV[watchSession]?.some(m=>m.role==='ai'&&m.cards?.some(c=>c.t==='watchCard')))return;
  const previous=CONV[watchSession]||[];
  const p=runState.plans[watchId]??={id:watchId,researchSchedule:true,name:'肿瘤免疫微环境文献周报',content:literatureBrief,scope:watchScope,session:watchSession,period:'weekly',weekday:1,time:'09:00',zone:'Asia/Shanghai',enabled:true};
  p.next??=stNext(p);
  const r=watchRuns(p).at(-1)||watchExecute(p,'定时触发',p.next-7*86400000);
  if(!session)SESSIONS.unshift({id:watchSession,title:'帮我做定时文件检索',at:nowStamp(),example:true});
  CONV[watchSession]=[{role:'me',text:literatureBrief},{role:'ai',text:'你给的研究范围还有占位项。要采用示例里的肿瘤免疫微环境主题吗？请确认重点、排除方向和用途。我建议每周一上午 9 点（北京时间）整理上一周的研究。'},
    {role:'me',text:watchScope+'就按每周一上午 9 点。'},
    {role:'ai',text:'已建好每周检索计划。首期看过去 7 天，以后从上次成功截止时间往前重叠 1 天。每期会把新研究、版本更新和补充发现分开，列明摘要与全文的覆盖情况。下面可以查看计划和首期周报。',cards:[{t:'watchCard',id:uid('card'),plan:p.id,run:r.id}]}];
  const seeded=CONV[watchSession];
  seeded.push(...previous.filter(m=>(m.text?.trim()||m.cards?.length)&&!seeded.some(item=>item.role===m.role&&item.text===m.text)));
  runState.watchSeeded=true;keepNow();save();
}
CARD.watchCard=c=>{const p=getPlan(c.plan);return p?'<section class="rw-panel rw-run-card watch-chat-card"><header><strong>'+esc(p.name)+'</strong>'+tag(p.enabled?'已启用':'已暂停')+'</header>'+hint(stPlan(p)+' · 北京时间')+'<footer class="rw-actions">'+btn('查看定时任务','watchOpen',p.id,'link')+(c.run?btn('首期周报','run',c.run,'link'):'')+'</footer></section>':'';};
seedWatch();
for(const plan of watchPlans()){
  if(plan.id===watchId)continue;
  ensureWatchThread(plan);
  const messages=CONV[plan.session];
  for(const run of watchRuns(plan).reverse()){
    if(!run.watchReport||messages.some(m=>m.cards?.some(c=>c.run===run.id)))continue;
    messages.push({role:'ai',text:'「'+plan.name+'」已完成。'+run.watchReport[0][1],cards:[{t:'watchResult',id:uid('card'),run:run.id}]});
  }
}
save();
// Apply the same tool badge to newly seeded and previously saved weekly plans.
for(const message of CONV[watchSession]||[]){
  if(message.role==='ai'&&message.cards?.some(card=>card.t==='watchCard')){
    message.usedTools=[...new Set([...(message.usedTools||[]),'文件检索'])];
  }
}
function planCard(p){
  const latest=watchRuns(p)[0];
  const toggle='<button type="button" class="task-switch" role="switch" aria-label="'+esc(p.name)+'启停" aria-checked="'+p.enabled+'" data-rw="watchToggle" data-id="'+esc(p.id)+'"></button>';
  return '<article class="task-card rd-plan"><header class="rd-card-head">'+rhIcon('calendar')+
    btn(p.name,'watchOpen',p.id,'rd-title')+toggle+'</header><p class="rd-scope">'+esc(p.scope)+'</p>'+
    '<dl class="rd-times"><div><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd></div>'+
    '<div><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd></div></dl>'+(p.until?hint('有效至 '+p.until):'')+
    '<footer class="rd-card-foot"><span>最近执行</span>'+(latest?btn(stamp(latest.at),'run',latest.id,'link'):'<span>暂无记录</span>')+'</footer></article>';
}
function planCards(items,empty='暂无定时任务。'){
  return items.length?'<div class="rd-plan-grid">'+items.map(planCard).join('')+'</div>':hint(empty);
}
function watchListContent(){
  const query=ui.query.trim().toLowerCase();
  const plans=watchPlans().filter(p=>statusMatches(p.enabled?'已启用':'已暂停')&&
    (p.name+' '+p.id+' '+p.scope).toLowerCase().includes(query));
  return planCards(plans,query||ui.statuses.length?'没有符合条件的定时任务。':'暂无定时任务。')+
    hint('页面打开期间会执行到期计划，重新打开时会补跑一次。');
}
actions.watchOpen=id=>{ui.watchId=id;remember();go('watchdetail');};
actions.watchList=()=>changeTab('定时任务');
actions.watchEdit=id=>{
  const p=runState.plans[id]||{name:'',scope:'',content:'',weekday:1,time:'09:00',period:'weekly'};
  if(!id){
    const d=formDialog('新建定时任务',
      '<input class="wc-name" name="name" aria-label="任务名称" placeholder="输入任务名称" maxlength="80" required>'+
      '<div class="wc-compose"><textarea name="content" aria-label="提示词" placeholder="添加提示词" required></textarea><button type="button" class="wc-add" aria-label="添加文本文件" title="添加文本文件">＋</button><input type="file" accept=".txt,.md" hidden></div>'+
      '<div class="wc-controls"><label>重复<select name="period"><option value="daily">每天</option><option value="weekly">每周</option></select></label>'+
      '<label hidden>执行日<select name="weekday">'+Array.from('日一二三四五六',(n,i)=>'<option value="'+i+'" '+(i===1?'selected':'')+'>周'+n+'</option>').join('')+'</select></label>'+
      '<label>北京时间<input name="time" type="time" required value="09:00"></label><label>有效期<select name="validity"><option>长期有效</option><option>至指定日期</option></select></label>'+
      '<label hidden>截止日期<input type="date" name="until" min="'+watchDate(Date.now())+'"></label></div>',
      '确定',v=>{
        const item={...v,id:uid('PLAN'),scope:v.content,session:'',enabled:true,zone:'Asia/Shanghai',researchSchedule:true};
        item.next=stNext(item);runState.plans[item.id]=item;ensureWatchThread(item);save();selectThread(item.session);
      });
    d.classList.add('watch-create-dialog');
    const f=d.querySelector('form'),e=f.elements;
    const sync=()=>{
      e.weekday.parentElement.hidden=e.period.value!=='weekly';
      e.until.parentElement.hidden=e.validity.value==='长期有效';
      e.until.disabled=e.until.parentElement.hidden;e.until.required=!e.until.disabled;
      d.querySelector('.primary').disabled=!e.name.value.trim()||!e.content.value.trim()||!f.checkValidity();
    };
    const close=document.createElement('button');close.className='wc-close';close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭');close.onclick=()=>d.close();d.querySelector('h2').append(close);
    const file=d.querySelector('[type=file]');
    d.querySelector('.wc-add').onclick=()=>file.click();
    file.onchange=async()=>{if(file.files[0]){e.content.value+=(e.content.value?'\n':'')+await file.files[0].text();sync();}};
    f.addEventListener('input',sync);f.addEventListener('change',sync);sync();e.name.focus();return;
  }
  const dialog=formDialog(id?'编辑定时任务':'新建定时任务',
    field('任务名称','<input required maxlength="80" name="name" value="'+esc(p.name)+'">')+
    field('研究范围','<textarea required name="scope">'+esc(p.scope)+'</textarea>')+
    field('执行指令','<textarea required rows="5" name="content">'+esc(p.content)+'</textarea>')+
    field('重复','<select name="period">'+[['daily','每天'],['weekly','每周']].map(([v,n])=>'<option value="'+v+'" '+(p.period===v?'selected':'')+'>'+n+'</option>').join('')+'</select>')+
    field('每周执行日','<select name="weekday">'+Array.from('日一二三四五六',(n,i)=>'<option value="'+i+'" '+(i==p.weekday?'selected':'')+'>星期'+n+'</option>').join('')+'</select>')+
    field('北京时间','<input required type="time" name="time" value="'+esc(p.time)+'">'),'保存',v=>{
      const item=Object.assign(p,{...v,id:id||uid('PLAN'),researchSchedule:true,session:p.session||'',enabled:p.enabled??true,zone:'Asia/Shanghai'});
      item.next=stNext(item);runState.plans[item.id]=item;save();actions.watchOpen(item.id);
    });
  const period=dialog.querySelector('[name="period"]'),day=dialog.querySelector('[name="weekday"]').closest('label');
  const syncDay=()=>{day.hidden=period.value!=='weekly';};
  period.addEventListener('change',syncDay);syncDay();
};
actions.watchToggle=id=>{const p=runState.plans[id];p.enabled=!p.enabled;if(p.enabled)p.next=stNext(p);save();render();};
actions.watchNow=id=>showRun(watchExecute(runState.plans[id],'手动运行').id);
V.watchdetail=()=>{
  const p=runState.plans[ui.watchId]||watchPlans()[0];
  if(!p)return page(btn('返回定时任务','watchList'));
  const records=watchRuns(p);
  return page(btn('← 返回定时任务','watchList','','back')+title(p.name,stPlan(p)+' · 北京时间',tag(p.enabled?'已启用':'已暂停'))+
    '<div class="rd-detail"><section class="task-card"><header class="rd-heading"><h2>'+rhIcon('goal')+'研究任务</h2></header><p>'+esc(p.scope)+'</p>'+
    '<details class="watch-instructions"><summary>完整执行指令</summary><p>'+esc(p.content)+'</p></details>'+
    (p.session?btn('来源对话','thread',p.session,'link'):'')+'</section>'+
    '<section class="task-card"><header class="rd-heading"><h2>'+rhIcon('calendar')+'执行计划</h2></header>'+
    '<dl class="rd-times"><div><dt>执行周期</dt><dd>'+esc(stPlan(p))+' · 北京时间</dd></div><div><dt>下次执行</dt><dd>'+esc(watchClock(p))+'</dd></div></dl>'+(p.until?hint('有效至 '+p.until):'')+
    '<div class="rd-actions">'+btn('立即运行','watchNow',p.id,'primary')+btn('编辑','watchEdit',p.id)+btn(p.enabled?'暂停计划':'恢复计划','watchToggle',p.id)+'</div></section></div>'+
    '<section><header class="rd-heading"><h2>'+rhIcon('book')+'执行记录 <small>'+records.length+'</small></h2></header>'+
    (records.length?'<div class="rd-records">'+records.map(r=>'<article><div><strong>'+btn(r.artifact.file,'run',r.id,'rd-title')+'</strong><small>'+stamp(r.at)+' · '+esc(r.trigger)+'</small></div>'+tag(r.state)+'</article>').join('')+'</div>':hint('暂无执行记录。'))+'</section>');
};
const regularReview=V.runview;
V.runview=()=>{
  const r=getRun(ui.run);if(!r?.watchReport)return regularReview();
  return page(btn('← 返回定时任务详情','watchOpen',r.plan,'back')+title(r.name,stamp(r.at)+' · '+r.trigger+' · 本地演示',btn('下载 Markdown','download',r.id))+
    '<article class="rw-panel watch-report">'+r.watchReport.map(([h,t])=>'<section><h2>'+esc(h)+'</h2><p>'+esc(t).replace('https://pubmed.ncbi.nlm.nih.gov/34450029/','<a href="https://pubmed.ncbi.nlm.nih.gov/34450029/" target="_blank" rel="noopener">PubMed 原文条目 ↗</a>')+'</p></section>').join('')+'</article>');
};
function deskBatchCard(r){
  const done=count(r,'完成'),total=r.entries.length;
  const problem=['部分成功','失败','待补充'].includes(r.state);
  const note=problem?(r.need||r.entries.find(e=>e.reason)?.reason||r.scope):r.scope;
  return '<article class="task-card rd-batch"><header class="rd-card-head">'+rhIcon('layers')+
    btn(r.name,'run',r.id,'rd-title')+tag(r.state)+'</header><p class="rd-scope" title="'+esc(note||'')+'">'+esc(note||'')+'</p>'+
    '<footer><div class="rd-progress-label"><span>已完成条目</span><b>'+done+' / '+total+'</b></div>'+
    '<progress aria-label="已完成条目" value="'+done+'" max="'+Math.max(total,1)+'"></progress></footer></article>';
}
let deskBatchPage=0;
actions.deskAttention=()=>changeTab('批量任务',[...attentionStates]);
actions.deskBatchPage=id=>{deskBatchPage=Number(id);render();};
function deskBatchSection(batches){
  const pages=Math.ceil(batches.length/3);
  deskBatchPage=Math.max(0,Math.min(deskBatchPage,pages-1));
  function turn(label,delta,glyph){
    const target=deskBatchPage+delta;
    return '<button type="button" data-rw="deskBatchPage" data-id="'+target+'" aria-label="'+label+'"'+
      (target<0||target>=pages?' disabled':'')+'>'+glyph+'</button>';
  }
  const pager=pages>1?'<nav class="rd-pager" aria-label="批次卡片翻页">'+turn('上一页批次',-1,'‹')+
    '<span aria-live="polite">'+(deskBatchPage+1)+' / '+pages+'</span>'+turn('下一页批次',1,'›')+'</nav>':'';
  return '<section><header class="rd-heading"><h2>'+rhIcon('layers')+'批量任务 <small>'+batches.length+'</small></h2>'+
    pager+btn('全部任务','tab','批量任务','link')+'</header>'+
    (pages?'<div class="rd-batch-grid">'+batches.slice(deskBatchPage*3,deskBatchPage*3+3).map(deskBatchCard).join('')+'</div>':hint('暂无批量任务。'))+'</section>';
}
function deskImportRows(){
  const active=personalImportJobs.filter(j=>j.status==='正在导入');
  const recent=personalImportJobs.filter(j=>j.status!=='正在导入').slice(0,3);
  const rows=[...active,...recent];
  if(!rows.length)rows.push({name:'单细胞样本注释.csv',total:81920,loaded:49152,status:'正在导入',example:true});
  const size=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KB';
  return rows.map(j=>{
    const percent=j.status==='已完成'?100:Math.min(99,Math.floor(100*j.loaded/Math.max(1,j.total)));
    return '<div class="rd-import-row"><strong>'+esc(j.name)+(j.example?' <small>示例</small>':'')+'</strong><span>'+size(j.loaded)+' / '+size(j.total)+'</span><progress aria-label="文件导入进度" max="100" value="'+percent+'"></progress><span>'+percent+'%</span>'+tag(j.status)+'</div>';
  }).join('');
}
function deskImportCard(){
  return '<section class="rw-panel"><header class="rd-heading"><h2>'+rhIcon('layers')+'文件导入</h2>'+
    btn('全部文件','openImportedFiles','','link')+'</header>'+
    '<div data-desk-imports>'+deskImportRows()+'</div></section>';
}
V.researchdesk=()=>{
  const batches=runs().filter(r=>r.batch&&!r.parent);
  const active=batches.filter(r=>['排队中','运行中'].includes(r.state));
  const attention=batches.filter(r=>needsAttention(r.state));
  const plans=watchPlans().sort((a,b)=>Number(b.enabled)-Number(a.enabled)||a.next-b.next);
  const metrics=[['calendar','已启用计划',plans.filter(p=>p.enabled).length],['layers','进行中任务',active.length],
    ['layers','已完成任务',batches.filter(r=>r.state==='已完成').length],['bell','异常待处理',attention.length]];
  const summary='<div class="rd-summary">'+metrics.map(([icon,label,value])=>{
    const content=rhIcon(icon)+'<span><span>'+label+'</span><b>'+value+'</b></span>';
    return label==='异常待处理'?'<button type="button" class="rd-stat rd-stat-link" data-rw="deskAttention">'+content+'</button>':'<div class="rd-stat">'+content+'</div>';
  }).join('')+'</div>';
  const ordered=[...attention,...active,...batches.filter(r=>!attention.includes(r)&&!active.includes(r))];
  return page('<div class="research-desk">'+title('工作台')+summary+
    '<section><header class="rd-heading"><h2>'+rhIcon('calendar')+'定时任务 <small>'+plans.length+'</small></h2>'+
    btn('管理计划','watchList','','link')+'</header>'+planCards(plans.slice(0,3))+'</section>'+deskBatchSection(ordered)+deskImportCard()+'</div>');
};
NAVNAME.researchdesk='工作台';NAV_ROUTE.researchdesk=NAV_ROUTE.watchdetail=1;NAV_PARENT.watchdetail='tasklist';NAVNAME.watchdetail='定时任务详情';
function tickWatch(){
  let changed=false;
  for(const p of watchPlans()){
    if(p.enabled&&p.until&&watchDate(Date.now())>p.until){p.enabled=false;save();changed=true;continue;}
    if(!p.enabled||p.next>Date.now())continue;
    p.next=stNext(p);watchExecute(p,'定时触发');changed=true;
  }
  if(changed&&!document.querySelector('dialog[open]'))render();
}
setInterval(tickWatch,15000);
window.threadScheduleMenu=(id,row)=>watchPlans().filter(p=>p.session===id).map(p=>row('schedule-now:'+esc(p.id),'立即执行')+row('schedule-toggle:'+esc(p.id),p.enabled?'暂停计划':'恢复计划')).join('');
window.threadScheduleAction=(id,action)=>{
  const [op,key]=action.split(':'),plan=getPlan(key);
  if(plan?.session!==id)return;
  if(op==='schedule-now'){watchExecute(plan,'手动执行');render();toast('执行结果已更新至对话');}
  else actions.watchToggle(key);
};
function threadFiles(){
  const messages=convOf(),files=[];
  for(const r of runs().filter(r=>r.session===sid()&&(r.artifact||count(r,'完成')))){
    const index=messages.findIndex(m=>m.cards?.some(c=>c.run===r.id));
    files.push({id:r.id,name:outputName(r),r,index});
  }
  for(const d of convDocs()){
    if(!files.some(f=>f.name===d.name))files.push({id:d.key,name:d.name,d,index:messages.findIndex(m=>m.cards?.some(c=>JSON.stringify(c).includes(d.key)))});
  }
  return files;
}
window.threadFileLinks=(m,i)=>{
  const last=convOf().findLastIndex(x=>x.role==='ai');
  return threadFiles().filter(f=>f.index===i||(f.index<0&&i===last)).map(f=>'<a class="thread-file-link" href="#chat" data-preview-file="'+esc(f.id)+'">'+esc(f.name)+'</a>').join('');
};
function threadDialog(label,cls,body){
  const d=document.createElement('dialog');d.className='thread-dialog '+cls;d.setAttribute('aria-label',label);
  d.innerHTML='<header><strong>'+esc(label)+'</strong><button type="button" aria-label="关闭">×</button></header>'+body;
  document.body.append(d);d.querySelector('header button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();return d;
}
async function threadFilePanel(id){
  const files=threadFiles(),d=threadDialog('产出文件','thread-drawer','<main><p>产物（'+files.length+'）</p>'+files.map((f,i)=>'<button class="thread-file-row" data-file-index="'+i+'">'+esc(f.name)+'</button>').join('')+(files.length?'':'<p>当前对话暂无产出文件</p>')+'<article></article></main>');
  let chosen;
  async function preview(f){
    if(!f)return;chosen=f;
    const box=d.querySelector('article');box.innerHTML='<h3>'+esc(f.name)+'</h3>';
    if(f.r?.virtualCell)box.insertAdjacentHTML('beforeend',virtualOutput(f.r));
    else{
      const body=f.r?await outputBlob(f.r).text():await f.d.make?.();
      if(chosen!==f)return;
      const pre=document.createElement('pre');pre.textContent=body||f.d?.note||'暂无内容预览';box.append(pre);
    }
    const dl=document.createElement('button');dl.className='btn';dl.textContent='下载文件';dl.onclick=()=>f.r?exportOutput(f.r):docDl(f.d);box.append(dl);
  }
  d.querySelectorAll('[data-file-index]').forEach(b=>b.onclick=()=>preview(files[Number(b.dataset.fileIndex)]));await preview(files.find(f=>f.id===id));
}
function threadSearch(){
  const turns=[...document.querySelectorAll('#view .turn')];
  const d=threadDialog('对话内搜索','thread-search','<main><input type="search" aria-label="关键词" placeholder="输入关键词"><div class="thread-matches"></div></main>');
  const input=d.querySelector('input'),box=d.querySelector('.thread-matches');input.focus();
  input.oninput=()=>{
    const q=input.value.trim().toLowerCase();box.replaceChildren();if(!q)return;
    for(const t of turns){
      const txt=t.innerText,at=txt.toLowerCase().indexOf(q);if(at<0)continue;
      const b=document.createElement('button');b.className='thread-file-row';b.textContent=txt.slice(Math.max(0,at-18),at+q.length+64);box.append(b);
      b.onclick=()=>{d.close();t.scrollIntoView({block:'center'});t.animate([{background:'#dfe8ff'},{background:'transparent'}],1200);};
    }
    if(!box.children.length)box.textContent='没有找到匹配消息';
  };
}
document.addEventListener('click',e=>{
  const link=e.target.closest('[data-preview-file]'),button=e.target.closest('[data-thread-ui]');
  if(link){e.preventDefault();threadFilePanel(link.dataset.previewFile);}
  else if(button?.dataset.threadUi==='files')threadFilePanel();
  else if(button?.dataset.threadUi==='search')threadSearch();
});
window.openThreadShare=index=>{
  const turns=[...document.querySelectorAll('#view .turn')],messages=turns.map(t=>{
    const copy=t.cloneNode(true);copy.querySelectorAll('.reply-actions,.cot,button,.reply-tool-labels').forEach(e=>e.remove());
    return {role:t.classList.contains('turn-me')?'你':'端砚',text:copy.textContent.trim()};
  });
  const d=threadDialog('分享对话','thread-share','<main>'+messages.map((m,i)=>'<label><input type="checkbox" data-message="'+i+'" '+(i===index||i===index-1?'checked':'')+'><span><b>'+m.role+'</b><p>'+esc(m.text)+'</p></span></label>').join('')+'</main><footer><label><input type="checkbox" data-all>全选</label><small>任何获得此链接的人登录端砚后可见。</small><button class="btn" data-generate>生成链接</button></footer><output></output>');
  const items=[...d.querySelectorAll('[data-message]')],all=d.querySelector('[data-all]'),gen=d.querySelector('[data-generate]');
  const sync=()=>{all.checked=items.every(i=>i.checked);all.indeterminate=!all.checked&&items.some(i=>i.checked);gen.disabled=!items.some(i=>i.checked);d.querySelector('output').replaceChildren();};
  all.onchange=()=>{items.forEach(i=>i.checked=all.checked);sync();};items.forEach(i=>i.onchange=sync);sync();
  gen.onclick=async()=>{
    const key=crypto.randomUUID();localStorage.setItem('thread-share-'+key,JSON.stringify(messages.filter((m,i)=>items[i].checked)));
    const url=new URL(location.href);url.searchParams.set('shared',key);url.hash='sharedchat';
    const out=d.querySelector('output');out.innerHTML='<a target="_blank" rel="noopener">打开分享链接</a>';out.firstChild.href=url.href;
    try{await navigator.clipboard.writeText(url.href);toast('分享链接已复制');}catch{out.append(document.createTextNode(' '+url.href));}
  };
};
NAV_ROUTE.sharedchat=1;NAVNAME.sharedchat='分享的对话';
V.sharedchat=()=>{
  const key=new URL(location.href).searchParams.get('shared');
  const rows=JSON.parse(localStorage.getItem('thread-share-'+key)||'[]');
  return page(title('分享的对话')+(rows.length?rows.map(m=>'<article class="rw-panel"><b>'+esc(m.role)+'</b><p style="white-space:pre-wrap">'+esc(m.text)+'</p></article>').join(''):hint('当前浏览器无法读取这条分享记录。')));
};
