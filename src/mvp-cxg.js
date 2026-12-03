/* 数据库 → CZ CELLxGENE Discover

   数据库那一页列的是「有哪些源」，所以 cellxgene 在那一页是一张卡；
   点进来这一页，才是这个源里有什么、怎么筛、怎么带进对话。

   这个源只对得上「虚拟细胞」一个方向，而且对不上它的主线用例——
   全库 2302 个数据集里带扰动标注的只有 7 个，带遗传扰动策略的 0 个。
   这句话写在页面上，不藏在脚注里：它决定了这条线能不能靠这个源。 */

const CXGS={q:'',org:'all',dis:'all',asy:'all',kind:'all',sort:'n',page:1};
const CXG_PAGE=20;

function cxgFmtN(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function cxgSize(b){return b?(b/1073741824>=1?(b/1073741824).toFixed(1)+' GB'
  :Math.round(b/1048576)+' MB'):'—'}

/* 下拉的取值从这一份快照里数出来，不是手写的清单 */
function cxgOpts(key){
  const m={};
  CXG.rows.forEach(r=>(r[key]||[]).forEach(v=>m[v]=(m[v]||0)+1));
  return Object.entries(m).sort((a,b)=>b[1]-a[1]);
}
function cxgList(){
  const q=CXGS.q.trim().toLowerCase();
  let L=CXG.rows.filter(r=>{
    if(CXGS.org!=='all'&&(r.org||[]).indexOf(CXGS.org)<0)return false;
    if(CXGS.dis!=='all'&&(r.dis||[]).indexOf(CXGS.dis)<0)return false;
    if(CXGS.asy!=='all'&&(r.asy||[]).indexOf(CXGS.asy)<0)return false;
    if(CXGS.kind==='pt'&&!(r.pt||[]).length)return false;
    if(CXGS.kind==='sp'&&!r.sp)return false;
    if(!q)return true;
    return [r.t,(r.tis||[]).join(' '),(r.dis||[]).join(' '),(r.asy||[]).join(' '),r.cite]
      .join(' ').toLowerCase().indexOf(q)>=0;
  });
  L.sort(CXGS.sort==='n'?(a,b)=>b.n-a.n:(a,b)=>String(b.at).localeCompare(String(a.at)));
  return L;
}

function cxgSel(id,label,key,cur,opts){
  return '<div class="field" style="width:auto"><label class="sr" for="'+id+'">'+esc(label)+'</label>'
   +'<span class="ctl ctl-sel"><select id="'+id+'" data-cxg="'+key+'">'
   +'<option value="all">'+esc(label)+'（全部）</option>'
   +opts.map(([v,n])=>'<option value="'+esc(v)+'"'+(cur===v?' selected':'')+'>'
     +esc(v)+'（'+n+'）</option>').join('')
   +'</select><span class="car" aria-hidden="true"></span></span></div>';
}

V.cxg=()=>{
  const L=cxgList();
  const start=(CXGS.page-1)*CXG_PAGE, rows=L.slice(start,start+CXG_PAGE);
  const pages=Math.max(1,Math.ceil(L.length/CXG_PAGE));
  return `<div class="page">
   <div class="pg-hd">
     <button class="lnk pg-back" type="button" data-mvgo="data">← 数据库</button>
     <div class="row wrap" style="gap:var(--s4);align-items:flex-end">
       <div class="col grow" style="gap:6px;min-width:0">
         <h1>CZ CELLxGENE Discover</h1>
         <p class="t-sm">公开的单细胞图谱库。全库 ${cxgFmtN(CXG.total)} 个数据集、
           ${cxgFmtN(CXG.cells)} 个细胞，其中空间转录组 ${CXG.spatial} 个。</p></div>
       <a class="btn" href="${esc(CXG.site)}" target="_blank" rel="noopener">在 cellxgene 打开</a>
     </div>
   </div>

   <div class="card mv-note">
     <strong>这个源喂得了什么、喂不了什么</strong>
     <p>喂得了：细胞类型参考、疾病对照、跨组织基线——虚拟细胞方向的基线和对照可以从这里取。</p>
     <p>喂不了扰动预测：全库带扰动标注的只有 <b class="num">${CXG.perturb}</b> 个，
        带遗传扰动策略的 <b class="num">${CXG.genetic}</b> 个，一个 CRISPR 都没有。
        要做扰动预测得另找数据源。</p>
     <p class="t-sm">${esc(CXG.at)} 的快照，共收了 ${CXG.rows.length} 条：
        全部 ${CXG.perturb} 个带扰动的，加上细胞数最多的 ${CXG.rows.length-CXG.perturb} 个。
        它的接口不发跨域头，页面里拉不到，所以这里是快照不是实时。</p>
   </div>

   <div class="row wrap" style="gap:var(--s3);align-items:flex-end">
     <div class="field" style="width:auto"><label class="sr" for="cxgq">搜索</label>
       <input id="cxgq" class="input" value="${esc(CXGS.q)}" placeholder="搜名称、组织、疾病、技术"
         style="width:16rem;height:2rem;min-height:2rem"></div>
     ${cxgSel('cxgorg','物种','org',CXGS.org,cxgOpts('org'))}
     ${cxgSel('cxgdis','疾病','dis',CXGS.dis,cxgOpts('dis').slice(0,20))}
     ${cxgSel('cxgasy','技术','asy',CXGS.asy,cxgOpts('asy').slice(0,20))}
     <span class="grow"></span>
     <div class="mv-pills" style="margin:0">
       ${[['all','全部'],['pt','带扰动'],['sp','空间']].map(([k,n])=>
         `<button type="button" class="pill${CXGS.kind===k?' on':''}" data-cxgkind="${k}"
           aria-pressed="${CXGS.kind===k}">${n}</button>`).join('')}
     </div>
   </div>

   <p class="t-sm">${L.length} 条${L.length!==CXG.rows.length?'（共 '+CXG.rows.length+' 条）':''}</p>

   ${rows.length?`<div class="tbl-wrap"><table class="cxg-t">
     <thead><tr><th>数据集</th><th>物种</th><th>组织</th><th>疾病</th><th>技术</th>
       <th class="num">细胞</th><th>H5AD</th><th><span class="sr">操作</span></th></tr></thead>
     <tbody>${rows.map(r=>`<tr>
       <td><span class="cxg-n">${esc(r.t)}</span>
         ${(r.pt||[]).length?'<span class="chip c-dry">扰动 '+esc(r.pt.join('、'))+'</span>':''}
         ${r.sp?'<span class="chip c-mut">空间</span>':''}
         ${r.cite?'<span class="cxg-c">'+esc(r.cite)+'</span>':''}</td>
       <td>${esc((r.org||[]).join('、'))}</td>
       <td>${esc((r.tis||[]).slice(0,2).join('、'))}${(r.tis||[]).length>2?' 等':''}</td>
       <td>${esc((r.dis||[]).join('、'))}</td>
       <td>${esc((r.asy||[]).slice(0,2).join('、'))}</td>
       <td class="num">${cxgFmtN(r.n)}</td>
       <td class="num">${cxgSize(r.sz)}</td>
       <td class="cxg-a">
         <button class="lnk" type="button" data-cxgask="${esc(r.id)}">带进对话</button>
         <button class="lnk" type="button" data-cxgcopy="${esc(r.id)}">复制链接</button>
         ${r.ex?'<a class="lnk" href="'+esc(r.ex)+'" target="_blank" rel="noopener">查看</a>':''}
       </td></tr>`).join('')}</tbody></table></div>
    ${pages>1?`<div class="row" style="gap:var(--s2);align-items:center;justify-content:center">
       <button class="btn" type="button" data-cxgpage="${CXGS.page-1}"
         ${CXGS.page<=1?'disabled':''}>上一页</button>
       <span class="t-sm num">${CXGS.page} / ${pages}</span>
       <button class="btn" type="button" data-cxgpage="${CXGS.page+1}"
         ${CXGS.page>=pages?'disabled':''}>下一页</button></div>`:''}`
   :`<div class="mv-empty"><h2>没有匹配的数据集</h2>
      <p>换个筛选条件，或者清空搜索词。</p>
      <button class="btn" type="button" data-cxgreset>看全部</button></div>`}
  </div>`;
};

/* 带进对话：把这个数据集挂到下一句话上，并且把来源一起带着——
   研究员是先有数据才来的，这一步就是数据进对话的那个口。 */
function cxgAsk(id){
  const r=CXG.rows.find(x=>x.id===id);if(!r)return;
  MV_EXPERT='vcell';
  S.ask='用「'+r.t+'」这份数据（'+(r.org||[]).join('、')+'，'
    +cxgFmtN(r.n)+' 个细胞）做分析：';
  S.useDocs=(S.useDocs||[]).concat([r.t]);
  go('chat');
  setTimeout(()=>{const t=document.getElementById('ask');
    if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}},60);
}
function cxgCopy(id){
  const r=CXG.rows.find(x=>x.id===id);if(!r||!r.u)return;
  const done=()=>toast('已复制 H5AD 链接（'+cxgSize(r.sz)+'）');
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(r.u).then(done,()=>prompt('复制这个链接：',r.u));
  else prompt('复制这个链接：',r.u);
}

/* 数据库那一页上，把这个源作为一张卡插进去 */
function cxgSourceCard(){
  const host=document.querySelector('.page .pg-hd');
  if(!host||document.querySelector('.cxg-src'))return;
  const d=document.createElement('section');
  d.className='mv-sec cxg-src';
  d.innerHTML='<h2 class="mv-wb-h">已接进来的公共数据源</h2>'
   +'<article class="mv-bt" style="max-width:34rem">'
   +'<div class="row" style="gap:var(--s2);align-items:center">'
     +'<strong class="grow">CZ CELLxGENE Discover</strong>'
     +'<span class="chip c-ok">已接入</span></div>'
   +'<p class="mv-bt-n">单细胞图谱 · 虚拟细胞方向<br>'
     +'<span class="num">'+cxgFmtN(CXG.total)+' 个数据集 · '+cxgFmtN(CXG.cells)+' 个细胞</span></p>'
   +'<p class="mv-bt-n">带扰动标注的只有 '+CXG.perturb+' 个，做不了扰动预测。</p>'
   +'<div class="row" style="gap:var(--s2);margin-top:auto">'
     +'<span class="grow"></span>'
     +'<button class="btn" type="button" data-cxgopen>打开</button></div>'
   +'</article>';
  host.parentNode.insertBefore(d,host.nextSibling);
  d.querySelector('[data-cxgopen]').onclick=()=>go('cxg');
}

function cxgBind(root){
  const q=(s,f)=>root.querySelectorAll(s).forEach(f);
  if(S.route==='data')cxgSourceCard();
  q('[data-cxg]',el=>el.onchange=()=>{CXGS[el.dataset.cxg]=el.value;CXGS.page=1;render()});
  q('[data-cxgkind]',b=>b.onclick=()=>{CXGS.kind=b.dataset.cxgkind;CXGS.page=1;render()});
  q('[data-cxgpage]',b=>b.onclick=()=>{CXGS.page=Number(b.dataset.cxgpage)||1;render()});
  q('[data-cxgask]',b=>b.onclick=()=>cxgAsk(b.dataset.cxgask));
  q('[data-cxgcopy]',b=>b.onclick=()=>cxgCopy(b.dataset.cxgcopy));
  q('[data-cxgreset]',b=>b.onclick=()=>{
    Object.assign(CXGS,{q:'',org:'all',dis:'all',asy:'all',kind:'all',page:1});render()});
  const inp=root.querySelector('#cxgq');
  if(inp&&!inp._cxg){
    inp._cxg=1;
    let t;inp.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{
      CXGS.q=inp.value;CXGS.page=1;render();
      const n=document.getElementById('cxgq');
      if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},250)};
  }
}
