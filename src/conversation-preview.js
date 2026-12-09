// 只汇总对话里留下的引用、任务卡与运行记录。
function conversationDetails(session){
  const tools=new Set(),tasks=new Set(),sources=new Set(),linkedRuns=new Set();
  const add=(set,value)=>{if(typeof value==='string' && value.trim() && !(set===tools&&['证据链检索','Evidence Search','eviden'].includes(value)))set.add(value.trim());};
  const messages=CONV[session.id]||[];
  let updated=session.at;
  const addPlan=p=>{
    if(!p)return;
    add(tasks,p.name);add(sources,p.sources);
  };
  for(const ref of runState.refs[session.id]||[])add(sources,ref.name);
  for(const msg of messages){
    for(const name of msg.usedTools||[])add(tools,toolDisplayName(name));
    if(msg.at && (!/^\d{4}-/.test(updated)||msg.at>updated))updated=msg.at;
    for(const name of msg.sources||[])add(sources,name);
    if(!msg.sources && msg.role==='me'){
      const legacy=msg.text?.match(/\n引用：([^\n]+)$/);
      if(legacy)for(const ref of legacy[1].split('、'))add(sources,ref.split(' · ')[0]);
    }
    for(const step of msg.cot?.steps||[]){
      if(step.k==='tool' && step.st==='ok')add(tools,toolDisplayName(step.n));
    }
    for(const card of msg.cards||[]){
      if(card.t==='reviewRun')linkedRuns.add(card.run);
      if(card.t==='reviewPlan')addPlan(getPlan(card.plan)||card);
    }
  }
  for(const run of runs()){
    if(run.session!==session.id && !linkedRuns.has(run.id))continue;
    const batch=mvBatchBy(run.batch),plan=run.plan && getPlan(run.plan);
    add(tasks,plan?.name||run.name);
    add(tools,toolDisplayName(run.tool||batch?.tool));
    addPlan(plan);
    if(run.source==='对话分析'||(run.source==='批量执行'&&!batch)){
      for(const entry of run.entries)add(sources,entry.name);
    }
  }
  return {tools,tasks,sources,updated:updated||'暂无记录'};
}

function installConversationPreview(){
  const side=document.getElementById('side');
  const tip=document.createElement('div');
  tip.id='conversation-preview';tip.setAttribute('role','tooltip');tip.hidden=true;
  document.body.append(tip);
  let anchor=null,timer;
  function close(){
    clearTimeout(timer);
    anchor?.removeAttribute('aria-describedby');
    tip.hidden=true;anchor=null;
  }
  function show(button){
    const s=SESSIONS.find(x=>x.id===button.dataset.historyOpen);
    if(!s||!button.isConnected||!button.getClientRects().length)return close();
    const {tools,tasks,sources,updated}=conversationDetails(s);
    const field=(label,values,empty)=>'<dt>'+label+'</dt><dd>'+
      (values.size?[...values].map(v=>'<span>'+esc(v)+'</span>').join(''):'<span class="preview-empty">'+empty+'</span>')+'</dd>';
    tip.innerHTML='<h2>'+esc(s.title||'未命名对话')+'</h2><dl>'+
      field('使用的工具',tools,'暂无使用记录')+field('关联的任务',tasks,'未关联')+
      field('关联的数据源',sources,'未关联')+'</dl><footer><span>更新时间</span><time>'+esc(updated)+'</time></footer>';
    tip.hidden=false;tip.scrollTop=0;
    const rect=button.getBoundingClientRect(),edge=side.getBoundingClientRect().right+6;
    const x=Math.max(8,Math.min(edge,innerWidth-tip.offsetWidth-8));
    const y=edge+tip.offsetWidth<=innerWidth?rect.top-6:rect.bottom+6;
    tip.style.left=x+'px';
    tip.style.top=Math.max(8,Math.min(y,innerHeight-tip.offsetHeight-8))+'px';
    button.setAttribute('aria-describedby',tip.id);
  }
  function schedule(e){
    const button=e.target.closest('#mvSidebarHistory [data-history-open]');
    if(!button || e.pointerType==='touch')return;
    clearTimeout(timer);
    if(button===anchor&&!tip.hidden)return;
    close();anchor=button;
    if(e.type==='focusin')show(button);
    else timer=setTimeout(()=>show(button),250);
  }
  function leave(e){
    if(!anchor || anchor.contains(e.relatedTarget)||tip.contains(e.relatedTarget))return;
    clearTimeout(timer);timer=setTimeout(close,200);
  }
  side.addEventListener('pointerover',schedule);
  side.addEventListener('focusin',schedule);
  side.addEventListener('pointerout',leave);
  side.addEventListener('focusout',leave);
  tip.addEventListener('pointerenter',()=>clearTimeout(timer));
  tip.addEventListener('pointerleave',leave);
  document.addEventListener('pointerdown',e=>{if(!tip.contains(e.target))close();},true);
  document.addEventListener('click',e=>{if(!tip.contains(e.target))close();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && anchor)close();});
  document.addEventListener('scroll',e=>{if(e.target!==tip)close();},true);
  window.addEventListener('resize',close);
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)close();}).observe(side,{childList:true,subtree:true});
}
installConversationPreview();
