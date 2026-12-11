/* 蛋白改造表单（2026-12-02）

   改造的输入有四种形态，而区别只在「研究员手上已经有什么」——

     A 只有野生型 + 想提升的方向            → 直接生成突变体
     B A + 一批候选序列                      → 对这批排序，不再生成新的
     C A + 一个已验证的突变及其实测分数      → 找含这个突变的组合
     D A + 一批单点突变及其实测分数          → 在这批基础上找组合

   输出只有两种形态（排序 / 生成），而且它是**推导出来的**，不是让用户选的：
   研究员知道自己有什么，不一定知道该选哪个算法。

   这一页只做输入侧：改造模型还没有接进来，所以这里不跑、也不假装跑——
   它产出的是一份**可审阅、可导出的请求**，写明送什么、不送什么。
   等通道接通了，这份请求直接就能送。

   最值钱的一处是「从本课题候选库直接取」：场景 D 要的
   「一批单点突变及其实测分数」，端砚手里已经有了，而且带得出
   每一条的来源、处置和复核改判记录。别处要用户自己导 CSV。 */

const PE={
 wtSrc:'proj', wt:'', goal:'', goalDir:'',
 useList:false,  listText:'',
 useAnchor:false, anchorMut:'', anchorScore:'',
 useMeasured:false, mRound:'all', mKind:'single',
 focus:[], note:''
};
const PE_FOCUS=[['seq','序列理解'],['struct','结构'],['homo','同源进化'],
  ['stab','稳定性预测'],['lit','文献']];

function PEQ(pid){
 const p=(typeof DB!=='undefined')&&DB.projects.find(x=>x.id===(pid||S.pid));
 if(!p)return [];if(!p.pe)p.pe=[];return p.pe;
}
/* 这个课题的野生型。p1–p3 有真实序列，别的课题没有——没有就说没有。 */
function peWt(p){
 if(PE.wtSrc==='paste')return (PE.wt||'').replace(/\s+/g,'').toUpperCase();
 return ((typeof PRJ_WT!=='undefined'&&PRJ_WT[p.id])||'').toUpperCase();
}
/* 能改的方向就是规格书里那几个测定字段。方向（提升还是降低）由字段自己定，
   不让用户再选一次——ΔTm 没有「降低」这个需求。 */
function peGoals(p){
 return ((typeof projFields==='function')?projFields(p):[])
  .filter(k=>((typeof FIELD!=='undefined'&&FIELD[k])||{}).kind==='assay');
}
function peGoalSay(k){
 const f=(typeof FIELD!=='undefined'&&FIELD[k])||{};
 return (f.better==='low'?'降低 ':'提升 ')+(f.n||k);
}

/* 一个突变写法可能是单点（R59Q），也可能是组合（R59Q+T70S）。
   分隔符按研究员平时怎么写都认：加号、斜杠、逗号、顿号、空格。 */
function peSplitMut(s){
 return String(s||'').toUpperCase().split(/[+\/,，、;；\s]+/).map(x=>x.trim()).filter(Boolean);
}
/* 从候选库取「测过的突变及其实测分数」。
   默认只取单点——场景 D 说的就是单点。但这个课题里组合突变往往比单点多得多，
   一声不响地丢掉是不对的，所以组合也能取，取不取由研究员定，
   两边各有多少条都写在界面上。 */
function peMeasured(p,k,round,kind){
 const want=kind||PE.mKind||'single';
 const cs=(typeof CANDS==='function')?CANDS(p.id):[];
 const rj=(typeof REJUDGE!=='undefined')?REJUDGE.filter(r=>r.pid===p.id):[];
 const rows=[];
 for(const c of cs){
  if(c.disposition!=='measured')continue;
  if(round!=='all'&&String(c.firstRound)!==String(round))continue;
  const ms=(typeof mutsOf==='function')?mutsOf(c):[];
  if(!ms.length)continue;
  if(want==='single'&&ms.length!==1)continue;
  const v=(typeof mv==='function')?mv(c,k):null;
  if(v==null)continue;
  rows.push({id:c.id,mut:ms.join('+'),muts:ms.slice(),n:ms.length,
    score:v,round:c.firstRound,rejudged:rj.some(r=>r.cid===c.id)});
 }
 return rows;
}
/* 这个范围里单点和组合各有多少条——用来把「没取进来的那些」说出来 */
function peMeasuredSplit(p,k,round){
 const all=peMeasured(p,k,round,'all');
 return {all:all.length, single:all.filter(x=>x.n===1).length,
   combo:all.filter(x=>x.n>1).length};
}

/* ── 输入校验 ─────────────────────────────────────────────────
   野生型只校验算得出来的那些：字母表、长度。
   锚点突变多校一条——它写的那个起始残基，和野生型那一位对不对得上。
   这是最常见的一种输入错，而且是免费就能查出来的。 */
function peErrors(p){
 const e={}, wt=peWt(p);
 if(!wt)e.wt=PE.wtSrc==='proj'?'这个课题没有登记野生型序列，先粘贴一条':'先粘贴野生型序列';
 else{
  const bad=[...wt].map((ch,i)=>[ch,i+1])
    .filter(([ch])=>AA20.indexOf(ch)<0&&!NONSTD[ch]);
  if(bad.length)e.wt='第 '+bad[0][1]+' 位是「'+bad[0][0]+'」，不是氨基酸'
    +(bad.length>1?'（这样的还有 '+(bad.length-1)+' 处）':'');
  else if(wt.length>MAX_SEQ_LEN)e.wt='这条有 '+wt.length+' 个残基，超过 '+MAX_SEQ_LEN;
 }
 if(!PE.goal)e.goal='要提升哪个指标，得先定下来';
 if(PE.useList&&!peList().length)e.list='勾了「一批候选序列」，但一条都没填';
 if(PE.useAnchor){
  const parts=peSplitMut(PE.anchorMut);
  if(!parts.length)e.anchor='写成 A-位置-B，例如 R59Q；组合用加号连起来，例如 R59Q+T70S';
  else{
   const bad=parts.find(m=>!/^[A-Z]\d+[A-Z]$/.test(m));
   if(bad)e.anchor='「'+bad+'」不是 A-位置-B 的写法';
   else if(!wt)e.anchor='先有野生型才能核对这些位点';
   else{
    /* 逐个核对：位点越界、起始残基对不上，都是免费就能查出来的输入错 */
    for(const m of parts){
     const pos=+m.slice(1,-1);
     if(pos<1||pos>wt.length){
      e.anchor=m+' 的第 '+pos+' 位超出了野生型的长度（'+wt.length+'）';break}
     if(wt[pos-1]!==m[0]){
      e.anchor='野生型第 '+pos+' 位是 '+wt[pos-1]+'，不是 '+m[0]
       +'——是不是编号口径不一样？';break}
    }
    if(!e.anchor){
     const pos=parts.map(m=>+m.slice(1,-1));
     const dup=pos.find((x,i)=>pos.indexOf(x)!==i);
     if(dup)e.anchor='第 '+dup+' 位写了两次，一个位点只能改一次';
    }
   }
  }
  if(PE.anchorScore!==''&&!Number.isFinite(+PE.anchorScore))e.anchorScore='实测分数要是个数';
 }
 if(PE.useMeasured&&PE.goal&&!peMeasured(p,PE.goal,PE.mRound).length){
  const sp=peMeasuredSplit(p,PE.goal,PE.mRound);
  e.measured=(PE.mKind==='single'&&sp.combo)
   ? '这个范围内没有已测单点，但有 '+sp.combo+' 条组合突变——把上面切到「单点与组合」'
   : '这个范围内没有已测突变，换一个轮次或取消勾选';
 }
 return e;
}
function peList(){
 return (PE.listText||'').split(/[\n,;，；]/).map(x=>x.trim()).filter(Boolean);
}

/* ── 输出形态：推导出来，不是选出来 ─────────────────────────
   输出只有两种。给了候选清单就是排序；没给就是生成，
   而锚点和实测分数决定生成时的约束。 */
function peShape(p){
 const list=PE.useList?peList():[];
 const ms=PE.useMeasured?peMeasured(p,PE.goal,PE.mRound):[];
 const anchor=PE.useAnchor?peSplitMut(PE.anchorMut).join('+'):'';
 if(list.length)return {k:'rank',n:'排序',list,ms,anchor};
 if(anchor||ms.length)return {k:'combo',n:'组合突变',list,ms,anchor};
 return {k:'gen',n:'直接生成',list,ms,anchor};
}
/* 把这一轮会得到什么，用人话写在表单底下。
   这句话是这一页的核心：研究员说得出自己有什么，说不出该选哪个算法。 */
function peSay(p){
 const s=peShape(p), g=PE.goal?peGoalSay(PE.goal):'（还没定方向）';
 const wt=peWt(p);
 const have=['野生型（'+(wt?wt.length+' 个残基':'还没填')+'）','方向：'+g];
 if(s.list.length)have.push('你给的 '+s.list.length+' 条候选');
 if(s.anchor)have.push('锚点突变 '+s.anchor
   +(PE.anchorScore!==''?'（实测 '+PE.anchorScore+'）':''));
 if(s.ms.length){
  const rj=s.ms.filter(x=>x.rejudged).length, cb=s.ms.filter(x=>x.n>1).length;
  have.push('本课题 '+(PE.mRound==='all'?'全部轮次':'R'+PE.mRound)+' 的 '
    +s.ms.length+' 条实测'+(cb?'（含 '+cb+' 条组合）':'（都是单点）')
    +(rj?'，'+rj+' 条复核改判':''));
 }
 const out=s.k==='rank'
   ? '对你给的这 '+s.list.length+' 条**排序**，不再生成新的'
   : s.k==='combo'
     ? '在'+(s.anchor?'含 '+s.anchor+' 的前提下':'这批实测的基础上')+'找**组合突变**，返回一个排序清单'
     : '**直接生成**一批突变体，返回一个排序清单';
 return {have,out,shape:s};
}

/* ── 请求件：冻住这一刻要送什么 ───────────────────────────── */
function peBuild(p){
 const s=peShape(p), wt=peWt(p), L=PEQ(p.id);
 const f=(typeof FIELD!=='undefined'&&FIELD[PE.goal])||{};
 const rec={
  id:'PE-'+String(L.length+1).padStart(3,'0'),
  pid:p.id, at:nowStamp(), by:'我',
  shape:s.k, shapeN:s.n,
  wt:{from:PE.wtSrc==='proj'?'本课题登记的野生型':'手工粘贴',len:wt.length,seq:wt},
  goal:{k:PE.goal,n:f.n||PE.goal,unit:(f.unit||'').trim(),
    dir:f.better==='low'?'降低':'提升',
    /* 规格书里那条主目标的阈值，一并带上——改造要往哪个数上靠，
       和课题立项时写的得是同一个数 */
    target:(()=>{const t=(typeof tcpOf==='function')?tcpOf(p):null;
      if(!t)return null;
      const r=[t.primary].concat(t.constraints||[]).find(x=>x.k===PE.goal);
      return r?{cmp:r.cmp,v:r.v}:null})()},
  list:s.list.slice(),
  anchor:s.anchor?{mut:s.anchor,muts:peSplitMut(s.anchor),
    score:PE.anchorScore===''?null:+PE.anchorScore}:null,
  measuredKind:PE.mKind,
  measured:s.ms.map(x=>({id:x.id,mut:x.mut,muts:x.muts,n:x.n,
    score:x.score,round:x.round,rejudged:x.rejudged})),
  /* 改判记录必须跟着走。端砚里「测定失败」复核后改判成「有结果」是会改变结论的，
     不带改判记录的回流会让模型学到错的标签。 */
  rejudge:(typeof REJUDGE!=='undefined'?REJUDGE:[])
    .filter(r=>r.pid===p.id&&s.ms.some(x=>x.id===r.cid))
    .map(r=>({cid:r.cid,from:r.from,to:r.to,why:r.why,at:r.at})),
  focus:PE.focus.slice(),
  note:(PE.note||'').trim(),
  round:(p.rounds&&p.rounds.length)?p.rounds[p.rounds.length-1].i:null
 };
 rec.hash=(typeof fp32==='function')?fp32(JSON.stringify(rec)):'';
 L.unshift(rec);
 return rec;
}
/* 导出的就是要送出去的那一份，一个字不多。 */
function peJson(rec){
 return JSON.stringify({
  request:rec.id, project:rec.pid, created_at:rec.at,
  task:'protein_engineering', output:rec.shape,
  wild_type:{length:rec.wt.len,sequence:rec.wt.seq,source:rec.wt.from},
  objective:{field:rec.goal.k,name:rec.goal.n,unit:rec.goal.unit,
    direction:rec.goal.dir==='降低'?'minimize':'maximize',
    project_target:rec.goal.target},
  candidate_list:rec.list,
  anchor:rec.anchor,
  measured:{include:rec.measuredKind==='single'?'single_only':'single_and_combination',
    items:rec.measured},
  rejudgements:rec.rejudge,
  tool_focus:rec.focus,
  note:rec.note||null,
  not_included:['课题名称','研究员身份','未发表的研究意图','本课题的对话记录']
 },null,1);
}

/* ── 页面 ──────────────────────────────────────────────────── */
V.penew=()=>{
 const p=PRJ();
 if(!p)return '<div class="page"><p class="mut">先选一个课题。</p></div>';
 const e=peErrors(p), say=peSay(p), wt=peWt(p);
 const goals=peGoals(p);
 const rounds=[...new Set(((typeof CANDS==='function')?CANDS(p.id):[])
   .map(c=>c.firstRound).filter(x=>x!=null))].sort((a,b)=>a-b);
 const ms=PE.goal?peMeasured(p,PE.goal,PE.mRound):[];
 const err=k=>e[k]?'<p class="pe-err">'+esc(e[k])+'</p>':'';
 const bad=k=>e[k]?' aria-invalid="true"':'';
 return `<div class="page pe">
  <div class="pg-hd">
    ${(typeof MVP!=='undefined'&&MVP)
      ? '<button class="lnk pg-back" type="button" data-go="chat">← 返回科研对话</button>'
      : '<button class="lnk pg-back" type="button" data-go="project">← 返回'+esc(p.name)+'</button>'}
    <div class="row wrap" style="gap:var(--s4);align-items:flex-end">
      <div class="col grow" style="gap:4px;min-width:0">
        <h1>蛋白改造</h1>
        <p class="pe-sub">填写野生型与改造方向；其余有就填。</p>
      </div>
    </div>
  </div>

  <section class="pe-sec">
    <h2>必填</h2>
    <label class="pe-f"><span>野生型序列 <b class="pe-req">*</b></span>
      <span class="pe-src">
        <label><input type="radio" name="pewt" value="proj" ${PE.wtSrc==='proj'?'checked':''}
          data-pe-wtsrc>本课题登记的${PRJ_WT[p.id]?'（'+PRJ_WT[p.id].length+' 个残基）':'（没有登记）'}</label>
        <label><input type="radio" name="pewt" value="paste" ${PE.wtSrc==='paste'?'checked':''}
          data-pe-wtsrc>手工粘贴</label>
      </span>
      ${PE.wtSrc==='paste'
        ?`<textarea class="input num" id="pe-wt" rows="3" spellcheck="false"
            placeholder="粘贴一条氨基酸序列">${esc(PE.wt)}</textarea>`
        :`<p class="pe-ro num">${wt?esc(wt.slice(0,72))+(wt.length>72?'…':''):'这个课题没有登记野生型'}</p>`}
      ${err('wt')}</label>

    <label class="pe-f"><span>要提升什么 <b class="pe-req">*</b></span>
      ${goals.length?`<span class="ctl ctl-sel"><select id="pe-goal"${bad('goal')}>
        <option value="">选一个指标</option>
        ${goals.map(k=>`<option value="${esc(k)}" ${PE.goal===k?'selected':''}
          >${esc(peGoalSay(k))}</option>`).join('')}
      </select><span class="car" aria-hidden="true"></span></span>`
      :'<p class="pe-ro">这个课题的规格书里还没有实测字段，先去课题页把目标定下来。</p>'}
      <span class="pe-hint">这几个来自课题的规格书。改造要往哪个数上靠，和立项时写的得是同一个。</span>
      ${err('goal')}</label>
  </section>

  <section class="pe-sec">
    <h2>可选输入<small>有就填，没有就空着</small></h2>

    <label class="pe-opt"><input type="checkbox" data-pe-on="useList" ${PE.useList?'checked':''}>
      <span><b>候选序列清单</b><em>填了就只做排序，不再生成新的</em></span></label>
    ${PE.useList?`<div class="pe-sub-f">
      <textarea class="input num" id="pe-list" rows="4" spellcheck="false"
        placeholder="一行一条，或用逗号分隔。可以是序列，也可以是 R59Q 这样的突变写法">${esc(PE.listText)}</textarea>
      <span class="pe-hint">现在填了 <b class="num">${peList().length}</b> 条</span>
      ${err('list')}</div>`:''}

    <label class="pe-opt"><input type="checkbox" data-pe-on="useAnchor" ${PE.useAnchor?'checked':''}>
      <span><b>已验证的突变（锚点）</b><em>在它的基础上找组合；锚点本身也可以是组合</em></span></label>
    ${PE.useAnchor?`<div class="pe-sub-f"><div class="pe-anchor-row">
      <label class="pe-inline"><span>突变</span>
        <input class="input num" id="pe-anchor" value="${esc(PE.anchorMut)}"
          placeholder="R59Q 或 R59Q+T70S"${bad('anchor')}></label>
      <label class="pe-inline"><span>实测分数</span>
        <input class="input num" id="pe-ascore" value="${esc(PE.anchorScore)}"
          placeholder="${esc(PE.goal?((FIELD[PE.goal]||{}).unit||'').trim()||'数值':'数值')}"></label>
      </div>
      <span class="pe-hint">写成 A-位置-B，组合用加号连起来。
        每一位都会拿野生型核对对不对得上。${
        peSplitMut(PE.anchorMut).length>1?'现在是 <b class="num">'
          +peSplitMut(PE.anchorMut).length+'</b> 个位点的组合。':''}</span>
      ${err('anchor')}${err('anchorScore')}</div>`:''}

    <!-- 这一项是端砚独有的：场景 D 要的「一批单点突变及其实测分数」，
         候选库里已经有了，而且带得出每条的来源、处置和复核改判。 -->
    <label class="pe-opt"><input type="checkbox" data-pe-on="useMeasured" ${PE.useMeasured?'checked':''}>
      <span><b>已测突变与实测分数</b><em>从本课题候选库选取，无需导出 CSV</em></span></label>
    ${PE.useMeasured?`<div class="pe-sub-f">
      <span class="ctl ctl-sel"><label class="sr" for="pe-round">取哪一轮</label>
        <select id="pe-round">
          <option value="all" ${PE.mRound==='all'?'selected':''}>全部轮次</option>
          ${rounds.map(r=>`<option value="${r}" ${String(PE.mRound)===String(r)?'selected':''}
            >R${r}</option>`).join('')}
        </select><span class="car" aria-hidden="true"></span></span>
      ${PE.goal?(()=>{const sp=peMeasuredSplit(p,PE.goal,PE.mRound);
       const rj=ms.filter(x=>x.rejudged).length, cb=ms.filter(x=>x.n>1).length;
       return `<div class="pe-kind" role="group" aria-label="取哪一类突变">
        ${[['single','仅单点',sp.single],['all','单点与组合',sp.all]].map(([k,n,c])=>
          `<button type="button" class="pill${PE.mKind===k?' on':''}" data-pe-mkind="${k}"
            aria-pressed="${PE.mKind===k}">${n} <small>${c}</small></button>`).join('')}
       </div>
       <div class="pe-take">
        <p>已选 <b class="num">${ms.length}</b> 条已测突变${
          cb?'（其中 <b class="num">'+cb+'</b> 条是组合）':''}${
          rj?'，<b class="num">'+rj+'</b> 条复核改判过':''}。${
          PE.mKind==='single'&&sp.combo
            ? '另有 <b class="num">'+sp.combo+'</b> 条组合突变未选入。'
            : ''}</p>
        ${ms.length?`<div class="pe-take-list">${ms.slice(0,12).map(x=>
          '<span class="pe-chip'+(x.rejudged?' is-rj':'')+(x.n>1?' is-cb':'')+'">'
          +esc(x.mut)+' '+esc(String(x.score))+(x.rejudged?' 改判':'')+'</span>').join('')}${
          ms.length>12?'<span class="pe-chip is-more">还有 '+(ms.length-12)+' 条</span>':''}</div>`:''}
       </div>`})():'<p class="pe-hint">先把「要提升什么」选上，才知道取哪个字段的分数。</p>'}
      ${err('measured')}</div>`:''}
  </section>

  <section class="pe-sec">
    <h2>这一轮让它重点用哪几类<small>默认全开</small></h2>
    <div class="pe-focus">${PE_FOCUS.map(([k,n])=>
      `<label class="pe-tag"><input type="checkbox" data-pe-focus="${k}"
        ${PE.focus.indexOf(k)>=0?'checked':''}>${esc(n)}</label>`).join('')}</div>
    <span class="pe-hint">工具不是越多越好——给太多，返回里的噪声也多。不勾就是全开。</span>
    <label class="pe-f"><span>给它一句话（可不填）</span>
      <input class="input" id="pe-note" value="${esc(PE.note)}"
        placeholder="例如：优先看界面残基，别动催化口袋"></label>
  </section>

  <!-- 输出形态是推导出来的，不是选出来的。研究员说得出自己有什么，
       说不出该选哪个算法——所以这句话由产品来写。 -->
  <section class="pe-say">
    <h2>本轮产出</h2>
    <ul class="pe-have">${say.have.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>
    <p class="pe-out">${say.out.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</p>
  </section>

  <footer class="pe-foot">
    <span class="pe-foot-s">${Object.keys(e).length
      ? '还差 '+Object.keys(e).length+' 项没填对'
      : '填齐了。这条通道还没接进产品，先生成一份请求。'}</span>
    <span class="grow"></span>
    <button class="btn btn-pri" type="button" data-pe-make
      ${Object.keys(e).length?'disabled title="先把标红的几项填对"':''}>生成请求</button>
  </footer>
 </div>`;
};

/* ── 交互 ──────────────────────────────────────────────────── */
function peBind(root){
 if(S.route!=='penew')return;
 const q=(s,f)=>root.querySelectorAll(s).forEach(f);
 const keep=(id,fn)=>{const el=root.querySelector(id);if(!el)return;
  el.oninput=()=>{const pos=el.selectionStart;fn(el.value);render();
   const n=document.querySelector(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}};};
 q('[data-pe-wtsrc]',r=>r.onchange=()=>{PE.wtSrc=r.value;render()});
 keep('#pe-wt',v=>PE.wt=v);
 keep('#pe-list',v=>PE.listText=v);
 keep('#pe-anchor',v=>PE.anchorMut=v);
 keep('#pe-ascore',v=>PE.anchorScore=v);
 keep('#pe-note',v=>PE.note=v);
 const g=root.querySelector('#pe-goal');
 if(g)g.onchange=()=>{PE.goal=g.value;render()};
 const r=root.querySelector('#pe-round');
 if(r)r.onchange=()=>{PE.mRound=r.value;render()};
 q('[data-pe-mkind]',b=>b.onclick=()=>{PE.mKind=b.dataset.peMkind;render()});
 q('[data-pe-on]',cb=>cb.onchange=()=>{PE[cb.dataset.peOn]=cb.checked;render()});
 q('[data-pe-focus]',cb=>cb.onchange=()=>{
  const k=cb.dataset.peFocus,i=PE.focus.indexOf(k);
  if(cb.checked){if(i<0)PE.focus.push(k)}else if(i>=0)PE.focus.splice(i,1);
  render()});
 q('[data-pe-make]',b=>b.onclick=()=>{
  const p=PRJ();if(Object.keys(peErrors(p)).length)return;
  const rec=peBuild(p);
  peReview(rec);
 });
}
/* 送出去之前先看清楚送的是什么：
   明确写出不送什么，由研究员确认。 */
function peReview(rec){
 const n=rec.measured.length, rj=rec.rejudge.length;
 const body='<p class="rs-help">改造模型还没有接进来，所以这份请求先存在课题里，'
  +'等接通了直接送。</p>'
  +'<div class="pe-rev"><h3>会送出去的</h3><ul>'
  +'<li>野生型序列（'+rec.wt.len+' 个残基，'+esc(rec.wt.from)+'）</li>'
  +'<li>方向：'+esc(rec.goal.dir+' '+rec.goal.n)
   +(rec.goal.target?'，课题目标 '+esc(CMP[rec.goal.target.cmp]||rec.goal.target.cmp)+' '
     +rec.goal.target.v+esc(((typeof FIELD!=='undefined'&&FIELD[rec.goal.k])||{}).unit||''):'')+'</li>'
  +(rec.list.length?'<li>你给的 '+rec.list.length+' 条候选</li>':'')
  +(rec.anchor?'<li>锚点突变 '+esc(rec.anchor.mut)
    +(rec.anchor.score==null?'（没填分数）':'，实测 '+rec.anchor.score)+'</li>':'')
  +(n?'<li>'+n+' 条单点突变及其实测分数（含编号与轮次）</li>':'')
  +(rj?'<li><b>'+rj+' 条复核改判记录</b>：原来是什么、改成什么、为什么</li>':'')
  +(rec.focus.length?'<li>工具侧重：'+rec.focus.map(k=>
    esc((PE_FOCUS.find(x=>x[0]===k)||[])[1]||k)).join('、')+'</li>':'')
  +(rec.note?'<li>你写的那句话</li>':'')
  +'</ul><h3>不会送出去的</h3><ul class="pe-rev-no">'
  +'<li>课题名称</li><li>研究员身份</li><li>未发表的研究意图</li><li>本课题的对话记录</li>'
  +'</ul></div>'
  +(rj?'<p class="rs-help">改判记录必须跟着走：「测定失败」复核成「有结果」会改变结论，'
    +'不带它，模型学到的是错标签。</p>':'');
 modal('请求 '+rec.id,body,'存进课题',()=>{
  S.pjtab='exp';go('project');
  toast('已存成 '+rec.id+'，在课题的实验页签里，可以导出');
 });
}
function peDl(id){
 const rec=PEQ(S.pid).find(x=>x.id===id);if(!rec)return;
 const name=rec.pid+'_'+rec.id+'_'+rec.shape+'.json';
 dl(name,peJson(rec),'application/json').then(r=>toast(
  r==='saved'?name+' 已保存':r==='declined'?'已取消':'导出失败'));
}
document.addEventListener('click',function(ev){
 const t=ev.target.closest&&ev.target.closest('[data-pe-dl],[data-pe-del],[data-pe-view]');
 if(!t)return;ev.preventDefault();
 if(t.dataset.peDl)return peDl(t.dataset.peDl);
 if(t.dataset.peView){
  const rec=PEQ(S.pid).find(x=>x.id===t.dataset.peView);
  if(rec)modal(rec.id,'<pre class="ms-pre">'+esc(peJson(rec))+'</pre>','关闭',()=>true);
  return;
 }
 if(t.dataset.peDel){
  const L=PEQ(S.pid),i=L.findIndex(x=>x.id===t.dataset.peDel);
  if(i<0)return;
  modal('删掉 '+t.dataset.peDel,'<p class="rs-help">这份请求会从课题里删掉，删了不能恢复。</p>',
    '删掉',()=>{L.splice(i,1);render();toast('已删掉')});
 }
});

/* 实验页签里那一段：送出去的和回来的，这是「还没送出去的」。 */
function peSection(p){
 const L=PEQ(p.id);
 if(!L.length)return '';
 return '<div class="pjx-sec"><span class="lbl">待送出的改造请求</span>'
  +'<span class="t-xs mut2 num">'+L.length+'</span></div>'
  +'<p class="pe-note">改造模型还没有接进来。请求先存着，可以导出。</p>'
  +L.map(x=>'<div class="pe-card"><div class="pe-card-h">'
   +'<span class="pe-card-n">'+esc(x.shapeN)+'<em>'+esc(x.goal.dir+' '+x.goal.n)+'</em></span>'
   +'<span class="t-xs mut2 num">'+esc(x.id)+'</span></div>'
   +'<p class="pe-card-m">'+esc(x.at)+'　野生型 '+x.wt.len+' 残基'
   +(x.list.length?'　候选 '+x.list.length+' 条':'')
   +(x.anchor?'　锚点 '+esc(x.anchor.mut):'')
   +(x.measured.length?'　实测 '+x.measured.length+' 条':'')
   +(x.rejudge.length?'　含 '+x.rejudge.length+' 条改判':'')+'</p>'
   +'<div class="pe-card-f">'
   +'<button class="ms-act" type="button" data-pe-view="'+esc(x.id)+'">看要送什么</button>'
   +'<button class="ms-act" type="button" data-pe-dl="'+esc(x.id)+'">导出 json</button>'
   +'<button class="ms-act" type="button" data-pe-del="'+esc(x.id)+'">删掉</button>'
   +'</div></div>').join('');
}

const peOriginalBind=wbBind;
wbBind=function(root){peOriginalBind(root);try{peBind(root)}catch(e){}};
/* 换课题就把表单清空：上一个蛋白的野生型留在框里，是会出事的。 */
let peLastPid=null;
const peOriginalRender=render;
render=function(){
 if(S.route==='penew'&&S.pid!==peLastPid){
  peLastPid=S.pid;
  Object.assign(PE,{wtSrc:'proj',wt:'',goal:'',useList:false,listText:'',
    useAnchor:false,anchorMut:'',anchorScore:'',useMeasured:false,mRound:'all',
    focus:[],note:''});
 }
 return peOriginalRender.apply(this,arguments);
};
