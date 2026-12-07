// 执行记录与产物以运行 ID 为主键。演示重试追加一条记录，保留原输入快照。
const weeklyText = '每周一上午 9 点，把上周新增的数据文件做一份质量汇总';
const weeklyName = '每周数据质量汇总';
const runState = LS.get('research_runs_v1', {runs:[], drafts:{}, refs:{}, plans:{}, read:[]});
function savedView(){
  try{return JSON.parse(sessionStorage.getItem('dy_run_view')||'{}');}catch{return {};}
}
const ui = Object.assign({tab:'定时任务',query:'',status:'全部',source:'全部',items:'全部',scroll:0},savedView());
let managing = false, selected = new Set();
// 草稿逐字保存到独立的小记录，输入时无需重写所有运行条目。
Object.assign(runState.drafts,LS.get('review_drafts',{}));
const saveDrafts=()=>{LS.set('review_drafts',runState.drafts);LS.set('review_active',sid());keepSoon();};
const save = () => { LS.set('research_runs_v1',runState);LS.set('review_active',runState.active||'');keepSoon(); };
const remember = () => sessionStorage.setItem('dy_run_view',JSON.stringify(ui));
const uid = prefix => prefix+'-'+crypto.randomUUID().slice(0,8);
const sid = () => S.sid || 'new';
const runs = () => runState.runs;
const getRun = id => runs().find(r=>r.id===id);
const plans = () => Object.values(runState.plans).reverse().concat(scItems());
const getPlan = id => plans().find(p=>p.id===id);
const related = (key,id) => runs().filter(r=>r[key]===id);
const count = (r,status) => r.entries.filter(e=>e.status===status).length;
const outputId = r => 'OUT-'+r.id;
const outputName = r => (r.parent?'重试汇总':r.name)+(r.format==='report'?'.md':r.format==='chart'?'分布图.svg':'表.csv');
const stamp = time => new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(time));
function weekInputs(){
  return Array.from({length:20},(_,i)=>({name:'file_'+String(i+1).padStart(2,'0')+'.csv',version:'v1',status:i<18?'完成':'失败',reason:i===18?'文件读取超时':i===19?'索引暂不可用':'',records:120+i*13}));
}
function record({name,source,session='',plan='',batch='',parent='',entries=[],state,at=Date.now(),id=uid('RUN'),scope='本地演示输入'}){
  const r={id,name,source,session,plan,batch,parent,entries,state,at,scope};
  runs().unshift(r);return r;
}
function makeWeek(p,session){
  const prior=stNext(p,Date.now()-8*86400000);
  return record({name:p.name,source:'定时执行',session,plan:p.id,batch:uid('BATCH'),entries:weekInputs(),state:'部分成功',at:prior||Date.now(),scope:p.sources});
}
function weeklyPlan(){
  return {...stBlank(),id:uid('PLAN'),name:weeklyName,content:weeklyText,sources:'上周新增的数据文件',period:'weekly',weekday:1,time:'09:00',zone:'Asia/Shanghai',enabled:true,example:true};
}
function seedReview(){
  mvSeedDemo();
  if(!runState.initialized){
    const p=weeklyPlan();p.id='PLAN-WEEKLY-DEMO';runState.plans[p.id]=p;
    const r=makeWeek(p,'weekly-review');r.id='RUN-WEEKLY-01';r.batch='BATCH-WEEKLY-01';
    SESSIONS.unshift({id:'weekly-review',title:weeklyName,at:new Date(r.at).toLocaleDateString('sv-SE')+' 09:00',example:true});
    CONV['weekly-review']=[{role:'me',text:weeklyText},{role:'ai',text:'上周的文件已完成首轮检查，可以先查看汇总。',cards:[{t:'reviewRun',id:'weekly-card',run:r.id}]}];
    for(const b of MV_BATCH){
      const states={running:'运行中',done:'已完成',partial:'部分成功',blocked:'待补充',queued:'排队中'};
      const entries=Array.from({length:b.all},(_,i)=>({name:'条目 '+(i+1),version:'示例 v1',status:i<b.done?'完成':i<b.done+b.fail?'失败':'等待',reason:i>=b.done&&i<b.done+b.fail?b.note:'',records:null}));
      record({id:'RUN-'+b.id,name:b.n,source:'批量执行',batch:b.id,state:states[b.st],entries,scope:b.note,at:r.at-3600000});
    }
    for(const t of scItems().filter(t=>t.example)){
      scRuns(t).forEach((history,i)=>{const n=Number(history.say.match(/\d+/)?.[0]||0),failed=history.k==='is-err';
        const entries=Array.from({length:failed?1:n},(_,j)=>({name:'记录 '+(j+1),status:failed?'失败':'完成',version:'示例 v1',reason:failed?history.say:'',records:null}));
        record({id:'RUN-'+t.id+'-'+i,name:t.name,source:'定时执行',plan:t.id,entries,state:failed?'失败':'已完成',scope:history.say,at:Date.now()-(i+1)*(t.period==='weekly'?7:1)*86400000});
      });
    }
    runState.initialized=true;save();
  }
  const initialRun=getRun('RUN-b1');if(initialRun&&!initialRun.session)initialRun.session='S-09';
  const x=SESSIONS.find(x=>x.id==='S-09');
  if(x&&!convOf(x.id).length){
    CONV[x.id]=[{role:'me',text:x.q||x.title},{role:'ai',text:'演示记录：已整理实测表的样本编号、测量值和单位。当前批次保留了逐条处理状态，可以打开运行检查已完成及失败的条目。',cards:[{t:'reviewRun',id:'sample-R5',run:'RUN-b1'}]}];
  }
  if(!location.hash)S.route='chat';
  // 仅为内置示例补正文，保留用户草稿和已有消息。
  const sampleText={
    'S-08':'已把候选表的编号与原始输入版本对应。可以先检查缺失列，再查看批量运行中的已完成条目。',
    'S-07':'这次对话保留了送检清单的整理要求。待补充样本文件后，可检查重复编号并汇总结果。',
    'S-06':'本次会话登记了检索任务和输入文件名。演示队列中的批次保留了提交状态，可在任务页查看。',
    'S-05':'这是一条历史任务示例。上次停在核对输入文件及其版本，尚无计算产出。',
    'S-04':'已登记待分析文件。结构工具尚未接入，可在工具目录查看其输入与输出示例。',
    'S-03':'已记录分组对照需求。下一步可引用表达矩阵和分组表，核对两份文件的样本编号。',
    'S-02':'已保存这次研究提问。任务仍缺少输入资料，当前没有计算产出。',
    'S-01':'已保存研究需求及其方向。该工具处于未接入状态，目录中可以查看静态示例。',
    'mvdemo-0':'上次检查发现目录引用缺少输入版本，相关批次停在待补充状态。可以先核对文件清单。',
    'mvdemo-3':'已保存区间清单的整理要求。尚未引用数据表，本次会话没有可下载的计算结果。',
    'mvdemo-1':'示例评审记录使用同一测试集与基线作比较。尚未提供两组指标，当前可继续补充表格。',
    'mvdemo-2':'已记录两种划分方式。下一步可引用训练集与测试集清单，检查重复的样本编号。',
    'mvdemo-4':'已记录需要复核的睡眠分期。可补充标注版本和分期统计表，核对分母及缺失项。'
  };
  for(const [id,reply] of Object.entries(sampleText)){
    const s=SESSIONS.find(s=>s.id===id);
    if(s&&!convOf(id).length&&!runState.drafts[id])CONV[id]=[{role:'me',text:s.q||s.title},{role:'ai',text:'演示记录：'+reply}];
  }
  runState.active=LS.get('review_active',runState.active);
  if(runState.active){S.sid=runState.active;S.ask=runState.drafts[sid()]||'';}
}
function retryRun(r){
  const existing=runs().find(x=>x.parent===r.id);
  if(existing)return existing;
  const entries=r.entries.filter(e=>e.status==='失败').map(e=>({...e,status:'完成',reason:''}));
  if(!entries.length)return null;
  const retry=record({name:r.name,session:r.session,batch:r.batch,plan:r.plan,parent:r.id,source:'重试',entries,state:'已完成',scope:r.scope});
  if(r.session)convOf(r.session).push({role:'ai',text:'失败项的演示重试已完成。',cards:[{t:'reviewRun',id:uid('card'),run:retry.id}]});
  save();return retry;
}
function selectThread(id){
  S.sid=id;S.ask=runState.drafts[id]||'';S.useTools=[];S.useDocs=[];S.askFiles=[];S.outOpen=false;
  const x=SESSIONS.find(x=>x.id===id);
  S.bind=x?.pid||null;if(x?.pid)S.pid=x.pid;
  runState.active=id;save();go('chat');
}
function ensureThread(title){
  if(!S.sid)S.sid='new';
  let x=SESSIONS.find(x=>x.id===sid());
  if(!x){x={id:sid(),title,at:nowStamp(),pid:null};SESSIONS.unshift(x);}
  if(x.groupDraft){x.title=title;delete x.groupDraft;}
  x.at=nowStamp();runState.active=sid();return x;
}
function addRef(ref,thread){
  if(thread)selectThread(thread);
  const key=sid(),refs=runState.refs[key]||(runState.refs[key]=[]);
  if(!refs.some(x=>x.id===ref.id))refs.push(ref);
  ensureThread('数据分析草稿');save();go('chat');document.getElementById('ask')?.focus();
}
function referenceOutput(r){
  if(!r.session){
    newChat();r.session=sid();ensureThread(r.name);
    convOf().push({role:'ai',text:'这份汇总来自以下运行。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]});
  }
  addRef({id:outputId(r),name:outputName(r),version:'v1',run:r.id},r.session);
}
function persistPlan(p){
  if(runState.plans[p.id])runState.plans[p.id]=p;
  else if(scItems().some(x=>x.id===p.id)){if(!stPersist(scItems().map(x=>x.id===p.id?p:x)))return false;}
  else runState.plans[p.id]=p;
  save();return true;
}
