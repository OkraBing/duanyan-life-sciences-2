// 执行记录与产物以运行 ID 为主键。演示重试追加一条记录，保留原输入快照。
const weeklyText = '每周一上午 9 点，把上周新增的数据文件做一份质量汇总';
const weeklyName = '每周数据质量汇总';
const runState = LS.get('research_runs_v1', {runs:[], drafts:{}, refs:{}, plans:{}, read:[]});
function savedView(){
  try{return JSON.parse(sessionStorage.getItem('dy_run_view')||'{}');}catch{return {};}
}
const ui = Object.assign({tab:'批量任务',query:'',status:'全部',source:'全部',items:'全部',scroll:0},savedView());
if(ui.tab==='运行记录')ui.tab='执行记录';
ui.source=({'批量执行':'批量任务','定时执行':'定时任务'})[ui.source]||(['批量任务','定时任务'].includes(ui.source)?ui.source:'全部');
if(!['执行记录','批量任务','定时任务'].includes(ui.tab))Object.assign(ui,{tab:'批量任务',status:'全部',source:'全部'});
if(ui.tab==='执行记录')ui.tab='批量任务';
if(!Array.isArray(ui.statuses))ui.statuses=ui.status==='异常待处理'?['部分成功','失败']:['排队中','运行中','已完成','部分成功','失败','已停止','已启用','已暂停'].includes(ui.status)?[ui.status]:[];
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
const outputName = r => r.virtualCell ? virtualFile : r.artifact?.file || (r.parent?'重试汇总':r.name)+(r.format==='report'?'.md':r.format==='chart'?'分布图.svg':'表.csv');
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
  if(runState.runs.some(r=>r.id==='RUN-b4'&&r.batch==='b4'&&r.scope==='vOTU 表未接入，该批次无法提交')){
    runState.runs=runState.runs.filter(r=>!(r.id==='RUN-b4'&&r.batch==='b4'&&r.scope==='vOTU 表未接入，该批次无法提交'));save();
  }
  if(!runState.initialized){
    for(const b of MV_BATCH){
      const states={running:'运行中',done:'已完成',partial:'部分成功',blocked:'待补充',queued:'排队中'};
      const entries=Array.from({length:b.all},(_,i)=>({name:'条目 '+(i+1),version:'示例 v1',status:i<b.done?'完成':i<b.done+b.fail?'失败':'等待',reason:i>=b.done&&i<b.done+b.fail?b.note:'',records:null}));
      record({id:'RUN-'+b.id,name:b.n,source:'批量执行',batch:b.id,state:states[b.st],entries,scope:b.note,at:Date.now()-3600000});
    }
    runState.initialized=true;save();
  }
  for(const r of runs().filter(r=>r.batch&&r.state==='待补充')){
    for(const e of r.entries.filter(e=>e.status!=='完成')){
      e.status='失败';e.reason||=r.need||'输入数据不可用';
    }
    r.state=count(r,'完成')?'部分成功':'失败';
    save();
  }
  if(!location.hash)S.route='chat';
  if(!runState.teachingHistory){
    SESSIONS.length=0;
    for(const key of Object.keys(CONV))delete CONV[key];
    chatGroups.length=0;
    LS.set('chat_groups',chatGroups);
    LS.set('chat_groups_seeded_v1',true);
    runState.drafts={};runState.refs={};LS.set('review_drafts',{});
    for(const run of runs())run.session='';
    const examples=[
      ['hemoglobin','人血红蛋白 α 链的功能','https://www.uniprot.org/uniprotkb/P69905/entry\n解释这条蛋白质的功能'],
      ['linker','设计并解读教学连接肽','给教学演示生成一条 12 个残基、富含甘氨酸和丝氨酸的连接肽。'],
      ['continuation','查看 DNA 续写示例','用 CEN-201 教学示例展示输入段和新增段。']
    ];
    for(const [key,title,question] of examples){
      const session='example-'+key;
      SESSIONS.push({id:session,title,at:nowStamp(),example:true});
      MV_DIR[session]=key==='continuation'?'resist':'protein';
      const messages=CONV[session]=[];
      let parent='';
      for(const step of key==='linker'?[key,'interpretation']:[key]){
        const item=teachingCases[step],id='RUN-EXAMPLE-'+step;
        const run=record({id,session,name:item.name,scope:item.scope,source:'对话分析',state:'已完成',entries:[{name:item.id,version:'v1',status:'完成',records:1}]});
        run.artifact={...item,sourceRun:parent};
        messages.push({role:'me',text:parent?'请解读刚才生成的 LNK-01。':question},
          {role:'ai',text:item.scope,cards:[{t:'reviewRun',id:'card-'+step,run:id}]});
        parent=id;
      }
    }
    S.sid=runState.active=SESSIONS[0].id;S.ask='';S.askFiles=[];S.useTools=[];
    runState.teachingHistory=true;save();keepNow();
  }
  runState.active=LS.get('review_active',runState.active);
  if(runState.active){S.sid=runState.active;S.ask=runState.drafts[sid()]||'';}
}
function retryRun(r,items=r.entries){
  const entries=items.filter(e=>e.status==='失败').map(e=>({...e,status:'完成',reason:''}));
  if(!entries.length)return null;
  const retry=record({name:r.name,session:r.session,batch:r.batch,plan:r.plan,parent:r.id,source:'重试',entries,state:'已完成',scope:r.scope});
  if(r.session)convOf(r.session).push({role:'ai',text:'失败项的演示重试已完成。',cards:[{t:'reviewRun',id:uid('card'),run:retry.id}]});
  save();return retry;
}
function selectThread(id){
  setHistoryUpdate(id,false);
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
