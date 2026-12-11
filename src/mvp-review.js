const originalChat=V.chat, originalComposer=composer, originalSend=agentSend, originalNew=newChat;
const directions={protein:'蛋白质',darkvirome:'病毒暗物质',vcell:'虚拟细胞',resist:'基因序列分析',sleep:'脑机理'};
mvModeName=k=>directions[k]||'通用';
MV_DEMO_CHATS.forEach(([k],i)=>MV_DIR['mvdemo-'+i]=k);
const baseOutBar=outBar;
outBar=function(inline){
  if(inline||S.route!=='chat')return baseOutBar(inline);
  const name=SESSIONS.find(x=>x.id===sid())?.title||'研究对话';
  return '<header class="rw-chat-title"><strong>'+esc(name)+'</strong><div class="thread-controls"><button type="button" data-thread-ui="search" title="对话内搜索" aria-label="对话内搜索">'+SEARCH_IC+'</button><button type="button" data-thread-ui="files" title="打开产出文件面板" aria-label="打开产出文件面板"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M15 5v14"/></svg></button></div></header>';

};
const previousSnap=keepSnap;
keepSnap=(bodyLimit,sessionLimit)=>previousSnap(bodyLimit,Math.max(sessionLimit,SESSIONS.length));
const examples=[['检查一批数据文件','批量检查数据文件的质量'],['比较两次运行结果','比较两次运行结果']];
function referenceChips(){
  return (runState.refs[sid()]||[]).map(ref=>'<span class="rw-ref" title="'+esc(ref.id+' · '+ref.version)+'">'+esc(ref.name)+' · '+esc(ref.version)+btn('×','removeRef',ref.id,'quiet')+'</span>').join('');
}
composer=function(){
  const html=originalComposer();if(S.route!=='chat')return html;
  const t=document.createElement('template');t.innerHTML=html;
  const controls=t.content.querySelector('.research-send-controls');
  if(controls){
    const details=document.createElement('details');details.className='rw-settings';details.innerHTML='<summary aria-label="模型设置：'+esc(mActive().name)+'">'+toolIcon('model')+'<span>'+esc(mActive().name)+'</span>'+toolIcon('down')+'</summary><div></div>';
    controls.prepend(details);
    for(const e of [...controls.querySelectorAll(':scope > .ctl-sel')])details.lastElementChild.append(e);
  }
  const ta=t.content.querySelector('textarea');ta.placeholder='描述任务，或引用一份数据继续分析…';
  ta.insertAdjacentHTML('beforebegin','<div class="rw-refs">'+referenceChips()+'</div>');
  return t.innerHTML;
};
V.chat=()=>{
  const msgs=convOf();
  if(msgs.length)return originalChat();
  return '<div class="rw-home"><div class="rw-home-inner">'+startGuide()+'</div></div>';

};
openSession=x=>selectThread(x.id);
newChat=function(){originalNew();runState.active=sid();S.ask='';save();};
mvHintHtml=()=>'';mvPaintCalls=()=>{};
stChatOffer=()=>'';
mvExpertSel=scenePicker;
function setDraft(text){
  runState.active=sid();runState.drafts[sid()]=S.ask=text;
  if(text&&!SESSIONS.some(x=>x.id===sid())){SESSIONS.unshift({id:sid(),title:text.slice(0,32),at:nowStamp(),groupDraft:true});paintResearchHistory();}
  saveDrafts();
}
function acceptMessage(text){
  ensureThread(text.slice(0,38));const refs=runState.refs[sid()]||[];
  push({role:'me',sources:[...refs.map(x=>x.name),...(S.askFiles||[])],text:text+(refs.length?'\n引用：'+refs.map(x=>x.name+' · '+x.id).join('、'):'')});
  delete runState.refs[sid()];setDraft('');
}
function searchDatabase(text){
  const query=text.replace(/^(?:(?:请|帮我|在数据库中|数据库检索|检索|搜索|查找|查询)\s*[:：]?\s*)+/,'').trim();
  if(!query)return '请输入数据集名称、编号或关键词。';
  const terms=query.toLowerCase().split(/\s+/);
  const matches=[];
  function collect(source,name,fields){
    const hay=[source,name,...fields].join(' ').toLowerCase();
    if(terms.every(term=>hay.includes(term)))matches.push(source+' · '+name);
  }
  for(const d of ALL_DSETS())collect('我的数据集',d.n||d.name||d.id,[d.id]);
  for(const d of ccCatalog)collect('公共数据集','CellChain · '+d.name,[d.desc,d.source,'虚拟细胞']);
  if(!matches.length)return '我的数据集和本地公共目录快照中没有找到「'+query+'」。可换用数据集名称、编号或关键词。';
  const preview=matches.slice(0,10);
  return '我的数据集和本地公共目录快照共匹配 '+matches.length+' 条'+(preview.length<matches.length?'，以下为前 '+preview.length+' 条':'')+'。\n\n'+preview.join('\n');
}
// 教学快照固定输入和输出；运行、对话和下载共用快照版本。
const teachingCases={
  hemoglobin:{id:'P69905',name:'蛋白质功能解读',scope:'UniProt P69905 · 人血红蛋白 α 链 · 142 aa',file:'P69905.md',body:'来源注释（UniProt P69905）：人血红蛋白 α 链参与氧运输。\n\n模型解读（本地示例）：α 链是血红蛋白的一个亚基，其功能与血红素及其他亚基有关。'},
  linker:{id:'LNK-01',name:'教学连接肽设计',scope:'教学需求 · 1 条 · 12 aa · 富含 G/S',file:'LNK-01.fasta',body:'>LNK-01\nGGGGSGGGGSGS'},
  interpretation:{id:'LNK-01',name:'候选功能解读',scope:'LNK-01 · v1 · 12 aa',file:'LNK-01.md',body:'输入候选 GGGGSGGGGSGS，共 12 个残基，其中 9 个甘氨酸、3 个丝氨酸。来源为教学设计快照，未进行实验验证。'},
  continuation:{id:'CEN-201',name:'DNA 续写示例',scope:'ACGTTCAGGTCA · 1 条 · 输入 12 bp，新增 8 bp',file:'CEN-201.fasta',body:'>CEN-201\nACGTTCAGGTCATACGGTAC'}
};
function teachingConfirm(key,parent=''){
  push({role:'ai',text:'请确认本次分析的输入和参数。',cards:[{t:'teachingConfirm',id:uid('confirm'),key,parent}]});save();render();
}
CARD.teachingConfirm=c=>{
  const item=teachingCases[c.key],run=runs().find(r=>r.confirmation===c.id);
  return '<section class="rw-run-card"><small>输入快照 · 本地演示</small><h3>'+esc(item.name)+'</h3>'+hint(item.scope)+(c.parent?hint('来源运行 '+c.parent):'')+(run?btn('查看运行','run',run.id):btn('开始分析','teachingStart',c.id,'primary'))+'</section>';
};
agentSend=function(){
  const text=(document.getElementById('ask')?.value||S.ask||'').trim();if(!text)return;
  const teaching=/\bP69905\b/i.test(text)?'hemoglobin':/12\s*个?残基/.test(text)&&/连接肽/.test(text)?'linker':/ACGTTCAGGTCA/i.test(text)&&/8\s*bp/i.test(text)?'continuation':'';
  if(teaching){acceptMessage(text);teachingConfirm(teaching);return;}
  if(S.useTools?.includes('数据库检索')){
    acceptMessage(text);
    push({role:'ai',text:searchDatabase(text),usedTools:['数据库检索']});
    save();render();return;
  }
  const refs=runState.refs[sid()]||[];
  const attachments=(S.askFiles||[]).map(n=>({id:'file/'+n,name:n,version:'本次附件',catalog:false}));
  if(/差在哪|差异|比较两次|区别/.test(text)&&(/两次|运行|汇总/.test(text)||refs.some(x=>x.run))){
    const ref=refs.find(x=>x.run),current=getRun(ref?.run)||runs().find(r=>r.session===sid());
    const base=current?.parent?getRun(current.parent):current,child=base&&runs().find(x=>x.parent===base.id);
    acceptMessage(text);push({role:'ai',text:child?'原运行 '+base.id+' 共检查 '+base.entries.length+' 项，完成 '+count(base,'完成')+' 项。重试 '+child.id+' 仅处理原先失败的 '+child.entries.length+' 项，完成 '+count(child,'完成')+' 项。两份表分别保存，成功项未重复处理。':'请先引用一份已有重试记录的汇总表，再比较两次运行。',cards:child?[{t:'reviewRun',id:uid('card'),run:child.id}]:[]});save();render();return;
  }
  if(/多少|几份|几项/.test(text)&&refs.some(x=>x.run)){
    const r=getRun(refs.find(x=>x.run).run);acceptMessage(text);
    push({role:'ai',text:r?('这次运行有 '+r.entries.length+' 项输入，'+runSummary(r)+'。汇总包含 '+count(r,'完成')+' 项。'):'该运行的本地记录暂不可用。'});save();render();return;
  }
  if(/批量|检查|质量|汇总|比较.*矩阵|生成报告|生成图表|画图/.test(text)){
    if(/批量/.test(text)){batchWizard(sid(),text);return;}
    acceptMessage(text);const ready=refs.filter(x=>!x.catalog).concat(attachments);S.askFiles=[];
    const r=record({name:text.slice(0,36),source:'对话分析',session:sid(),entries:ready.map(x=>({name:x.name,version:x.version,status:'完成',records:null})),state:ready.length?'已完成':'待补充',scope:ready.map(x=>x.id).join('、')||'等待输入文件'});
    r.format=/报告/.test(text)?'report':/图表|画图/.test(text)?'chart':'table';
    if(/比较.*矩阵/.test(text)&&ready.length<2){r.state='待补充';r.need='需要两份矩阵文件，目前已引用 '+ready.length+' 份。';}
    push({role:'ai',text:r.need|| (ready.length?'本地演示检查已完成。':'还需要一份输入文件。打开运行可补充演示文件继续。'),cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});save();render();return;
  }
  if(refs.length){acceptMessage(text);push({role:'ai',text:'已引用 '+refs.map(x=>x.name).join('、')+'。'+(refs.some(x=>x.catalog)?'当前引用的是公共目录快照，可查看来源和版本。':'可以查看汇总、检查文件质量，或比较两次运行结果。')});save();render();return;}
  setDraft('');const t=document.getElementById('ask');if(t)t.value=text;S.ask=text;originalSend();
};
function formDialog(name,html,submit,callback){
  const d=document.createElement('dialog');d.className='rw-dialog';d.innerHTML='<form><h2>'+esc(name)+'</h2><div class="rw-dialog-body">'+html+'</div>'+
    '<div class="rw-dialog-actions"><button type="button" class="rw-btn" data-cancel>取消</button><button class="rw-btn primary">'+esc(submit)+'</button></div></form>';
  const opener=document.activeElement;document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();
  d.onclose=()=>{d.remove();if(opener?.isConnected)opener.focus();};d.querySelector('form').onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));d.close();callback(values);};d.showModal();return d;
}
function batchWizard(thread='',text=''){
  const names=weekInputs().slice(0,5).map(e=>e.name).join('\n');
  formDialog('新建批量任务',field('处理方式','<select name="method"><option>文件质量检查（本地演示）</option></select>')+
    field('输入清单（每行一个 CSV、TSV 或 TXT 文件名）','<textarea required rows="5" name="items">'+names+'</textarea>'), '预览条目',v=>{
    const all=v.items.split(/\r?\n/).map(n=>n.trim()).filter(Boolean),seen=new Set();
    const list=all.map(n=>{const valid=/\.(csv|tsv|txt)$/i.test(n)&&!seen.has(n);seen.add(n);return {name:n,valid};}),valid=list.filter(e=>e.valid);
    const d=formDialog('确认批次',hint('有效 '+valid.length+' 项 · 无效 '+(all.length-valid.length)+' 项。仅提交有效条目。')+
      table(['输入','校验'],list.map(e=>tr([esc(e.name),e.valid?'有效':'格式不支持或名称重复'])))+field('批次名称','<input required name="name" value="文件质量批量检查">'), '提交批次',v2=>{
      if(!valid.length)return;
      if(thread){acceptMessage(text);}
      const r=record({name:v2.name,source:'批量执行',batch:uid('BATCH'),session:thread,entries:valid.map(e=>({name:e.name,version:'v1',status:'等待',records:null})),scope:'已确认的文件清单',state:'排队中'});
      r.tool=v.method;
      if(thread)push({role:'ai',text:'批次已进入本地演示队列。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});
      save();if(thread)render();else showRun(r.id);
    });d.querySelector('button.primary').disabled=!valid.length;
  });
}
function showRun(id){
  const r=getRun(id);
  if(r&&!noticeIsRead(r)){markNoticeRead(r);save();}
  if(S.route!=='runview'){ui.origin=S.route;ui.scroll=view.scrollTop;}
  ui.run=id;ui.sampleQuery='';ui.items='全部';ui.limit=30;remember();go('runview');
}
function showPlan(id){if(S.route==='tasklist')ui.scroll=view.scrollTop;ui.plan=id;remember();go('scheduledetail');}
function showList(){remember();go('tasklist');view.scrollTop=ui.scroll||0;}
function noticeRuns(){
  return runs().filter(r=>r.watchReport||(!r.plan&&r.source!=='定时执行'&&(r.batch||r.session||r.parent)));
}
// Preserve reads from the previous inbox, which stored only the run ID.
const noticeReads=runState.noticeReads||=Object.fromEntries(
  (runState.read||[]).map(id=>[id,getRun(id)?.state||''])
);
function noticeIsRead(r){return noticeReads[r.id]===r.state;}
function markNoticeRead(r){noticeReads[r.id]=r.state;}
function noticeSummary(r){
  const done=count(r,'完成'),total=r.entries.length;
  if(r.state==='待补充')return r.need||r.scope||'请补充任务输入。';
  if(r.state==='部分成功'||r.state==='失败'){
    const failed=count(r,'失败'),invalid=count(r,'输入有误');
    const reason=r.entries.find(e=>e.reason)?.reason;
    return [done+' / '+total+' 项完成',failed&&failed+' 项失败',invalid&&invalid+' 项输入有误',reason].filter(Boolean).join(' · ');
  }
  if(r.state==='已完成')return (r.virtualCell||r.artifact?.file)?'结果文件 · '+outputName(r):done+' / '+total+' 项完成';
  if(r.state==='排队中')return total+' 项输入等待执行';
  return done+' / '+total+' 项完成';
}
function notifyPage(){
  const records=noticeRuns().sort((a,b)=>b.at-a.at);
  const groups=[
    ['待处理',['待补充','部分成功','失败']],
    ['进行中',['排队中','运行中']],
    ['已结束',['已完成','已停止']]
  ];
  const sections=groups.map(([label,states])=>{
    const items=records.filter(r=>states.includes(r.state));
    if(!items.length)return '';
    return '<section class="rw-notices"><h2>'+label+' <small>'+items.length+'</small></h2><ul>'+items.map(r=>{
      const unread=!noticeIsRead(r);
      return '<li><button class="rw-notice" type="button" data-rw="run" data-id="'+esc(r.id)+'">'+
        '<span class="rw-notice-dot'+(unread?' unread':'')+'" aria-label="'+(unread?'未读':'已读')+'"></span>'+
        '<span class="rw-notice-body"><span class="rw-notice-title"><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</span>'+
        '<span class="rw-notice-summary">'+esc(noticeSummary(r))+'</span></span>'+
        '<span class="rw-notice-meta">'+esc(r.source)+'<br>提交于 '+stamp(r.at)+'</span></button></li>';
    }).join('')+'</ul></section>';
  }).join('');
  return page(title('通知','',records.some(r=>!noticeIsRead(r))?btn('全部标为已读','readNotices'):'')+
    (sections||hint('暂无任务通知。')));
}
V.runview=runDetail;V.tasklist=taskPage;V.schedules=V.schedulenew=V.scheduledetail=taskPage;V.batchdetail=batchPage;V.runnotices=()=>V.researchdesk();
NAV_PARENT.runview='tasklist';NAVNAME.runview='运行详情';NAVNAME.runnotices='通知';NAV_ROUTE.runview=NAV_ROUTE.runnotices=1;
inboxMenu=()=>go('researchdesk');
inboxUnread=()=>noticeRuns().filter(r=>!noticeIsRead(r)).length;
function mineData(){
  return datasetWorkspace();

}
V.data=()=>page(title('数据库')+'<div class="db-tabs" role="tablist">'+[['mine','我的数据集'],['pub','公共数据集'],['external','综合检索']].map(([key,name])=>'<button role="tab" aria-selected="'+(DBT.tab===key)+'" class="db-tab'+(DBT.tab===key?' on':'')+'" data-dbtab="'+key+'">'+name+'</button>').join('')+'</div>'+(DBT.tab==='pub'?ccList():DBT.tab==='external'?externalSearchPage():mineData()));
cxgAsk=id=>{const x=CXG.rows.find(x=>x.id===id);if(x)addRef({id:'cellxgene/'+id,name:x.t,version:CXG.at||'目录快照',catalog:true});};
scpAsk=id=>{const x=SCP.rows.find(x=>x.f===id);if(x)addRef({id:'scPerturb/'+id,name:x.f,version:SCP.ver||SCP.at||'目录快照',catalog:true});};
// 输入框内的工具选择器与目录使用同一份可用性。
atSkills=()=>sceneTools.map(t=>({k:'review-tool:'+t.key,n:toolDisplayName(t),s:t.scene||'通用工具',kind:'工具'}));
const originalAtPick=atPick;
atPick=function(i){
  const item=AT.list[i];if(!item?.k.startsWith('review-tool:'))return originalAtPick(i);
  const key=item.k.slice(12);
  const el=document.getElementById('ask'),tok=el&&atToken(el);
  if(tok)setDraft(el.value.slice(0,tok.start)+el.value.slice(el.selectionStart));
  AT.open=false;chooseSceneTool(key);
};
toolMenu=el=>menu(el,sceneTools.map(t=>'<button class="menu-i" data-pick="'+t.key+'">'+toolIcon(t.key)+toolNameMarkup(t)+'</button>').join(''),chooseSceneTool);
V.shelf=toolShelf;
const featureNames={chat:'新建对话',tasklist:'任务',data:'数据库',shelf:'专家工具',apikey:'API Key'};
GS_FEATURES.splice(0,GS_FEATURES.length,...GS_FEATURES.filter(f=>['chat','tasklist','data','shelf','apikey'].includes(f.id)));
gsIndex=()=>{
 const rows=GS_FEATURES.map(f=>({kind:'功能',key:'f:'+f.id,label:featureNames[f.id],sub:'侧栏入口',open:f.id==='chat'?newChat:()=>go(f.id),feature:f,hay:[featureNames[f.id],...f.alias].join(' ').toLowerCase()}));
 const add=(kind,id,name,sub,open)=>rows.push({kind,key:id,label:name,sub,open,hay:(name+' '+sub).toLowerCase()});
 SESSIONS.filter(s=>!s.arch).forEach(s=>add('对话','s:'+s.id,s.title,s.at,()=>selectThread(s.id)));
 ALL_DSETS().forEach(d=>add('数据集',d.id,d.name||d.n||d.id,d.id,()=>{DBT.tab='mine';go('data');}));
 for(const [id,name] of [['cxg','CZ CELLxGENE Discover'],['scp','scPerturb']])add('数据集','catalog-'+id,name,'公共目录快照',()=>go(id));
 runs().forEach(r=>{add('运行',r.id,r.name,r.id+' · '+r.state,()=>showRun(r.id));if(count(r,'完成'))add('数据集',outputId(r),outputName(r),r.id,()=>openOutput(r));});
 return rows;
};GS_ORDER.push('运行');
function openOutput(r){if(r.virtualCell){showRun(r.id);return;}const d=formDialog('产物预览',outputPreview(r)+btn('来源运行','run',r.id),'关闭',()=>{});d.querySelector('[data-cancel]').hidden=true;}
const originalKeyPage=V.apikey;
V.apikey=()=>{
 const t=document.createElement('template');t.innerHTML=originalKeyPage();
 const credentials=t.content.querySelector('[data-mvnewkey]').closest('section');
 return settingsLayout('apikey',page(title('平台访问密钥')+credentials.outerHTML+
   platformApiGuide()));

};

function platformApiGuide(){
  const code=value=>'<pre><code>'+esc(value)+'</code></pre>';
  const json=value=>code(JSON.stringify(value,null,2));
  const section=(name,body,open=false)=>'<details class="api-guide-section"'+(open?' open':'')+'><summary>'+esc(name)+'</summary><div>'+body+'</div></details>';
  const run={id:'RUN-001',task_id:'TASK-001',task_type:'batch',status:'partial',completed:2,total:3,parent_run_id:null};
  const endpoint=(method,path,summary)=>'<p><code>'+esc(method+' '+path)+'</code></p><p>'+esc(summary)+'</p>';
  return '<section class="api-guide"><h2>API 文档</h2>'+hint('本原型展示拟定的接口契约。示例地址、凭证和响应仅用于说明调用方式。')+
    section('快速开始与认证','<p>将平台服务地址保存为 DUANYAN_BASE_URL，将新建凭证时显示的完整密钥保存为 DUANYAN_API_KEY。请求使用 HTTPS，并在 Authorization 请求头中传入 Bearer 凭证。</p>'+
      code('curl -H "Authorization: Bearer ${DUANYAN_API_KEY}" "${DUANYAN_BASE_URL}/v1/runs?limit=10"')+
      '<p>先列出执行记录，复制返回的 id 查询详情，再通过该记录的产出列表获取文件。</p>',true)+
    section('任务与定时计划',endpoint('GET','/v1/tasks','列出任务。type 可选 batch（批量任务）或 scheduled（定时任务）。')+
      endpoint('GET','/v1/tasks/{task_id}','获取任务名称和类型。定时任务还返回启用状态、执行周期、时区和下次执行时间。')+
      json({id:'TASK-002',name:'肿瘤免疫微环境文献周报',type:'scheduled',schedule:{enabled:true,frequency:'weekly',weekday:'MON',time:'09:00',timezone:'Asia/Shanghai',next_at:'2026-12-14T09:00:00+08:00'}}))+
    section('查询执行记录',endpoint('GET','/v1/runs','按执行时间倒序返回。可按 task_id、task_type 或 status 筛选。任务类型沿用 batch 和 scheduled。')+
      endpoint('GET','/v1/runs/{run_id}','读取单次执行的状态、完成数和总数。每次重试都有独立 id，parent_run_id 指向发起重试的记录。')+
      json({items:[run],next_cursor:null})+
      '<p>列表接口使用 limit 和 cursor 分页。limit 默认为 20，范围为 1–100。下一页沿用原筛选条件并传入返回的 next_cursor，值为 null 时已到末页。</p>'+
      '<p>状态值：queued 排队中、running 运行中、succeeded 已完成、partial 部分成功、failed 失败、stopped 已停止。</p>')+
    section('重试失败条目',endpoint('POST','/v1/runs/{run_id}/retries','请求体使用 application/json。传入 entry_ids 仅重试指定失败项，传入空对象则重试该次执行的全部失败项。')+
      code('POST /v1/runs/RUN-001/retries\nContent-Type: application/json\nAuthorization: Bearer <平台访问密钥>\n\n{"entry_ids":["ENTRY-003"]}')+
      '<p>返回 201 Created。新记录继承原任务类型，原记录保留。</p>'+json({...run,id:'RUN-002',status:'queued',completed:0,total:1,parent_run_id:'RUN-001'}))+
    section('执行明细与文件下载',endpoint('GET','/v1/runs/{run_id}/entries','查询文件或条目级别的状态。失败条目返回原因，可使用条目 id 发起重试。')+
      json({items:[{id:'ENTRY-003',name:'样本_C.fasta',status:'failed',reason:'文件格式校验失败'}],next_cursor:null})+
      endpoint('GET','/v1/runs/{run_id}/artifacts','列出该次执行已经生成的文件，每项包含 id、filename 和 size_bytes。')+
      endpoint('GET','/v1/artifacts/{artifact_id}/download','使用相同的 Bearer 凭证下载文件。成功时返回文件内容，文件名见 Content-Disposition 响应头。')+
      code('curl -f -H "Authorization: Bearer ${DUANYAN_API_KEY}" "${DUANYAN_BASE_URL}/v1/artifacts/ART-001/download" -o report.md'))+
    section('错误响应',table(['HTTP 状态','含义','处理方式'],[['400','参数无效','检查筛选值、分页参数和条目编号'],['401','凭证无效或已停用','核对完整密钥和启用状态'],['403','无权访问资源','确认任务或文件的访问权限'],['404','资源不存在','核对任务、执行记录或文件编号'],['409','当前状态不支持操作','检查原执行是否包含可重试的失败条目'],['429','请求过于频繁','按 Retry-After 指示的时间重试']].map(tr))+
      json({error:{code:'no_failed_entries',message:'该次执行没有可重试的失败条目。'}}))+'</section>';
}
