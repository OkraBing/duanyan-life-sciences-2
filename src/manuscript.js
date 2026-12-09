/* 成稿（2026-12-01，期五）

   五个方向的流程末端是同一件事：把这一轮的结果整理成要写进文章的那张表。
   调研里每个方向都记下了同一个卡点，只是措辞不同：

     抗病基因簇   图依赖的注释版本变了要重算
     暗病毒       vOTU 聚类参数变了全表要重算
     虚拟细胞     换一个 baseline 结论就变
     睡眠状态     分阶段一致率必须分层报，总数会骗人
     蛋白质设计   产品里根本没有成稿的位置

   所以成稿要做的不是「放图的地方」，是三件事：
     1. 内容在生成的那一刻冻住（归档区已经是这个规矩，这里沿用）
     2. 记下它是按什么算出来的
     3. 底下的数变了，这一件要自己说出来「依据变了，变在哪」

   第三件是关键。没有它，三个月后回看一张表，没人知道它说的是不是今天的事。

   一个数都不编：每一件的内容都由 hitStats / roundStats / baselineEval /
   reconcile 现算。算不出来就说算不出来，不出一张空表冒充结果。
   产品画不出来的（系统发生树、丰度图、结合界面图、混淆矩阵）写在「还需要」里，
   不假装能出。 */

function MS(pid){
 const p=(typeof DB!=='undefined')&&DB.projects.find(x=>x.id===(pid||S.pid));
 if(!p)return [];if(!p.ms)p.ms=[];return p.ms;
}

/* ── 依据：这一刻的事实 ───────────────────────────────────────
   成稿件冻住的是内容，这里冻住的是「内容按什么算的」。
   两者分开存，才能回答「它还作不作数」。 */
function msBasis(p){
 const cs=(typeof CANDS==='function')?CANDS(p.id):[];
 const h=(typeof hitStats==='function')?hitStats(cs,p):{};
 const bl=(typeof baselineEval==='function')?baselineEval(cs,p):null;
 const rc=(typeof reconGap==='function')?reconGap(p.id):null;
 const t=(typeof tcpOf==='function')?tcpOf(p):null;
 return {
  round:(p.rounds&&p.rounds.length)?p.rounds[p.rounds.length-1].i:null,
  cands:cs.length,
  measured:h.measured||0,
  hits:h.hits||0,
  /* 规格书本身改了，之前按旧规格算出来的达标清单当然不作数 */
  spec:(typeof fp32==='function')?fp32(JSON.stringify(t||null)):'',
  baseline:(bl&&bl.b&&!bl.why)?(bl.curName+' 比 '+bl.refName+' '+(bl.delta==null?'':bl.delta.toFixed(4))):'',
  rejudged:(typeof rejudgeOf==='function')?rejudgeOf(p.id).length:0,
  unmatched:rc?rc.unmatched:0
 };
}
/* 每一项变了之后，怎么跟人说。说的是变化本身，不是字段名。 */
const MS_BASIS_SAY={
 round:(a,b)=>'轮次从 R'+a+' 到了 R'+b,
 cands:(a,b)=>'候选从 '+a+' 条变成 '+b+' 条',
 measured:(a,b)=>'测过的从 '+a+' 条变成 '+b+' 条',
 hits:(a,b)=>'达标的从 '+a+' 条变成 '+b+' 条',
 spec:()=>'规格书改过了',
 baseline:(a,b)=>'对照从「'+(a||'没有')+'」变成「'+(b||'没有')+'」',
 rejudged:(a,b)=>'复核改判从 '+a+' 条变成 '+b+' 条',
 unmatched:(a,b)=>'对不上号的从 '+a+' 条变成 '+b+' 条'
};
/* 这一件还作不作数。返回变了的那几句话；没变就是空数组。 */
function msStale(piece,p){
 const now=msBasis(p), was=(piece&&piece.basis)||{}, out=[];
 for(const k of Object.keys(now)){
  if(String(now[k])===String(was[k]))continue;
  const say=MS_BASIS_SAY[k];if(say)out.push(say(was[k],now[k]));
 }
 return out;
}

/* ── 四种能算出来的成稿件 ─────────────────────────────────────
   每个 make 返回 {head,rows,note} 或者 {why}。
   凑不出内容的时候必须给 why——空表比没有表更糟。 */
const MS_KINDS={
 hit:{n:'达标清单',what:'按规格书逐条列出测过的候选，以及它卡在哪一条',
  make(p){
   const cs=CANDS(p.id).filter(c=>c.disposition==='measured');
   if(!cs.length)return {why:'这个课题还没有测过的候选，列不出达标清单'};
   const t=tcpOf(p);if(!t)return {why:'这个课题还没有规格书，不知道按什么算达标'};
   const rules=[t.primary].concat(t.constraints||[]);
   const K=(typeof candKind==='function')?candKind(p):{n:'候选',mk:'标识'};
   const head=['编号',K.mk].concat(rules.map(r=>ruleText(r))).concat(['是否达标']);
   const rows=cs.map(c=>[c.id,(typeof candMark==='function')?candMark(c,p):'—']
    .concat(rules.map(r=>{const v=fmtv(c,r.k);return (v==null?'—':v)+(ruleOk(r,c)?'':' ✗')}))
    .concat([isHit(c,p)?'达标':'未达标']));
   const n=rows.filter(r=>r[r.length-1]==='达标').length;
   return {head,rows,note:cs.length+' 条测过，'+n+' 条全满足。「✗」标的是这一条没过。'};
  }},
 strata:{n:'逐轮分层',what:'逐轮摊开达标率——总数会骗人，必须分层报',
  make(p){
   const rs=roundStats(CANDS(p.id),p).filter(r=>r.measured>0);
   if(!rs.length)return {why:'还没有哪一轮有测定结果，分不了层'};
   return {head:['轮次','候选','测过','达标','达标率'],
    rows:rs.map(r=>['R'+r.r,r.n,r.measured,r.hits,pct(r.rate)]),
    note:'最低的那一层是 R'+rs.slice().sort((a,b)=>(a.rate||0)-(b.rate||0))[0].r
      +'。写进文章时总达标率要和分层一起给，只给总数会把低的那一层盖掉。'};
  }},
 ctrl:{n:'对照表',what:'跟谁比、差多少、那个数哪来的',
  make(p){
   const bl=baselineEval(CANDS(p.id),p);
   if(!bl||!bl.b||bl.why)return {why:bl&&bl.why?bl.why:'这个课题没有设对照'};
   const b=bl.b;
   return {head:['项','值'],
    rows:[['本课题',bl.curName+'　'+pct(bl.cur)],
          ['对照',bl.refName+'　'+(bl.ref==null?'—':pct(bl.ref))],
          ['差',ptsText(bl.delta)],
          ['对照出处',b.src||(b.kind==='round'?'本课题上一轮，由逐轮统计算出':'人工录入')],
          ['口径',bl.note||'—']],
    note:'对照值的出处要跟着表走。没有出处的基线，审稿人第一个问的就是它。'};
  }},
 recon:{n:'对账表',what:'送检与回传对不对得上——对不上的那些会把分母搞错',
  make(p){
   const rs=(typeof reconcile==='function')?reconcile(p.id):[];
   if(!rs.length)return {why:'这个课题还没有送出去的批次，没有要对的账'};
   return {head:['批次','轮次','送检','挂上号','对不上','有结果','测定失败','未测'],
    rows:rs.map(r=>[r.id,'R'+r.round,r.sent,r.matched,r.unmatched,r.measured,r.failed,r.untested]),
    note:'「对不上」的那些既不算达标也不算不达标。写方法学时要说清楚分母用的是哪一个。'};
  }}
};

/* 这个方向的成稿要哪几件、还缺哪几件产品做不出来的。
   做不出来的照实列，不假装能出。 */
const MS_PLAN={
 protein:{make:['hit','strata','ctrl','recon'],need:['结合界面图（要结构渲染）','热力学曲线图']},
 darkvirome:{make:['hit','strata','ctrl','recon'],need:['系统发生树','丰度图','vOTU 聚类参数的版本记录']},
 vcell:{make:['hit','strata','ctrl'],need:['基线并排的散点图','共享响应与扰动特异响应的分层图']},
 resist:{make:['hit','strata','ctrl','recon'],need:['系统发生树','簇结构图','HR 表型照片']},
 sleep:{make:['hit','strata','ctrl'],need:['五分期混淆矩阵','分阶段一致率的误差棒图']}
};
function msPlan(p){return MS_PLAN[(typeof modeOf==='function'?modeOf(p).k:'protein')]||MS_PLAN.protein}

/* ── 生成一件 ────────────────────────────────────────────────
   生成就是冻住：内容、依据、指纹都在这一刻定下来。 */
function msText(piece){
 const b=piece.body;if(!b)return '';
 const w=b.head.map((h,i)=>Math.max(String(h).length,
   ...b.rows.map(r=>String(r[i]==null?'':r[i]).length)));
 const line=cells=>cells.map((c,i)=>String(c==null?'':c).padEnd(w[i])).join('  ').trimEnd();
 return [piece.name,'',line(b.head),w.map(n=>'-'.repeat(n)).join('  '),
   ...b.rows.map(line),'',b.note||''].join('\n');
}
function msCsv(piece){
 const b=piece.body;if(!b)return '';
 return [b.head].concat(b.rows).map(csvRow).join('\n')+'\n';
}
function msMake(pid,kind){
 const p=DB.projects.find(x=>x.id===pid);if(!p)return null;
 const def=MS_KINDS[kind];if(!def)return null;
 let body;try{body=def.make(p)}catch(e){body={why:'算的时候出错了：'+(e&&e.message||'未知')}}
 if(body.why){toast(body.why);return null}
 const L=MS(pid);
 const prev=L.filter(x=>x.kind===kind);
 const rec={
  id:'MS-'+String(L.length+1).padStart(3,'0'),
  kind,name:def.n+'　'+p.name+'　R'+(p.rounds[p.rounds.length-1]||{}).i,
  ver:prev.length+1, at:nowStamp(), by:'我',
  basis:msBasis(p), body,
  hash:fp32(JSON.stringify(body))
 };
 /* 重算不覆盖旧的：当时按什么定的决策，要能翻回去看 */
 prev.forEach(x=>{if(!x.supBy)x.supBy=rec.id});
 L.unshift(rec);
 return rec;
}
function msDl(id,fmt){
 const rec=MS(S.pid).find(x=>x.id===id);if(!rec)return;
 const base=rec.id+'_'+rec.kind+'_v'+rec.ver;
 if(fmt==='csv')dl(base+'.csv',msCsv(rec),'text/csv').then(r=>toast(r==='saved'?base+'.csv 已保存':r==='declined'?'已取消':'下载失败'));
 else dl(base+'.txt',msText(rec),'text/plain').then(r=>toast(r==='saved'?base+'.txt 已保存':r==='declined'?'已取消':'下载失败'));
}

/* ── 成稿页签 ────────────────────────────────────────────────
   左边侧栏那一列，和知识库、工具、实验同级。 */
function pjMsTab(p){
 const L=MS(p.id), plan=msPlan(p);
 const plus='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"'
  +' stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>';
 const stale=L.filter(x=>!x.supBy&&msStale(x,p).length).length;
 const head='<div class="pjx-side-h"><span class="lbl">成稿</span><span class="grow"></span>'
  +'<span class="t-xs mut2 num">'+L.length+'</span>'
  +'<button class="pjx-add" type="button" data-ms-new aria-label="生成一件成稿" title="生成一件成稿">'+plus+'</button></div>';
 const card=x=>{
  const ch=x.supBy?[]:msStale(x,p);
  return '<div class="ms-card'+(x.supBy?' is-old':ch.length?' is-stale':'')+'">'
   +'<div class="ms-card-h"><span class="ms-card-n">'+esc((MS_KINDS[x.kind]||{}).n||x.kind)
   +'<em>v'+x.ver+'</em></span>'
   +'<span class="t-xs mut2 num">'+esc(x.id)+'</span></div>'
   +'<div class="ms-card-m"><span class="t-xs mut2">'+esc(x.at)+'　'
   +(x.body&&x.body.rows?x.body.rows.length+' 行':'—')+'</span></div>'
   +(x.supBy
     ? '<p class="ms-sup">已被 '+esc(x.supBy)+' 取代，留着是为了回看当时按什么定的</p>'
     : ch.length
       ? '<p class="ms-stale">依据已经变了：'+esc(ch.join('；'))+'。这一件说的不是今天的事了。'
         +'<button class="ms-redo" type="button" data-ms-redo="'+esc(x.kind)+'">重算一版</button></p>'
       : '<p class="ms-ok">依据没变，这一件还作数</p>')
   +'<div class="ms-card-f">'
   +'<button class="ms-act" type="button" data-ms-view="'+esc(x.id)+'">看内容</button>'
   +'<button class="ms-act" type="button" data-ms-dl="'+esc(x.id)+'">下载 txt</button>'
   +'<button class="ms-act" type="button" data-ms-csv="'+esc(x.id)+'">下载 csv</button>'
   +'</div></div>';
 };
 return head+'<div class="pjx-side-b">'
  +(stale?'<p class="ms-top-warn"><b class="num">'+stale+'</b> 件的依据已经变了</p>':'')
  +(L.length?L.map(card).join('')
    :'<p class="ms-empty">还没有成稿件。<br>成稿件是按现在的数算出来、并且在这一刻冻住的那一份：'
     +'之后数据再变它也不变，但它会自己说「依据变了」。</p>')
  +'<span class="lbl" style="padding:var(--s4) 0 0">这个方向还需要'
  +'<span class="t-xs mut2 num" style="margin-left:6px">'+plan.need.length+'</span></span>'
  +'<ul class="mdmiss">'+plan.need.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'
  +'<p class="ms-note">这几件现在画不出来：产品里没有绘图和结构渲染。</p>'
  +'</div>';
}

/* ── 交互 ────────────────────────────────────────────────── */
function msPickDialog(){
 const p=(typeof PRJ==='function')?PRJ():null;if(!p)return;
 const plan=msPlan(p);
 const body='<p class="rs-help" style="margin-bottom:14px">生成的那一刻内容就冻住了，'
  +'之后数据再变它也不变——但它会自己说「依据变了」。</p>'
  +'<div class="ms-pick">'+plan.make.map((k,i)=>{
   const d=MS_KINDS[k];
   return '<label class="ms-pick-i"><input type="radio" name="mskind" value="'+k+'"'+(i===0?' checked':'')+'>'
    +'<span class="ms-pick-b"><span class="ms-pick-n">'+esc(d.n)+'</span>'
    +'<span class="ms-pick-s">'+esc(d.what)+'</span></span></label>';
  }).join('')+'</div>';
 modal('生成成稿件',body,'生成',()=>{
  const k=((document.querySelector('input[name=mskind]:checked')||{}).value)||plan.make[0];
  const rec=msMake(p.id,k);
  if(!rec)return false;
  S.pjtab='ms';render();toast('已生成 '+rec.id+'，内容和依据都冻在这一刻了');
 });
}
function msViewDialog(id){
 const rec=MS(S.pid).find(x=>x.id===id);if(!rec)return;
 modal(rec.name,'<pre class="ms-pre">'+esc(msText(rec))+'</pre>','关闭',()=>true);
}
document.addEventListener('click',function(e){
 const t=e.target.closest&&e.target.closest('[data-ms-new],[data-ms-view],[data-ms-dl],[data-ms-csv],[data-ms-redo]');
 if(!t)return;e.preventDefault();
 if(t.hasAttribute('data-ms-new'))return msPickDialog();
 if(t.dataset.msView)return msViewDialog(t.dataset.msView);
 if(t.dataset.msDl)return msDl(t.dataset.msDl,'txt');
 if(t.dataset.msCsv)return msDl(t.dataset.msCsv,'csv');
 if(t.dataset.msRedo){
  const p=PRJ();const rec=msMake(p.id,t.dataset.msRedo);
  if(rec){render();toast('已重算成 '+rec.id+'，旧的那版留着')}
 }
});
