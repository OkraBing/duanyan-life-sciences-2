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
  /* 对照：四个方向里有三个的「达标」本来就是相对的，所以它和那四条规格同级。
     算不出来时 baselineEval 给 why，界面照着 why 说，不拿数字去填。 */
  const bl=(typeof baselineEval==='function')?baselineEval(cs,p):null;
  /* 改判过几条。这个数要摆出来：达标数是改判之后的数，
     不说清楚的话，同一个课题两个人看到不同的数却不知道为什么。 */
  const rej=(typeof rejudgeOf==='function')?rejudgeOf(p.id).length:0;
  S.pid=was;
  return {rows,hit,total:cs.length,baseline:bl,rejudged:rej};
 }

 const ORD={none:0,partial:1,soft:2,done:3};


 /* ── 对照 ──────────────────────────────────────────────────────
    命中率 1% 摆在那里没有参照——不知道是好是坏。对照回答「跟谁比」。
    算不出来就照 why 说，不填数。 */
 function blCell(bl){
  if(!bl)return '';
  if(!bl.b||bl.why)return '<div class="pjsp-i is-none"><span class="pjsp-r">对照</span>'
    +'<span class="pjsp-e">'+esc(bl.why||'没有设对照')+'</span></div>';
  return '<div class="pjsp-i is-'+(bl.ok?'done':'partial')+'">'
   +'<span class="pjsp-r">对照 '+esc(bl.curName)+' 比 '+esc(bl.refName)+'</span>'
   +'<span class="pjsp-e">'+esc(ptsText(bl.delta))+'　'+esc(bl.note)+'</span></div>';
 }
 /* 分层：总命中率会骗人。逐轮摊开，哪一轮真出过东西一眼看得见。 */
 function blRows(bl){
  if(!bl)return '';
  const head=(!bl.b||bl.why)
   ? '<div class="pjn-gap is-none"><span class="pjn-gap-r">对照</span>'
     +'<span class="pjn-gap-e">'+esc(bl.why||'没有设对照')+'</span></div>'
   : '<div class="pjn-gap is-'+(bl.ok?'done':'partial')+'">'
     +'<span class="pjn-gap-r">对照　'+esc(bl.curName)+' 比 '+esc(bl.refName)+'</span>'
     +'<span class="pjn-gap-e">'+esc(ptsText(bl.delta))+'</span></div>';
  const rounds=(bl.rounds||[]).filter(r=>r.measured>0);
  if(!rounds.length)return head;
  return head+'<div class="pjn-strata">'+rounds.map(r=>
    /* 整个胶囊做成一个文字节点：原先数字包在 <b> 里，
       那个叶子只写着「1/9」却是绿的——绿色要跟着说明它是什么的那几个字走。
       等宽数字改用 CSS 的 font-variant-numeric，不靠额外的标签。 */
    '<span class="pjn-st'+(r.hits?' has':'')+'">R'+r.r+' '+r.hits+'/'+r.measured
    +(r.hits?' 达标':'')+'</span>').join('')+'</div>';
 }
 /* ── 页头：规格书 ───────────────────────────────────────────────── */
 function strip(p,sp){
  if(!sp.rows.length)return '<span class="t-xs mut2">'+esc(goalText(p))+'</span>';
  /* 方向摆在规格书最前面：底下那几条规格是按方向的模板渲染的，
     不说是哪个方向，读的人不知道这套字段是从哪来的。 */
  const md=(typeof modeChip==='function')?modeChip(p):'';
  /* 「四条全满足」不能写死四：规格条数跟着方向的模板变。 */
  const nrule=sp.rows.length;
  return '<div class="pjsp">'+md
   +(sp.hit!=null?'<div class="pjsp-hit"><span class="pjsp-hit-n">'+N(sp.hit)
     +' / '+N(sp.total)+'</span><span class="pjsp-hit-l">'+nrule+' 条全满足'
     +(sp.rejudged?'<em class="pjsp-rej">含 '+N(sp.rejudged)+' 条复核改判</em>':'')
     +'</span></div>':'')
   +'<div class="pjsp-rules">'+sp.rows.map(r=>
     '<div class="pjsp-i is-'+r.state+'">'
     +'<span class="pjsp-r">'+esc(r.text)+'</span>'
     +'<span class="pjsp-e">'+esc(r.note)+'</span></div>').join('')
     +blCell(sp.baseline)
   +'</div></div>';
 }

 /* ── 右栏：下一步 ───────────────────────────────────────────────── */
 function actions(f,sp,p){
  /* 动作尽量由缺口推出来：哪条规格缺实测，就去测哪条。
     接不到真面板的那几条会标出来，不假装自己是动作。 */
  /* 这一块是任务清单，不接对话生成，所以卡面写的是任务名：动词 + 对象。
     原先直接把对话里的那句话搬上来（「把 B-P1-004 的结果导进来」），
     读起来像是谁在跟你说话，而这里没有人在说话。 */
  /* 候选量词和「送去哪」都跟着方向走：
     蛋白是「挑 24 条送测 ΔTm」，暗病毒是「挑 24 个送 RT-PCR / qPCR 确认」。
     写死「条」和「送测」的话，换了方向这句话就在说一件不存在的事。 */
 const MD=(typeof modeOf==='function')?modeOf(p):null;
 const unit=(typeof candUnit==='function')?candUnit(p):'条';
 const vact=(MD&&MD.verify&&MD.verify.act)||'送测';
 const gapAssay=sp.rows.filter(r=>r.kind==='assay'&&r.state!=='done')[0];
  /* 规格写作「ΔTm ≥ 5 ℃」，任务名里只要指标本身 */
  const fname=gapAssay?String(gapAssay.text).split(/[≥≤=<>]/)[0].trim():'';
  const out=[];
  if(f.waitMe.length)out.push({t:'导入 '+f.waitMe[0].id+' 实测结果',
    why:'已回传，未并入候选库',hook:' data-pjbatch="'+esc(f.waitMe[0].id)+'"'});
  const pick=f.asks.filter(a=>a.k==='pick')[0];
  if(pick)out.push({t:'从 R'+f.r+' 候选中挑选 24 '+unit+vact+(fname?'：'+fname:''),
    why:gapAssay?esc(gapAssay.text)+'：'+N(gapAssay.have)+' 条已测，'
      +N(gapAssay.have-gapAssay.ok)+' 条未达标':'',
    hook:' data-nav="cands"',soft:true});
  /* 对账：回传和送检对不上号的那些，既不算达标也不算不达标，
     把命中率的分母搞错了。有缺口就摆到「待你处理」里，不等人自己翻到实验页签。 */
  if(typeof reconGap==='function'){
    const p0=(typeof PRJ==='function')?PRJ():null;
    const rc=p0?reconGap(p0.id):null;
    if(rc&&rc.worst&&rc.worst.unmatched>0)
      out.push({t:'对账 '+rc.worst.id+'：'+rc.worst.unmatched+' 条对不上号',
        why:'送检 '+rc.worst.sent+' 条，挂上号 '+rc.worst.matched+' 条',
        hook:' data-pjtab="exp"'});
  }
  /* 改造：手上已经有测过的单点突变，就能去找组合了——
     这正是改造的场景 D，而那批实测端砚自己就有。 */
  if(typeof peMeasured==='function'&&p&&typeof modeOf==='function'&&modeOf(p).k==='protein'){
    const k=(sp.rows.filter(r=>r.kind==='assay')[0]||{}).k;
    const n=k?peMeasured(p,k,'all').length:0;
    const sent=(typeof PEQ==='function')?PEQ(p.id).length:0;
    if(n>=8&&!sent)out.push({t:'拿这 '+n+' 条实测去找组合突变',
      why:'已经有 '+n+' 条测过的单点突变，可以在它们基础上找组合',
      hook:' data-nav="penew"',soft:true});
  }
  /* 成稿。两种情况要摆到这儿：
     已经有成稿件但依据变了——那张表说的不是今天的事了，比没有表更危险；
     已经测出达标的候选却一件都还没整理——这一轮的结果还没落到纸上。 */
  if(typeof MS==='function'&&p){
    const L=MS(p.id), live=L.filter(x=>!x.supBy);
    const bad=live.filter(x=>typeof msStale==='function'&&msStale(x,p).length);
    if(bad.length)out.push({t:'重算 '+bad.length+' 件成稿',
      why:esc(msStale(bad[0],p)[0])+'，'+(bad.length>1?'等 '+bad.length+' 件':'这一件')+'说的不是今天的事了',
      hook:' data-pjtab="ms"'});
    else if(!L.length&&sp.hit)out.push({t:'把 R'+f.r+' 的结果整理成表',
      why:N(sp.hit)+' / '+N(sp.total)+' 已经达标，这一轮还没有成稿件',
      hook:' data-ms-new',soft:true});
  }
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
  /* 候选数做成入口：它是研究员最常要点开的那张表 */
  const nu=(typeof candNU==='function')?candNU(p):'条候选';
  const prog=['R'+f.r,'<button class="pjn-cands" type="button" data-nav="cands">'
    +N(f.cands)+' '+esc(nu)+'</button>']
    .concat(f.running.length?[N(f.running.length)+' 个批次在跑']:[])
    .concat(f.waitMe.length?[N(f.waitMe.length)+' 个等你处理']:[]).join(' · ');
  const gapRow=r=>'<div class="pjn-gap is-'+r.state+'"><span class="pjn-gap-r">'+esc(r.text)
    +(r.primary?'<em>主目标</em>':'')+'</span><span class="pjn-gap-e">'+esc(r.note)+'</span></div>';
  return '<div class="pjn">'
   +'<div class="pjn-h"><h2>下一步</h2></div>'
   +'<div class="pjn-b">'
    +'<p class="pjn-prog">'+prog+'</p>'
    +'<div class="pjn-sec"><span class="pjn-lbl">还差'
      +(()=>{const blGap=!sp.baseline||!sp.baseline.b||sp.baseline.why||!sp.baseline.ok?1:0;
        const n=gaps.length+blGap;return n?' '+N(n):''})()+'</span>'
      +gaps.map(gapRow).join('')
      /* 对照和逐轮分层。原先这里是一句写死的「没有设对照」。 */
      +blRows(sp.baseline)
    +'</div>'
    +(met.length?'<div class="pjn-sec"><span class="pjn-lbl">已达成 '+N(met.length)+'</span>'
      +met.map(gapRow).join('')+'</div>':'')
    +'<div class="pjn-sec"><span class="pjn-lbl">待你处理</span>'+actions(f,sp,p)+'</div>'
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

  /* 页签跳转要在这儿自己绑一遍。index.html 的 q('[data-pjtab]') 是在 render 时
     扫 #view 绑的，而这个面板是 render 之后才塞进去的——
     于是「对账 B-xxxx」和「重算 N 件成稿」这两张卡点下去没反应。 */
  chat.querySelectorAll('[data-pjtab]').forEach(b=>b.onclick=()=>{
   S.pjtab=b.dataset.pjtab;if(typeof LS!=='undefined')LS.set('pjtab',S.pjtab);render()});
  /* 跳页同理：q('[data-nav]') 也是 render 当时绑的，够不着这个面板 */
  chat.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{
   if(typeof go==='function')go(b.dataset.nav)});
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
  +(window.DY_MVP?'':'<button class="stp-all" type="button" data-go="chats">全部对话</button>')+'</div>';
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

/* ── 复核与改判 ────────────────────────────────────────────────
   对账卡上点「复核这 N 条」，把这一批里「测定失败 / 未测」的候选摊开，
   逐条可以改判。改判只改「这条算不算数」，不改仪器给的数值。
   每一次改判都要填原因并留痕——这个动作直接决定页头那个达标数。 */
function reconDialog(bid){
 const p=(typeof PRJ==='function')?PRJ():null;if(!p)return;
 const rows=(typeof reconcile==='function'?reconcile(p.id):[]).find(r=>r.id===bid);
 if(!rows)return;
 const todo=rows.list.filter(c=>c.disposition==='failed'||c.disposition==='untested');
 if(!todo.length){toast('这一批没有要复核的条目');return}
 const opt=(v,n,cur)=>'<option value="'+v+'"'+(cur===v?' selected':'')+'>'+n+'</option>';
 const body='<p class="rs-help" style="margin-bottom:14px">'
  +esc(bid)+' 送检 '+rows.sent+' 条，挂上号 '+rows.matched+' 条。'
  +'下面是测定失败和未测的 '+todo.length+' 条。改判只改「这条算不算数」，不改测出来的数值。</p>'
  +'<div class="rcn-list">'+todo.map(c=>
    '<label class="rcn-item"><span class="rcn-item-n num">'+esc(c.id)+'</span>'
    /* 认一条候选靠什么，由候选类型说。写死 c.mut 的话，
       换到 vOTU 或记录段那条线上这一栏就全是「—」。 */
    +'<span class="rcn-item-m">'+esc(typeof candMark==='function'?candMark(c):(c.mut||'—'))
    +'　现在：'+esc((DISPOSITION[c.disposition]||{}).n||c.disposition)+'</span>'
    +'<select class="input rcn-sel" data-cid="'+esc(c.id)+'">'
    +opt('','不改判',  '')
    +opt('measured','改判为：有结果','')
    +opt('failed','改判为：测定失败','')
    +opt('untested','改判为：未测','')
    +'</select></label>').join('')+'</div>'
  +'<label class="rs-field" style="margin-top:16px"><span>改判原因 <b>*</b></span>'
  +'<textarea class="input" id="rcn-why" rows="2" maxlength="200" '
  +'placeholder="例如「参考孔换过之后重新拟合，这几条读数可用」"></textarea></label>'
  +'<p class="rs-help" id="rcn-err" style="color:var(--err)"></p>';
 modal('复核 '+bid, body, '改判并留痕', ()=>{
  const d=document.getElementById('dlg');
  const picks=[...d.querySelectorAll('.rcn-sel')].filter(s=>s.value)
    .map(s=>({cid:s.dataset.cid,to:s.value}));
  const why=(d.querySelector('#rcn-why').value||'').trim();
  const err=d.querySelector('#rcn-err');
  if(!picks.length){err.textContent='一条都没选，没有要改判的';return false}
  if(!why){err.textContent='改判必须填原因——这个动作会改变页头的达标数';return false}
  let n=0;for(const x of picks)if(rejudge(x.cid,x.to,why))n++;
  toast('已改判 '+n+' 条，页头的达标数已经跟着变了');
  render();
 });
}
document.addEventListener('click',function(e){
 const el=e.target.closest&&e.target.closest('[data-rcn]');
 if(!el)return;e.preventDefault();reconDialog(el.dataset.rcn);
});
