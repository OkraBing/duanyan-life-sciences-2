/* 课题详情 v3：目标即规格书 + 下一步（2026-11-30）

   和 v2 的「下一步」稿的区别：
   - 默认就是这一版，没有开关了。
   - 页头那行灰字（goalText 拼出来的「ΔTm ≥ 5 ℃，且 KD ≤ 1 pM、…」）变成规格书：
     每条目标带它**现在有多少证据**，以及那证据是实测还是预测。
   - 右栏不再重复「跑到哪了」，而是回答「离目标还差什么」。
   - 底下的输入框拿掉。需求方说笼统提问不是高价值任务，而那个框的占位句
     「描述你的研究问题…」鼓励的正是笼统提问。对话只留侧栏一个入口。

   数据全部来自已有的 tcp / FIELD / ruleOk / mv，一个数都不是新编的。
   没有的东西就说没有——比如这个课题没设对照，面板里它是一条缺口，不是一个假数。

   做法仍是渲染完改 DOM，不是另写一份 V.project：左半边（知识库/工具/实验/定时）
   要和现状一模一样，复制一份模板出来迟早会飘。 */
(function(){
 if(typeof render!=='function')return;

 const CHEV='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"'
  +' stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'
  +'><path d="M9 6l6 6-6 6"/></svg>';
 const N=v=>'<span class="num">'+v+'</span>';

 /* 逐条目标的证据状态。
    关键是分清「测过没有」和「达标没有」，再分清「实测」和「算出来的」：
      assay  真测过（ΔTm 来自 DSF，KD 来自 SPR/BLI）
      calc   模型算的（可开发性）——它不能当成达标的证据
      flag   按序列判定的（游离半胱氨酸）——也不是实测
    这三类混在一起看，达成率会虚高。 */
 function pjSpec(p){
  const was=S.pid;S.pid=p.id;
  const cs=(typeof CANDS==='function')?CANDS():[];
  const t=(typeof tcpOf==='function')?tcpOf(p):null;
  const rules=t?[t.primary].concat(t.constraints||[]):[];
  const rows=rules.map((r,i)=>{
   const f=(typeof FIELD!=='undefined'&&FIELD[r.k])||{};
   const have=cs.filter(c=>mv(c,r.k)!=null).length;
   const ok=cs.filter(c=>ruleOk(r,c)).length;
   const kind=f.kind||'assay';
   let state,note;
   if(!have){state='none';note='还没有数据'}
   else if(kind==='calc'){state='soft';note=have+' 条只有预测值，没有实测'}
   else if(kind==='flag'){state='soft';note=have+' 条按序列判定，不是实测'}
   else if(ok===have){state='done';note=have+' 条测过，全部达标'}
   else {state='partial';note=have+' 条测过，'+ok+' 条达标'}
   return {rule:r,k:r.k,primary:i===0,text:ruleText(r),
           have,ok,total:cs.length,kind,state,note};
  });
  /* 四条全满足的有几条——这个数今天界面上一处都没有，
     而它才是「这个课题走到哪了」的答案。 */
  const hit=(typeof isHit==='function')?cs.filter(c=>isHit(c,p)).length:null;
  S.pid=was;
  return {rows,hit,total:cs.length,
          /* 对照：目标里没有「赢过谁」，这本身是缺口，不拿数字去填 */
          baseline:(p.baseline||null)};
 }

 const ORD={none:0,partial:1,soft:2,done:3};

 /* ── 页头：规格书 ───────────────────────────────────────────────── */
 function strip(p,sp){
  if(!sp.rows.length)return '<span class="t-xs mut2">'+esc(goalText(p))+'</span>';
  return '<div class="pjsp">'
   +(sp.hit!=null?'<div class="pjsp-hit"><span class="pjsp-hit-n">'+N(sp.hit)
     +' / '+N(sp.total)+'</span><span class="pjsp-hit-l">四条全满足</span></div>':'')
   +'<div class="pjsp-rules">'+sp.rows.map(r=>
     '<div class="pjsp-i is-'+r.state+'">'
     +'<span class="pjsp-r">'+esc(r.text)+'</span>'
     +'<span class="pjsp-e">'+esc(r.note)+'</span></div>').join('')
   +'</div></div>';
 }

 /* ── 右栏：下一步 ───────────────────────────────────────────────── */
 function actions(f,sp){
  /* 动作尽量由缺口推出来：哪条规格缺实测，就去测哪条。
     接不到真面板的那几条会标出来，不假装自己是动作。 */
  /* 这一块是任务清单，不接对话生成，所以卡面写的是任务名：动词 + 对象。
     原先直接把对话里的那句话搬上来（「把 B-P1-004 的结果导进来」），
     读起来像是谁在跟你说话，而这里没有人在说话。 */
  const gapAssay=sp.rows.filter(r=>r.kind==='assay'&&r.state!=='done')[0];
  /* 规格写作「ΔTm ≥ 5 ℃」，任务名里只要指标本身 */
  const fname=gapAssay?String(gapAssay.text).split(/[≥≤=<>]/)[0].trim():'';
  const out=[];
  if(f.waitMe.length)out.push({t:'导入 '+f.waitMe[0].id+' 实测结果',
    why:'已回传，未并入候选库',hook:' data-pjbatch="'+esc(f.waitMe[0].id)+'"'});
  const pick=f.asks.filter(a=>a.k==='pick')[0];
  if(pick)out.push({t:'从 R'+f.r+' 候选中挑选 24 条送测'+(fname?' '+fname:''),
    why:gapAssay?esc(gapAssay.text)+'：'+N(gapAssay.have)+' 条已测，'
      +N(gapAssay.have-gapAssay.ok)+' 条未达标':'',
    hook:' data-askthis="'+esc(pick.t)+'"',soft:true});
  const rank=f.asks.filter(a=>a.k==='rank')[0];
  if(rank)out.push({t:'用 '+esc(f.best&&(f.best.name||f.best.id)||'评分器')+' 重新排序候选',
    why:'候选未按预测值排序',
    hook:' data-askthis="'+esc(rank.t)+'"',soft:true});
  if(!out.length)return '<p class="pjn-empty">没有等你处理的事。</p>';
  return out.map(a=>'<button class="pjn-act'+(a.soft?' is-soft':'')+'" type="button"'+a.hook+'>'
   +'<span class="pjn-act-t">'+esc(a.t)
   +(a.why?'<small>'+a.why+'</small>':'')+'</span>'+CHEV+'</button>').join('');
 }

 function panel(p,f,sp,convN){
  const gaps=sp.rows.filter(r=>r.state!=='done').sort((a,b)=>ORD[a.state]-ORD[b.state]);
  const met=sp.rows.filter(r=>r.state==='done');
  const prog=['R'+f.r,N(f.cands)+' 条候选']
    .concat(f.running.length?[N(f.running.length)+' 个批次在跑']:[])
    .concat(f.waitMe.length?[N(f.waitMe.length)+' 个等你处理']:[]).join(' · ');
  const gapRow=r=>'<div class="pjn-gap is-'+r.state+'"><span class="pjn-gap-r">'+esc(r.text)
    +(r.primary?'<em>主目标</em>':'')+'</span><span class="pjn-gap-e">'+esc(r.note)+'</span></div>';
  return '<div class="pjn">'
   +'<div class="pjn-h"><h2>下一步</h2></div>'
   +'<div class="pjn-b">'
    +'<p class="pjn-prog">'+prog+'</p>'
    +'<div class="pjn-sec"><span class="pjn-lbl">还差'
      +(gaps.length?' '+N(gaps.length+(sp.baseline?0:1)):'')+'</span>'
      +gaps.map(gapRow).join('')
      /* 对照没设就直说。目标形如「超过最强基线」，没有对照的命中率没有参照。 */
      +(sp.baseline?'':'<div class="pjn-gap is-none"><span class="pjn-gap-r">对照</span>'
        +'<span class="pjn-gap-e">没有设对照，命中率没有参照</span></div>')
    +'</div>'
    +(met.length?'<div class="pjn-sec"><span class="pjn-lbl">已达成 '+N(met.length)+'</span>'
      +met.map(gapRow).join('')+'</div>':'')
    +'<div class="pjn-sec"><span class="pjn-lbl">待你处理</span>'+actions(f,sp)+'</div>'
    +(f.best?'<p class="pjn-mdl">当前模型 '+esc(f.best.name||f.best.id)
      +'<span>留出 ρ '+N(f.best.rho.toFixed(3))
      +(Number.isFinite(f.best.nTest)?'（留出集 '+N(f.best.nTest)+' 条'+(f.caveat?'，'+f.caveat:'')+'）':'')
      +'</span></p>':'')
   +'</div></div>';
 }

 function paint(){
  const p=(typeof PRJ==='function')?PRJ():null;
  if(!p||typeof pjFacts!=='function')return;
  const chat=document.querySelector('#view .pjx-chat');
  if(!chat||chat.querySelector('.pjn'))return;
  const f=pjFacts(p), sp=pjSpec(p);
  const convN=(typeof SESSIONS!=='undefined'?SESSIONS.filter(x=>x.pid===p.id).length:0)+1;

  chat.innerHTML=panel(p,f,sp,convN);

  chat.querySelectorAll('[data-pjbatch]').forEach(b=>b.onclick=()=>{
   S.jobPick=null;S.pjBatch=b.dataset.pjbatch;render()});
  /* 输入框没了，askthis 不能再往本页的 textarea 里填，直接去对话页 */

  /* 「打开对话」要带着这个课题的会话过去，不是去一段别的对话。
     fixPjSid() 进课题页时把 S.sid 绑到了 pj:<课题 id>，去对话页要保住这个绑定，
     否则在课题里点开对话，看到的是上一段无关的会话。 */
  const toChat=()=>{
   if(typeof pjSid==='function'){const k=pjSid(p.id);S.sid=k;S.bind=p.id;
    if(typeof CONV!=='undefined'&&!CONV[k])CONV[k]=[]}
   if(typeof go==='function')go('chat');
  };
  chat.querySelectorAll('[data-askthis]').forEach(b=>b.onclick=()=>{
   S.ask=b.dataset.askthis;toChat()});
  const cv=chat.querySelector('[data-pjn-conv]');
  if(cv)cv.onclick=toChat;

  /* 页头：灰字目标 → 规格书 */
  const goal=document.querySelector('#view .pjx-title>span.t-xs');
  if(goal){const d=document.createElement('div');d.innerHTML=strip(p,sp);
   goal.replaceWith(d.firstElementChild||d)}

  /* 主按钮让给真正的下一步 */
  const pri=document.querySelector('#view .pjx-new');
  if(pri&&f.waitMe.length){
   pri.innerHTML='处理 '+f.waitMe.length+' 个批次';
   pri.title='打开第一个等你处理的批次';
   pri.onclick=()=>{S.jobPick=null;S.pjBatch=f.waitMe[0].id;render()};
  }
 }

 const prev=render;
 render=function(){
  const r=prev.apply(this,arguments);
  const yes=(typeof ROUTE_HOME==='function'?ROUTE_HOME(S.route):S.route)==='project';
  document.body.classList.toggle('pj-next',!!yes);
  if(yes){try{paint()}catch(e){}}
  return r;
 };
})();

/* ── 对话页签 ───────────────────────────────────────────────────
   「本课题的对话」原先挂在右栏底部，和「下一步」混在一块。
   它是这个课题的一类内容（和知识库、工具、实验同级），不是下一步要做的事，
   所以做成页签。右栏从此只回答一件事：还差什么、下一步做什么。 */
function pjConvTab(p){
 const rows=(typeof SESSIONS!=='undefined'?SESSIONS.filter(x=>x.pid===p.id):[]);
 const plus='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"'
  +' stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>';
 const head='<div class="pjx-side-h"><span class="lbl">本课题的对话</span><span class="grow"></span>'
  +'<span class="t-xs mut2 num">'+rows.length+'</span>'
  +'<button class="pjx-add" type="button" data-pjconv-new aria-label="新建对话" title="新建对话">'+plus+'</button></div>';
 if(!rows.length)return head+'<div class="pjx-side-b">'
  +'<span class="t-sm mut" style="padding:var(--s3) 0">这个课题还没有对话。</span></div>';
 return head+'<div class="pjx-side-b">'+rows.map(s=>
  '<button class="pjx-f" type="button" data-pjconv-pick="'+esc(s.id)+'" title="'+esc(s.title)+'">'
  +'<span class="col grow" style="gap:1px;min-width:0">'
  +'<span class="pjx-f-n">'+esc(s.title)+'</span>'
  +'<span class="t-xs mut2">'+esc(s.at)+'</span></span></button>').join('')
  +'<button class="stp-all" type="button" data-go="chats">全部对话</button></div>';
}
document.addEventListener('click',function(e){
 const el=e.target.closest&&e.target.closest('[data-pjconv-new],[data-pjconv-pick]');
 if(!el)return;
 const p=(typeof PRJ==='function')?PRJ():null;if(!p)return;
 if(typeof pjSid==='function'){const k=pjSid(p.id);S.sid=k;S.bind=p.id;
  if(typeof CONV!=='undefined'&&!CONV[k])CONV[k]=[]}
 if(el.dataset.pjconvPick)S.sid=el.dataset.pjconvPick;
 if(typeof go==='function')go('chat');
});
