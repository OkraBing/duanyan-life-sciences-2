const virtualSession='example-virtual-cell-drug';
const virtualFile='T_cells_drug_A1_predicted.h5ad';
const virtualName='T 细胞药物扰动预测';
const virtualRef=tcellReference();
function virtualSummary(){
  const title='IL7R · CD4 记忆 T 细胞';
  const metrics=[['对照平均表达','1.5'],['扰动后预测平均表达','2.7'],['预测差值','+1.2']];
  const note='示意数值，两组采用相同的归一化尺度。';
  if(S.route==='chat'){
    const values=metrics.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('');
    return '<section class="cell-finding" aria-label="预测表达摘要"><h2>'+title+'</h2><dl>'+values+'</dl><small>'+note+'</small></section>';
  }
  const values=metrics.map(([label,value])=>label+' <b>'+value+'</b>').join('，');
  return '<p><strong>'+title+'</strong><br>'+values+'。<br><small>'+note+'</small></p>';
}
function virtualOutput(r){
  const url=(location.pathname.includes('/mvp/')?'../':'')+'assets/cases/'+virtualFile;
  return '<div class="cell-result" data-output-id="'+esc(r.id)+'">'+virtualSummary()+distributionCard()+
    '<details open class="cell-file"><summary>H5AD 文件概要</summary><p><a href="'+url+'" download>'+virtualFile+'</a><br><small>256 份预测表达谱 × 8 个基因 · 3 个细胞亚型 · '+(predictedTcells.bytes/1024).toFixed(1)+' KB</small></p>'+cellExplorer('predicted')+'</details></div>';
}
function virtualCard(r){
  return '<div class="cell-run"><strong>药物扰动预测</strong>'+tag(r.state)+btn('查看任务','run',r.id,'link')+'</div>'+
    (r.state==='已完成'?virtualOutput(r):hint('正在生成模拟预测表达矩阵。'));
}
CARD.virtualCell=c=>virtualCard(getRun(c.run));
const previousVirtualDetails=V.runview;
V.runview=()=>{
  const r=getRun(ui.run);
  if(!r?.virtualCell)return previousVirtualDetails();
  return page(btn(runBackLabel(),'back','','back')+title(r.name,r.id+' · '+stamp(r.at),tag(r.state))+
    '<section class="rw-panel"><h2>任务输入</h2>'+btn(virtualRef.name+' · v1','tcellOpen','','link')+hint('虚拟细胞· 模拟药物 A1 · 未扰动 T 细胞对照组')+btn('来源对话','thread',r.session)+'</section>'+
    (r.state==='已完成'?virtualOutput(r):hint('任务执行中')));
};
const previousVirtualUser=userMessageBody;
userMessageBody=m=>m.virtualInput?btn(virtualRef.name+' · 数据库 · v1','tcellOpen','','link')+'<p>'+esc(m.text)+'</p>':previousVirtualUser(m);
function virtualRun(session,finished){
  const r=record({name:virtualName,source:'对话分析',session,state:finished?'已完成':'运行中',scope:virtualRef.name,entries:[{name:virtualRef.name,version:'v1',status:finished?'完成':'等待'}]});
  r.virtualCell=true;return r;
}
function virtualReply(r){
  return {role:'ai',text:'我已引用数据库中的 T 细胞对照样本，提交虚拟细胞任务，模拟药物 A1 扰动后的表达变化。',usedTools:['虚拟细胞'],cards:[{t:'virtualCell',id:uid('card'),run:r.id}]};
}
if(!runState.virtualCellExample){
  const old='example-batch-extend',idx=SESSIONS.findIndex(s=>s.id===old);
  if(idx>=0)SESSIONS.splice(idx,1);
  delete CONV[old];delete MV_DIR[old];
  for(const g of chatGroups)g.members=g.members.filter(id=>id!==old);
  for(const r of runs())if(r.session===old)r.session='';
  if(S.sid===old||runState.active===old)S.sid=runState.active=virtualSession;
}
const directVirtual=new URLSearchParams(location.search).get('conversation')===virtualSession;
function restoreVirtualHistory(){
  let changed=false;
  if(!SESSIONS.some(s=>s.id===virtualSession)){
    SESSIONS.unshift({id:virtualSession,title:virtualName,at:nowStamp(),example:true});changed=true;
  }
  let group=chatGroups.find(g=>g.members.includes(virtualSession));
  if(!group){
    group=chatGroups.find(g=>g.name==='虚拟细胞');
    if(!group){group={id:uid('group'),name:'虚拟细胞',members:[],folded:false};chatGroups.unshift(group);}
    group.members.unshift(virtualSession);group.folded=false;changed=true;
  }
  const messages=CONV[virtualSession]||=[];
  const card=messages.flatMap(m=>m.cards||[]).find(c=>c.t==='virtualCell');
  if(!getRun(card?.run)){
    const r=runs().find(x=>x.virtualCell&&x.session===virtualSession)||virtualRun(virtualSession,true);
    if(card)card.run=r.id;
    else messages.unshift({role:'me',virtualInput:true,text:'用这份 T 细胞对照数据预测药物 A1 扰动后的表达变化，给我预测的 H5AD 文件并总结结果。'},virtualReply(r));
    changed=true;
  }
  MV_DIR[virtualSession]='vcell';
  if(directVirtual){
    group.folded=false;S.sid=runState.active=virtualSession;S.ask=runState.drafts[virtualSession]||'';
    const url=new URL(location.href);url.searchParams.delete('conversation');history.replaceState(null,'',url);changed=true;
  }
  if(changed||!runState.virtualCellExample){runState.virtualCellExample=true;LS.set('chat_groups',chatGroups);save();keepNow();}
}
restoreVirtualHistory();
const previousVirtualSend=agentSend;
agentSend=function(){
  const prompt=(document.querySelector('#ask')?.value||S.ask||'').trim();
  if(!(runState.refs[sid()]||[]).some(ref=>ref.id===virtualRef.id)||!/(药物|扰动)/.test(prompt))return previousVirtualSend();
  ensureThread(virtualName);
  const r=virtualRun(sid(),false);
  push({role:'me',text:prompt,virtualInput:true});push(virtualReply(r));
  S.ask='';runState.refs[sid()]=[];runState.drafts[sid()]='';saveDrafts();save();render();
};
setInterval(()=>{
  const pending=runs().filter(r=>r.virtualCell&&r.state==='运行中'&&Date.now()-r.at>=2000);
  if(!pending.length)return;
  for(const r of pending){r.state='已完成';r.entries[0].status='完成';}
  save();render();
},1000);
