/* 数据库 → scPerturb

   这个源补的是 cellxgene 补不了的那一块：扰动预测。
   扰动预测要的是带扰动标注的原始 h5ad——按扰动划留出集、和基线比，
   都得有「扰动是什么」这一列。这个源给的正是这个。 */

const SCPS={q:'',pt:'all',comb:'all',page:1};
const SCP_PAGE=20;

/* 扰动按三类归：改基因、给药、给信号。归不了的照实说「未标注」，不猜。 */
const SCP_BRANCH=[
 ['gene','基因扰动',   /CRISPR/i],
 ['drug','药物 / 化合物', /drug/i],
 ['signal','信号 / 刺激', /cytokine|stim/i]
];
function scpBranch(pt){
 if(!pt)return [];
 return SCP_BRANCH.filter(([,,re])=>re.test(pt)).map(([k])=>k);
}
function scpBranchName(k){const f=SCP_BRANCH.find(x=>x[0]===k);return f?f[1]:k}
function scpCount(k){return SCP.rows.filter(r=>scpBranch(r.pt).indexOf(k)>=0).length}

function scpList(){
 const q=SCPS.q.trim().toLowerCase();
 let L=SCP.rows.filter(r=>{
  if(SCPS.pt==='none'&&r.pt)return false;
  if(SCPS.pt!=='all'&&SCPS.pt!=='none'&&scpBranch(r.pt).indexOf(SCPS.pt)<0)return false;
  if(SCPS.comb==='y'&&!r.comb)return false;
  if(!q)return true;
  return [r.f,r.t,r.pt,r.org,r.meth,r.tis,r.dis].join(' ').toLowerCase().indexOf(q)>=0;
 });
 return L.sort((a,b)=>b.sz-a.sz);
}

V.scp=()=>{
 const L=scpList();
 const start=(SCPS.page-1)*SCP_PAGE, rows=L.slice(start,start+SCP_PAGE);
 const pages=Math.max(1,Math.ceil(L.length/SCP_PAGE));
 const tabs=[['all','全部',SCP.rows.length]]
   .concat(SCP_BRANCH.map(([k,n])=>[k,n,scpCount(k)]))
   .concat([['none','未标注',SCP.rows.length-SCP.labeled]])
   .filter(([,,n])=>n>0);
 return `<div class="page">
  <div class="pg-hd">
    <button class="lnk pg-back" type="button" data-mvgo="data">← 返回数据库</button>
    <div class="row wrap" style="gap:var(--s4);align-items:flex-end">
      <div class="col grow" style="gap:6px;min-width:0">
        <h1>scPerturb</h1>
        <p class="t-sm">带扰动标注的单细胞数据。${SCP.studies} 个研究、${SCP.files} 个 h5ad
          文件，合计 ${(SCP.bytes/1e9).toFixed(1)} GB，${esc(SCP.lic)}。</p></div>
      <a class="btn" href="${esc(SCP.site)}" target="_blank" rel="noopener">在 scPerturb 打开</a>
    </div>
  </div>

  <div class="card mv-note">
    <strong>为什么要这个源</strong>
    <p>cellxgene 那边 ${CXG.total} 个数据集里带扰动的只有 ${CXG.perturb} 个，一个 CRISPR 都没有，
       不足以支撑扰动预测。这里三类扰动都有：
       ${SCP_BRANCH.map(([k,n])=>esc(n)+' <b class="num">'+scpCount(k)+'</b> 个').join('、')}，
       另有 <b class="num">${SCP.comb}</b> 个文件标了组合扰动。</p>
    <p>格式是 h5ad，单细胞领域的通用格式，可直接使用，无需转换格式。</p>
    <p class="t-sm">${esc(SCP.at)} 的快照。文件名、大小、下载直链来自 Zenodo（版本 ${esc(SCP.ver)}）；
       扰动类型、物种、方法、组织、扰动数来自 scPerturb 仓库 2022-09 的那张表，
       所以 2023 年以后新加的 ${SCP.files-SCP.labeled} 个文件对不上，类型写「未标注」，没有猜。</p>
  </div>

  <div class="row wrap" style="gap:var(--s3);align-items:flex-end">
    <div class="field" style="width:auto"><label class="sr" for="scpq">搜索</label>
      <input id="scpq" class="input" value="${esc(SCPS.q)}" placeholder="搜研究、扰动、物种、细胞系"
        style="width:16rem;height:2rem;min-height:2rem"></div>
    <span class="grow"></span>
    <div class="mv-pills" style="margin:0">
      ${tabs.map(([k,n,num])=>`<button type="button" class="pill${SCPS.pt===k?' on':''}"
        data-scppt="${k}" aria-pressed="${SCPS.pt===k}">${esc(n)} <small>${num}</small></button>`).join('')}
    </div>
    <button type="button" class="pill${SCPS.comb==='y'?' on':''}" data-scpcomb
      aria-pressed="${SCPS.comb==='y'}">只看组合扰动</button>
  </div>

  <p class="t-sm">${L.length} 个文件${L.length!==SCP.rows.length?'（共 '+SCP.rows.length+' 个）':''}</p>

  ${rows.length?`<div class="tbl-wrap"><table class="cxg-t">
    <thead><tr><th>文件</th><th>扰动</th><th>物种</th><th>方法</th><th>细胞系 / 组织</th>
      <th class="num">扰动数</th><th class="num">大小</th><th><span class="sr">操作</span></th></tr></thead>
    <tbody>${rows.map(r=>`<tr>
      <td><span class="cxg-n">${esc(r.f)}</span>
        ${r.t?'<span class="cxg-c">'+esc(r.t)+'</span>':''}</td>
      <td>${r.pt?esc(r.pt):'<span class="t-sm">未标注</span>'}
        ${r.comb?'<span class="chip c-dry">组合</span>':''}
        ${r.time?'<span class="chip c-mut">多时间点</span>':''}
        ${r.conc?'<span class="chip c-mut">多浓度</span>':''}</td>
      <td>${esc(r.org)}</td>
      <td>${esc(r.meth)}</td>
      <td>${esc(r.tis)}</td>
      <td class="num">${esc(r.np)}</td>
      <td class="num">${(r.sz/1e9>=1?(r.sz/1e9).toFixed(1)+' GB':Math.round(r.sz/1e6)+' MB')}</td>
      <td class="cxg-a">
        <button class="lnk" type="button" data-scpask="${esc(r.f)}">引用到当前对话</button>
        <button class="lnk" type="button" data-scpcopy="${esc(r.f)}">复制链接</button>
        ${r.doi?'<a class="lnk" href="'+esc(r.doi)+'" target="_blank" rel="noopener">原文</a>':''}
      </td></tr>`).join('')}</tbody></table></div>
   ${pages>1?`<div class="row" style="gap:var(--s2);align-items:center;justify-content:center">
      <button class="btn" type="button" data-scppage="${SCPS.page-1}"
        ${SCPS.page<=1?'disabled':''}>上一页</button>
      <span class="t-sm num">${SCPS.page} / ${pages}</span>
      <button class="btn" type="button" data-scppage="${SCPS.page+1}"
        ${SCPS.page>=pages?'disabled':''}>下一页</button></div>`:''}`
  :`<div class="mv-empty"><h2>没有匹配的文件</h2>
     <button class="btn" type="button" data-scpreset>看全部</button></div>`}
 </div>`;
};

function scpAsk(f){
 const r=SCP.rows.find(x=>x.f===f);if(!r)return;
 MV_EXPERT='vcell';
 S.ask='用 '+r.f+'（'+(r.pt||'扰动类型未标注')+'，'+(r.org||'')+'，'
   +(r.np?r.np+' 个扰动':'')+'）做分析：';
 S.useDocs=(S.useDocs||[]).concat([r.f]);
 go('chat');
 setTimeout(()=>{const t=document.getElementById('ask');
   if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}},60);
}
function scpCopy(f){
 const r=SCP.rows.find(x=>x.f===f);if(!r||!r.u)return;
 const done=()=>toast('已复制下载直链');
 if(navigator.clipboard&&navigator.clipboard.writeText)
   navigator.clipboard.writeText(r.u).then(done,()=>prompt('复制这个链接：',r.u));
 else prompt('复制这个链接：',r.u);
}

/* 数据库页上的第二张源卡 */
function scpSourceCard(){
 const sec=document.querySelector('.cxg-src');
 if(!sec||sec.querySelector('.scp-card'))return;
 const a=document.createElement('article');
 a.className='mv-bt scp-card';
 a.style.maxWidth='34rem';
 a.innerHTML='<div class="row" style="gap:var(--s2);align-items:center">'
  +'<strong class="grow">scPerturb</strong><span class="chip c-ok">目录快照 · 可引用链接</span></div>'
  +'<p class="mv-bt-n">带扰动标注的单细胞数据 · 虚拟细胞方向<br>'
   +'<span class="num">'+SCP.studies+' 个研究 · '+SCP.files+' 个 h5ad · '
   +(SCP.bytes/1e9).toFixed(1)+' GB</span></p>'
  +'<p class="mv-bt-n">'+SCP_BRANCH.map(([k,n])=>esc(n)+' '+scpCount(k)+' 个').join('、')+'</p>'
  +'<div class="row" style="gap:var(--s2);margin-top:auto">'
   +'<span class="grow"></span>'
   +'<button class="btn" type="button" data-scpopen>浏览数据集</button></div>';
 /* 和 cellxgene 那张并排 */
 const wrap=sec.querySelector('.mv-srcs')||(()=>{
   const w=document.createElement('div');w.className='mv-srcs';
   const first=sec.querySelector('.mv-bt');
   sec.insertBefore(w,first);w.appendChild(first);return w;})();
 wrap.appendChild(a);
 a.querySelector('[data-scpopen]').onclick=()=>go('scp');
}

function scpBind(root){
 const q=(s,f)=>root.querySelectorAll(s).forEach(f);

 q('[data-scppt]',b=>b.onclick=()=>{SCPS.pt=b.dataset.scppt;SCPS.page=1;render()});
 q('[data-scpcomb]',b=>b.onclick=()=>{SCPS.comb=SCPS.comb==='y'?'all':'y';SCPS.page=1;render()});
 q('[data-scppage]',b=>b.onclick=()=>{SCPS.page=Number(b.dataset.scppage)||1;render()});
 q('[data-scpask]',b=>b.onclick=()=>scpAsk(b.dataset.scpask));
 q('[data-scpcopy]',b=>b.onclick=()=>scpCopy(b.dataset.scpcopy));
 q('[data-scpreset]',b=>b.onclick=()=>{
   Object.assign(SCPS,{q:'',pt:'all',comb:'all',page:1});render()});
 const inp=root.querySelector('#scpq');
 if(inp&&!inp._scp){
  inp._scp=1;let t;
  inp.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{
    SCPS.q=inp.value;SCPS.page=1;render();
    const n=document.getElementById('scpq');
    if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},250)};
 }
}
