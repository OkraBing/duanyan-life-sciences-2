const originalChat=V.chat, originalComposer=composer, originalSend=agentSend, originalNew=newChat;
const directions={protein:'蛋白质',darkvirome:'病毒暗物质',vcell:'虚拟细胞',resist:'基因序列分析',sleep:'脑机理'};
mvModeName=k=>directions[k]||'通用';
MV_DEMO_CHATS.forEach(([k],i)=>MV_DIR['mvdemo-'+i]=k);
const baseOutBar=outBar;
outBar=function(inline){
  if(inline||S.route!=='chat')return baseOutBar(inline);
  const artifacts=runs().filter(r=>r.session===sid()&&count(r,'完成'));
  if(!artifacts.length&&!convDocs().length)return '';
  return (convDocs().length?baseOutBar(true):'')+(artifacts.length?'<details class="rw-thread-files"><summary>本次对话的产出（'+artifacts.length+'）</summary>'+artifacts.map(r=>btn(outputName(r),'output',r.id)).join('')+'</details>':'');
};
const previousSnap=keepSnap;
keepSnap=(bodyLimit,sessionLimit)=>previousSnap(bodyLimit,Math.max(sessionLimit,SESSIONS.length));
const examples=[['建立每周质量汇总',weeklyText],['检查一批数据文件','批量检查数据文件的质量'],['比较两次运行结果','比较两次运行结果']];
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
  const x=SESSIONS.find(x=>x.id===sid()),msgs=convOf();
  if(msgs.length)return '<div class="rw-chat-title"><strong>'+esc(x?.title||'研究对话')+'</strong></div>'+originalChat();
  const label=x?(x.groupDraft||runState.drafts[sid()]||runState.refs[sid()]?.length?'尚未发送的草稿':'历史内容暂不可用'):'';
  return '<div class="rw-home"><div class="rw-home-inner">'+(label?'<p class="rw-draft-state">'+esc(label)+'</p>':'')+'<h1>'+esc(x?.title||'你想分析什么？')+'</h1>'+
    composer()+'<div class="rw-examples">'+examples.map(([text,value])=>btn(text,'example',value)).join('')+'</div></div></div>';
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
  for(const r of CXG.rows)collect('CZ CELLxGENE Discover',r.t,[r.id,r.org,r.tis,r.dis,r.asy,r.cite]);
  for(const r of SCP.rows)collect('scPerturb',r.f,[r.t,r.pt,r.org,r.meth,r.tis,r.dis]);
  if(!matches.length)return '我的数据集和本地公共目录快照中没有找到「'+query+'」。可换用数据集名称、编号或关键词。';
  const preview=matches.slice(0,10);
  return '我的数据集和本地公共目录快照共匹配 '+matches.length+' 条'+(preview.length<matches.length?'，以下为前 '+preview.length+' 条':'')+'。\n\n'+preview.join('\n');
}
agentSend=function(){
  const text=(document.getElementById('ask')?.value||S.ask||'').trim();if(!text)return;
  if(S.useTools?.includes('数据库检索')){
    acceptMessage(text);
    push({role:'ai',text:searchDatabase(text),usedTools:['数据库检索']});
    save();render();return;
  }
  const refs=runState.refs[sid()]||[];
  const attachments=(S.askFiles||[]).map(n=>({id:'file/'+n,name:n,version:'本次附件',catalog:false}));
  if(/每周|每星期|每天/.test(text)){
    acceptMessage(text);const p=weeklyPlan(),day=text.match(/(?:每周|每星期)([一二三四五六日天])/),hour=text.match(/(\d{1,2})\s*(?:点|[:：时])\s*(\d{1,2})?/);
    p.period=text.includes('每天')?'daily':'weekly';if(day)p.weekday=Math.max(0,'日一二三四五六'.indexOf(day[1]));
    if(hour)p.time=String(Math.min(23,Number(hour[1])+(/下午|晚上/.test(text)&&Number(hour[1])<12?12:0))).padStart(2,'0')+':'+String(Math.min(59,Number(hour[2]||0))).padStart(2,'0');
    if(!/质量|汇总/.test(text))p.name=text.slice(0,30);p.content=text;p.sources=refs.map(x=>x.name).join('、')||(/上周/.test(text)?'上周新增的数据文件':'示例文件清单');
    push({role:'ai',text:'请确认数据范围、执行时间和预期产出。启用后可查看一次已发生的演示运行。',cards:[{...p,t:'reviewPlan',scope:p.sources,plan:p.id}]});save();render();return;
  }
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
function confirmPlan(id){
  const c=convOf().flatMap(m=>m.cards||[]).find(c=>c.t==='reviewPlan'&&c.id===id);if(!c||getPlan(id))return;
  const {t,plan,scope,...p}=c;runState.plans[id]=p;const r=makeWeek(p,sid());
  push({role:'ai',text:'计划已启用。以下是按当前配置回放的一次历史演示运行。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});save();render();
}
function formDialog(name,html,submit,callback){
  const d=document.createElement('dialog');d.className='rw-dialog';d.innerHTML='<form><h2>'+esc(name)+'</h2>'+html+
    '<div class="rw-dialog-actions"><button type="button" class="rw-btn" data-cancel>取消</button><button class="rw-btn primary">'+esc(submit)+'</button></div></form>';
  const opener=document.activeElement;document.body.append(d);d.querySelector('[data-cancel]').onclick=()=>d.close();
  d.onclose=()=>{d.remove();if(opener?.isConnected)opener.focus();};d.querySelector('form').onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));d.close();callback(values);};d.showModal();return d;
}
function planForm(id){
  const p=getPlan(id)||weeklyPlan(),input=(name,v,type='text')=>'<input required name="'+name+'" type="'+type+'" value="'+esc(v||'')+'">';
  const values=(list,v)=>list.map(([k,n])=>'<option value="'+k+'" '+(String(k)===String(v)?'selected':'')+'>'+n+'</option>').join('');
  formDialog(id?'修改计划':'新建定时计划',field('计划名称',input('name',p.name))+field('任务说明',input('content',p.content))+field('数据范围',input('sources',p.sources))+
    field('周期','<select name="period">'+values(Object.entries(ST_PERIODS),p.period)+'</select>')+
    '<div class="rw-form-row">'+field('星期','<select name="weekday">'+values([...('日一二三四五六')].map((n,i)=>[i,'周'+n]),p.weekday)+'</select>')+
    field('时间',input('time',p.time,'time'))+'</div>'+field('时区','<select name="zone">'+options(ST_ZONES,p.zone)+'</select>')+
    field('每月日期','<input name="monthday" type="number" min="1" max="31" value="'+(p.monthday||1)+'">')+
    field('单次执行日期','<input name="date" type="date" value="'+esc(p.date||'')+'">')+hint('产出为质量汇总表。调度使用本地演示数据。'), '保存计划',v=>{
      const next={...p,...v,weekday:Number(v.weekday),monthday:Number(v.monthday)};
      if(!persistPlan(next))return;if(!id&&next.content===weeklyText)makeWeek(next,'');save();showPlan(next.id);
    });
  const d=document.querySelector('.rw-dialog[open]'),sel=d.querySelector('[name=period]');
  const update=()=>{for(const [k,v] of [['weekday','weekly'],['monthday','monthly'],['date','once']]){const el=d.querySelector('[name='+k+']');el.closest('label').hidden=sel.value!==v;el.required=sel.value===v;}};sel.onchange=update;update();
}
function batchWizard(thread='',text=''){
  const names=weekInputs().slice(0,5).map(e=>e.name).join('\n');
  formDialog('新建批量任务',field('处理方式','<select name="method"><option>文件质量检查（本地演示）</option></select>')+
    field('输入清单（每行一个 CSV、TSV 或 TXT 文件名）','<textarea required rows="5" name="items">'+names+'</textarea>'), '预览条目',v=>{
    const all=v.items.split(/\r?\n/).map(n=>n.trim()).filter(Boolean),seen=new Set();
    const list=all.map(n=>{const valid=/\.(csv|tsv|txt)$/i.test(n)&&!seen.has(n);seen.add(n);return {name:n,valid};}),valid=list.filter(e=>e.valid);
    const d=formDialog('确认批次',hint('有效 '+valid.length+' 项 · 无效 '+(all.length-valid.length)+' 项。仅提交有效条目。')+
      table(['输入','校验'],list.map(e=>tr([esc(e.name),e.valid?'有效':'格式不支持或名称重复'])))+field('批次名称','<input required name="name" value="文件质量批量检查">'), '提交批次',v2=>{
      if(thread){acceptMessage(text);}
      const r=record({name:v2.name,source:'批量执行',batch:uid('BATCH'),session:thread,entries:valid.map(e=>({name:e.name,version:'v1',status:'等待',records:null})),scope:'已确认的文件清单',state:'排队中'});
      r.tool=v.method;
      if(thread)push({role:'ai',text:'批次已进入本地演示队列。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});
      save();if(thread)render();else showRun(r.id);
    });d.querySelector('button.primary').disabled=!valid.length;
  });
}
function showRun(id){
  if(S.route!=='runview'){ui.origin=S.route;ui.scroll=view.scrollTop;}
  ui.run=id;ui.items='全部';ui.limit=30;remember();go('runview');
}
function showPlan(id){if(S.route==='tasklist')ui.scroll=view.scrollTop;ui.plan=id;remember();go('scheduledetail');}
function showList(){remember();go('tasklist');view.scrollTop=ui.scroll||0;}
function notifyPage(){return page(title('通知','本地演示 · 需要处理的运行')+runTable(runs().filter(r=>['部分成功','失败','待补充'].includes(r.state)))+'<h2>运行动态</h2>'+runTable(runs().filter(r=>r.state==='已完成'&&(r.parent||getPlan(r.plan)?.notify))));}
V.runview=runDetail;V.tasklist=taskPage;V.scheduledetail=planPage;V.batchdetail=batchPage;V.runnotices=notifyPage;
NAV_PARENT.runview='tasklist';NAVNAME.runview='运行详情';NAVNAME.runnotices='通知';NAV_ROUTE.runview=NAV_ROUTE.runnotices=1;
inboxMenu=()=>go('runnotices');
inboxUnread=()=>runs().filter(r=>['部分成功','失败','待补充'].includes(r.state)&&!runState.read.includes(r.id)).length;
function mineData(){
  const outputs=runs().filter(r=>count(r,'完成')>0).sort((a,b)=>b.at-a.at);
  const mine=ALL_DSETS(); 
  return (outputs.length?table(['名称','来源运行','版本','状态'],outputs.map(r=>tr([
    btn(outputName(r),'output',r.id,'link'),btn(r.id,'run',r.id,'link'),'v1',tag('可引用')]))):hint('暂无分析产出。'))+
    (mine.length?table(['已添加的数据','编号 / 版本','就绪状态','操作'],mine.map(d=>tr([esc(d.n||d.name||d.id),esc(d.id)+' · '+esc(d.fp||d.at||'v1'),esc(dsSt(d)[0]),btn('引用到当前对话','refDataset',d.id)]))):'');
}
const originalData=V.data;
V.data=()=>DBT.tab==='pub'?originalData():page(title('数据库')+'<div class="db-tabs"><button class="db-tab" data-dbtab="pub">公共数据源</button><button class="db-tab on" data-dbtab="mine">我的数据集</button></div>'+mineData());
cxgAsk=id=>{const x=CXG.rows.find(x=>x.id===id);if(x)addRef({id:'cellxgene/'+id,name:x.t,version:CXG.at||'目录快照',catalog:true});};
scpAsk=id=>{const x=SCP.rows.find(x=>x.f===id);if(x)addRef({id:'scPerturb/'+id,name:x.f,version:SCP.ver||SCP.at||'目录快照',catalog:true});};
// 输入框内的工具选择器与目录使用同一份可用性。
atSkills=()=>sceneTools.map(t=>({k:'review-tool:'+t.key,n:t.name,s:t.scene||'通用工具',kind:'工具'}));
const originalAtPick=atPick;
atPick=function(i){
  const item=AT.list[i];if(!item?.k.startsWith('review-tool:'))return originalAtPick(i);
  const key=item.k.slice(12);
  const el=document.getElementById('ask'),tok=el&&atToken(el);
  if(tok)setDraft(el.value.slice(0,tok.start)+el.value.slice(el.selectionStart));
  AT.open=false;chooseSceneTool(key);
};
toolMenu=el=>menu(el,sceneTools.map(t=>'<button class="menu-i" data-pick="'+t.key+'">'+toolIcon(t.key)+esc(t.name)+'</button>').join(''),chooseSceneTool);
V.shelf=toolShelf;
const featureNames={chat:'新建对话',tasklist:'任务',data:'数据库',shelf:'工具',apikey:'API Key'};
GS_FEATURES.splice(0,GS_FEATURES.length,...GS_FEATURES.filter(f=>['chat','tasklist','data','shelf','apikey'].includes(f.id)));
gsIndex=()=>{
 const rows=GS_FEATURES.map(f=>({kind:'功能',key:'f:'+f.id,label:featureNames[f.id],sub:'侧栏入口',open:f.id==='chat'?newChat:()=>go(f.id),feature:f,hay:[featureNames[f.id],...f.alias].join(' ').toLowerCase()}));
 const add=(kind,id,name,sub,open)=>rows.push({kind,key:id,label:name,sub,open,hay:(name+' '+sub).toLowerCase()});
 SESSIONS.filter(s=>!s.arch).forEach(s=>add('对话','s:'+s.id,s.title,s.at,()=>selectThread(s.id)));
 plans().forEach(p=>add('定时任务',p.id,p.name,stPlan(p),()=>showPlan(p.id)));
 ALL_DSETS().forEach(d=>add('数据集',d.id,d.name||d.n||d.id,d.id,()=>{DBT.tab='mine';go('data');}));
 for(const [id,name] of [['cxg','CZ CELLxGENE Discover'],['scp','scPerturb']])add('数据集','catalog-'+id,name,'公共目录快照',()=>go(id));
 runs().forEach(r=>{add('运行',r.id,r.name,r.id+' · '+r.state,()=>showRun(r.id));if(count(r,'完成'))add('数据集',outputId(r),outputName(r),r.id,()=>openOutput(r));});
 return rows;
};GS_ORDER.push('运行');
function openOutput(r){const d=formDialog('产物预览',outputPreview(r)+btn('来源运行','run',r.id),'关闭',()=>{});d.querySelector('[data-cancel]').hidden=true;}
const originalKeyPage=V.apikey;
V.apikey=()=>{
 const t=document.createElement('template');t.innerHTML=originalKeyPage();
 const credentials=t.content.querySelector('[data-mvnewkey]').closest('section');
 credentials.querySelector('h2').textContent='演示凭证';
 credentials.querySelector('[data-mvnewkey]').textContent='新建演示凭证';
 const empty=credentials.querySelector('.mv-empty p');if(empty)empty.textContent='创建本地示例凭证，预览管理操作。';
 return settingsLayout('apikey',page(title('平台访问密钥','供外部程序访问端砚。当前为本地演示，示例密钥仅用于预览。')+credentials.outerHTML+
   '<h2>访问范围</h2>'+hint('读取示例运行及汇总表。当前科研工具的接入状态可在工具目录查看。')+
   '<h2>调用示例</h2><pre class="rw-panel">GET /v1/runs/RUN-WEEKLY-01\nAuthorization: Bearer dy_demo_preview_only</pre>'));
};
