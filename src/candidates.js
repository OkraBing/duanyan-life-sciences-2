/* 候选页（2026-12-01）

   在这之前，候选在整个产品里只出现在一个地方：对话里的一张卡，
   写死 slice(0,10)，卡头写着「前 10 / N 条」。没有翻页、没有筛选、
   没有排序、没有勾选。研究员最常打交道的那张表，是一条聊天记录里的只读截断。

   这一页同时关掉用例里的两条缺口：

   1「挑候选表达不了优先挑 KD 已达标的」
     那句话里有四个条件：轮次、条数、排序依据、筛选条件。
     原先的入口（往对话框里塞一句话）只表达得了条数。
     这一页四个都在工具栏上，「按当前排序挑 N 条」把它们合起来用。

   2「列表是按几十条设计的」
     暗病毒那条线是 63,938 个 vOTU，差四个数量级。
     所以只渲染当前这一页，筛选和排序在数组上做，不往 DOM 里塞几万行。

   列、量词、编号、认它的那一栏全部跟着候选类型走（期三那张表），
   不再写死「突变」。 */

const CD_PAGE=50;
/* 页面自己的筛选状态。S.flt 那一套是写死蛋白字段的（cys / dev / iptm），
   换个方向就全不对，所以这里单起一份，按规格书的字段走。 */
const CD={round:'all',disp:'all',spec:'all',q:'',sort:{k:'id',dir:'asc'},page:1};

function cdFields(p){return (typeof projFields==='function')?projFields(p):[]}

/* 排序取值。编号按自然顺序，字段按 mv 取——没测过的排在最后，
   不当成 0：0 是一个值，没测过不是。 */
function cdVal(c,k,p){
 if(k==='id')return String(c.id||'');
 if(k==='mark')return (typeof candMark==='function')?candMark(c,p):'';
 if(k==='round')return c.firstRound==null?-1:c.firstRound;
 if(k==='disp')return ((typeof DISPOSITION!=='undefined'&&DISPOSITION[c.disposition])||{}).n||'';
 if(k==='hit')return (typeof isHit==='function'&&isHit(c,p))?1:0;
 return (typeof mv==='function')?mv(c,k):null;
}
function cdSort(list,p){
 const {k,dir}=CD.sort, s=dir==='asc'?1:-1;
 return list.slice().sort((a,b)=>{
  const x=cdVal(a,k,p),y=cdVal(b,k,p);
  /* 没有值的一律沉底，不管升序降序——它不是「最小」，它是「没有」 */
  if(x==null&&y==null)return 0;
  if(x==null)return 1;
  if(y==null)return -1;
  if(typeof x==='number'&&typeof y==='number')return (x-y)*s;
  return String(x).localeCompare(String(y),'zh')*s;
 });
}
function cdFilter(p){
 const all=(typeof CANDS==='function')?CANDS(p.id):[];
 const q=CD.q.trim().toLowerCase();
 return all.filter(c=>{
  if(CD.round!=='all'&&String(c.firstRound)!==String(CD.round))return false;
  if(CD.disp!=='all'&&c.disposition!==CD.disp)return false;
  if(CD.spec==='hit'&&!(typeof isHit==='function'&&isHit(c,p)))return false;
  if(CD.spec==='miss'){
   /* 「未达标」只在测过的里面说。没测过的既不算达标也不算未达标——
      把它们混进来，分母就错了，和对账那一处是同一个道理。 */
   if(c.disposition!=='measured')return false;
   if(typeof isHit==='function'&&isHit(c,p))return false;
  }
  if(CD.spec==='untested'&&c.disposition==='measured')return false;
  if(q){
   const mark=(typeof candMark==='function')?candMark(c,p):'';
   if((String(c.id)+' '+mark).toLowerCase().indexOf(q)<0)return false;
  }
  return true;
 });
}
/* 筛完排好的那一份，记一下。翻页、勾选、全选都会重渲，
   但筛选和排序并没变——六万条上每次重排一遍，翻一页要小半秒。
   口径里带上候选条数和改判次数：数据变了就重算，不会拿旧的糊弄。 */
let cdMemo={sig:'',L:null};
function cdSig(p){
 const n=(typeof CANDS==='function')?CANDS(p.id).length:0;
 const rj=(typeof REJUDGE!=='undefined')?REJUDGE.length:0;
 return [p.id,n,rj,CD.round,CD.disp,CD.spec,CD.q,CD.sort.k,CD.sort.dir].join('|');
}
function cdList(p){
 const sig=cdSig(p);
 if(cdMemo.sig===sig&&cdMemo.L)return cdMemo.L;
 const L=cdSort(cdFilter(p),p);
 cdMemo={sig,L};
 return L;
}
/* 这一页要显示的那几十条。几万条的时候，只有这几十条进 DOM。 */
function cdPage(p){
 const L=cdList(p);
 const pages=Math.max(1,Math.ceil(L.length/CD_PAGE));
 if(CD.page>pages)CD.page=pages;
 if(CD.page<1)CD.page=1;
 const from=(CD.page-1)*CD_PAGE;
 return {L,pages,from,rows:L.slice(from,from+CD_PAGE)};
}

/* ── 页面 ──────────────────────────────────────────────────── */
V.cands=()=>{
 const p=PRJ();
 if(!p)return '<div class="page"><p class="mut">先选一个课题。</p></div>';
 const K=(typeof candKind==='function')?candKind(p):{n:'候选',unit:'条',mk:'标识'};
 const MD=(typeof modeOf==='function')?modeOf(p):null;
 const fs=cdFields(p);
 const {L,pages,from,rows}=cdPage(p);
 const all=(typeof CANDS==='function')?CANDS(p.id):[];
 const sel=[...(S.sel||[])].filter(id=>all.some(c=>c.id===id));
 const th=(k,n,extra)=>'<th scope="col"'+(extra||'')+'><button class="cd-sort'
   +(CD.sort.k===k?' is-on':'')+'" type="button" data-cdsort="'+esc(k)+'"'
   +' aria-label="按'+esc(n)+'排序">'+esc(n)
   +(CD.sort.k===k?'<i aria-hidden="true">'+(CD.sort.dir==='asc'?'↑':'↓')+'</i>':'')+'</button></th>';
 const rounds=[...new Set(all.map(c=>c.firstRound).filter(x=>x!=null))].sort((a,b)=>a-b);
 const disps=[...new Set(all.map(c=>c.disposition).filter(Boolean))];
 const opt=(v,n,cur)=>'<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(n)+'</option>';
 return `<div class="page cd">
  <div class="pg-hd">
    <button class="lnk pg-back" type="button" data-go="project">← 返回${esc(p.name)}</button>
    <div class="row wrap cd-head" style="gap:var(--s4);align-items:flex-end">
      <div class="col grow" style="gap:4px;min-width:0">
        <h1>${esc(K.n)}</h1>
        <p class="cd-sum">共 <b class="num">${all.length}</b> ${esc(K.unit)}${
          L.length!==all.length?'，当前筛选出 <b class="num">'+L.length+'</b> '+esc(K.unit):''}</p>
      </div>
      ${MD&&MD.k==='protein'?'<button class="btn" type="button" data-nav="penew">开一轮改造</button>':''}
      <button class="btn" type="button" data-cdexport>导出当前筛选</button>
    </div>
  </div>

  <!-- 工具栏上这四项合起来，才说得出「从 R5 挑 24 条、按 KD 排、优先挑已达标的」。
       原先的入口只表达得了条数。 -->
  <div class="cd-bar">
    <span class="ctl ctl-sel fbar-sel"><label class="sr" for="cdr">按轮次筛选</label>
      <select id="cdr" data-cdf="round">${opt('all','全部轮次',CD.round)}${
        rounds.map(r=>opt(r,'R'+r+'（'+all.filter(c=>c.firstRound===r).length+'）',CD.round)).join('')}
      </select><span class="car" aria-hidden="true"></span></span>
    <span class="ctl ctl-sel fbar-sel"><label class="sr" for="cdd">按处置筛选</label>
      <select id="cdd" data-cdf="disp">${opt('all','全部处置',CD.disp)}${
        disps.map(d=>opt(d,((typeof DISPOSITION!=='undefined'&&DISPOSITION[d])||{}).n||d,CD.disp)).join('')}
      </select><span class="car" aria-hidden="true"></span></span>
    <span class="ctl ctl-sel fbar-sel"><label class="sr" for="cds">按规格书筛选</label>
      <select id="cds" data-cdf="spec">${opt('all','不限达标',CD.spec)}${opt('hit','已达标',CD.spec)}${
        opt('miss','测过但未达标',CD.spec)}${opt('untested','还没测',CD.spec)}
      </select><span class="car" aria-hidden="true"></span></span>
    <label class="fbar-q"><span class="sr">搜索编号或${esc(K.mk)}</span>
      <input id="cdq" value="${esc(CD.q)}" placeholder="搜编号或${esc(K.mk)}"></label>
    <span class="grow"></span>
    <!-- 挑 N 条：按当前这一组筛选和排序，从头取 N 条。
         四个条件在这一下合起来用，不用再往对话框里写一句话。 -->
    <label class="cd-pickn"><span>挑</span>
      <input id="cdn" class="input num" type="number" min="1" max="999" value="24">
      <span>${esc(K.unit)}</span></label>
    <button class="btn" type="button" data-cdpick>按当前排序挑</button>
  </div>

  ${sel.length?`<div class="cd-selbar">
    <span>已选 <b class="num">${sel.length}</b> ${esc(K.unit)}</span>
    <span class="grow"></span>
    ${MD&&MD.verify?`<button class="btn btn-pri" type="button" data-cdverify>${esc(MD.verify.act||'送验证')}</button>`:''}
    <button class="btn" type="button" data-cdclear>清空选择</button>
  </div>`:''}

  ${L.length?`<div class="tbl-wrap cd-tbl"><table>
    <caption class="vh">${esc(K.n)}列表</caption>
    <thead><tr>
      <th scope="col" class="cd-ck"><label><span class="sr">选中本页全部</span>
        <input type="checkbox" id="cdall" ${rows.every(c=>S.sel.has(c.id))?'checked':''}></label></th>
      ${th('id','编号')}
      ${th('mark',K.mk)}
      ${th('round','轮次')}
      ${fs.map(k=>th(k,(FIELD[k]||{}).n||k)).join('')}
      ${th('disp','处置')}
      ${th('hit','达标')}
    </tr></thead>
    <tbody>${rows.map(c=>`<tr${S.sel.has(c.id)?' class="is-sel"':''}>
      <td class="cd-ck"><label><span class="sr">选中 ${esc(c.id)}</span>
        <input type="checkbox" data-cdpickone="${esc(c.id)}" ${S.sel.has(c.id)?'checked':''}></label></td>
      <td class="num">${esc(c.id)}</td>
      <td class="num">${esc((typeof candMark==='function')?candMark(c,p):'—')}</td>
      <td class="num">${c.firstRound==null?'—':'R'+c.firstRound}</td>
      ${fs.map(k=>{const v=(typeof fmtv==='function')?fmtv(c,k):null;
        return '<td class="num">'+(v==null?'—':esc(v))+'</td>'}).join('')}
      <td>${esc(((typeof DISPOSITION!=='undefined'&&DISPOSITION[c.disposition])||{}).n||c.disposition||'—')}</td>
      <td>${c.disposition!=='measured'?'<span class="t-sm mut2">还没测</span>'
        :(typeof isHit==='function'&&isHit(c,p))?'<span class="chip c-ok">达标</span>'
        :'<span class="t-sm mut2">未达标</span>'}</td>
    </tr>`).join('')}</tbody></table></div>
  <div class="cd-pager">
    <span class="t-sm mut2">第 <b class="num">${from+1}</b>–<b class="num">${Math.min(from+CD_PAGE,L.length)}</b>
      条，共 <b class="num">${L.length}</b> ${esc(K.unit)}</span>
    <span class="grow"></span>
    <button class="btn btn-gh" type="button" data-cdpage="1" ${CD.page===1?'disabled title="已经是第一页"':''}>首页</button>
    <button class="btn btn-gh" type="button" data-cdpage="${CD.page-1}" ${CD.page===1?'disabled title="已经是第一页"':''}>上一页</button>
    <span class="t-sm num">${CD.page} / ${pages}</span>
    <button class="btn btn-gh" type="button" data-cdpage="${CD.page+1}" ${CD.page===pages?'disabled title="已经是最后一页"':''}>下一页</button>
    <button class="btn btn-gh" type="button" data-cdpage="${pages}" ${CD.page===pages?'disabled title="已经是最后一页"':''}>末页</button>
  </div>`
  :`<div class="empty cd-empty"><div class="col" style="gap:6px">
     <strong class="t-md" style="color:var(--ink)">${all.length?'这组条件下没有'+esc(K.n):'这个课题还没有'+esc(K.n)}</strong>
     <span class="t-sm">${all.length?'放宽一个条件再看：当前筛的是 '+esc(cdSaid(p)):'候选要先生成出来，才会出现在这儿。'}</span>
     ${all.length?'<button class="btn" type="button" data-cdreset style="align-self:flex-start">清空筛选</button>':''}
   </div></div>`}
 </div>`;
};
/* 把当前筛选用人话说一遍，空结果时要讲清楚是哪几个条件筛空的 */
function cdSaid(p){
 const out=[];
 if(CD.round!=='all')out.push('R'+CD.round);
 if(CD.disp!=='all')out.push(((typeof DISPOSITION!=='undefined'&&DISPOSITION[CD.disp])||{}).n||CD.disp);
 if(CD.spec==='hit')out.push('已达标');
 if(CD.spec==='miss')out.push('测过但未达标');
 if(CD.spec==='untested')out.push('还没测');
 if(CD.q)out.push('搜「'+CD.q+'」');
 return out.length?out.join(' + '):'没有筛选条件';
}

/* ── 交互 ──────────────────────────────────────────────────── */
function cdBind(root){
 if(S.route!=='cands')return;
 const q=(s,f)=>root.querySelectorAll(s).forEach(f);
 q('[data-cdsort]',b=>b.onclick=()=>{
  const k=b.dataset.cdsort;
  CD.sort=CD.sort.k===k?{k,dir:CD.sort.dir==='asc'?'desc':'asc'}:{k,dir:k==='id'?'asc':'desc'};
  CD.page=1;render();});
 q('[data-cdf]',s=>s.onchange=()=>{CD[s.dataset.cdf]=s.value;CD.page=1;render()});
 q('[data-cdpage]',b=>b.onclick=()=>{CD.page=+b.dataset.cdpage;render()});
 q('[data-cdpickone]',cb=>cb.onchange=()=>{
  cb.checked?S.sel.add(cb.dataset.cdpickone):S.sel.delete(cb.dataset.cdpickone);
  LS.set('sel',[...S.sel]);render()});
 const all=root.querySelector('#cdall');
 if(all)all.onchange=()=>{
  const p=PRJ();const {rows}=cdPage(p);
  rows.forEach(c=>all.checked?S.sel.add(c.id):S.sel.delete(c.id));
  LS.set('sel',[...S.sel]);render()};
 const qi=root.querySelector('#cdq');
 if(qi)qi.oninput=()=>{const pos=qi.selectionStart;CD.q=qi.value;CD.page=1;render();
  const n=document.getElementById('cdq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}};
 q('[data-cdreset]',b=>b.onclick=()=>{
  CD.round='all';CD.disp='all';CD.spec='all';CD.q='';CD.page=1;render();toast('已清空筛选')});
 q('[data-cdclear]',b=>b.onclick=()=>{S.sel.clear();LS.set('sel',[]);render();toast('已清空选择')});
 q('[data-cdpick]',b=>b.onclick=()=>{
  const p=PRJ();const n=Math.max(1,+(root.querySelector('#cdn')||{}).value||24);
  const {L}=cdPage(p);
  if(!L.length){toast('这组条件下一条都没有，挑不出来');return}
  const take=L.slice(0,n);
  take.forEach(c=>S.sel.add(c.id));LS.set('sel',[...S.sel]);
  const K=candKind(p);
  render();
  /* 说清楚挑的是哪一组：条件和排序都要讲，否则过两天没人记得这 24 条是怎么来的 */
  toast('按「'+cdSaid(p)+'」，'+cdSortSaid(p)+'，挑出 '+take.length+' '+K.unit
    +(take.length<n?'（只有这么多）':''));
 });
 q('[data-cdverify]',b=>b.onclick=()=>{
  const p=PRJ(),MD=modeOf(p),K=candKind(p);
  const n=[...S.sel].filter(id=>CANDS(p.id).some(c=>c.id===id)).length;
  if(!n){toast('还没有选中任何'+K.n);return}
  if(MD.verify&&MD.verify.to==='lab'){
   modal(MD.verify.n,'<p class="rs-help">把选中的 '+n+' '+K.unit+K.n+'送去'+esc(MD.verify.n)
     +'。<br>'+esc(MD.verify.how)+'</p>',
     '去发起实验',()=>{S.pid=p.id;go('labnew')});
  }else{
   modal(MD.verify?MD.verify.n:'送验证',
     '<p class="rs-help">选中了 '+n+' '+K.unit+K.n+'。<br>'+esc(MD.verify?MD.verify.how:'')
     +'</p><p class="rs-help" style="color:var(--ink-4)">这条通道还没接进产品：'
     +'现在的实验表单只认蛋白样品编号与表征环节。选中的这些先留着，接通之后可以直接送。</p>',
     '知道了',()=>true);
  }});
 q('[data-cdexport]',b=>b.onclick=()=>{
  const p=PRJ();const {L}=cdPage(p);
  if(!L.length){toast('这组条件下没有可导出的');return}
  const name=p.id+'_'+candKind(p).pre.toLowerCase()+'_'+L.length+'.csv';
  dl(name,artVariantsCsv(p.id,L),'text/csv').then(r=>toast(
    r==='saved'?name+' 已保存（'+cdSaid(p)+'）':r==='declined'?'已取消':'导出失败'));
 });
}
function cdSortSaid(p){
 const k=CD.sort.k;
 const n=k==='id'?'编号':k==='mark'?candKind(p).mk:k==='round'?'轮次'
   :k==='disp'?'处置':k==='hit'?'达标':((typeof FIELD!=='undefined'&&FIELD[k])||{}).n||k;
 return '按'+n+(CD.sort.dir==='asc'?'从小到大':'从大到小');
}

/* 挂到全局 bind 上。和别的模块一个写法：先让原来的跑完，再绑自己的。 */
const cdOriginalBind=wbBind;
wbBind=function(root){cdOriginalBind(root);try{cdBind(root)}catch(e){}};
/* 换一个课题时，筛选和翻页要回到起点。
   上一个课题筛到第 7 页，换过去还停在第 7 页，看到的是一片空白。 */
let cdLastPid=null;
const cdOriginalRender=render;
render=function(){
 if(S.route==='cands'&&S.pid!==cdLastPid){
  cdLastPid=S.pid;CD.round='all';CD.disp='all';CD.spec='all';CD.q='';CD.page=1;
  CD.sort={k:'id',dir:'asc'};
 }
 return cdOriginalRender.apply(this,arguments);
};
