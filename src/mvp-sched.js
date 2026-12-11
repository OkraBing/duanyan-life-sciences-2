/* 定时任务（MVP）

   原先这一页是完整版那张：左边一条窄列表，右边整片是「新建」用的模板网格——
   主区被创建入口占满了，一个已有任务的结果都看不见。

   定时任务的本质是「到点发一句话」：任务 Query ＋ @工具 ＋ 专家 ＋ 时间。
   它和对话的输入是同一套，所以新建表单就是一个输入框加时间，不另发明一套。
   主区留给已有任务：这一条做什么、什么时候跑、上几次跑出了什么。

   这一版没有接通执行，所以「最近几次」是示例，界面上标着。 */

const SC={pick:'', open:false, form:null};

function scItems(){
 if(typeof stLoad==='function')stLoad();
 return (typeof ST!=='undefined'&&ST.items)||[];
}
function scCur(){
 const L=scItems();
 return L.find(x=>x.id===SC.pick)||L[0]||null;
}
function scWhen(t){
 try{
  if(typeof stNext==='function'&&typeof stWhen==='function')return stWhen(stNext(t),t.zone);
 }catch(e){}
 return '';
}
function scCadence(t){
 return ((typeof ST_PERIODS!=='undefined'&&ST_PERIODS[t.period])||t.period)+' '+t.time;
}
/* 最近几次。示例数据，按任务 id 稳定地取，刷新不会变。 */
const SC_RUNS=[
 ['没有新增数据','is-mut'],['汇总了 12 条','is-ok'],['汇总了 3 条','is-ok'],
 ['数据源没响应','is-err'],['没有新论文','is-mut']
];
function scRuns(t){
 const seed=String(t.id).split('').reduce((a,c)=>a+c.charCodeAt(0),0);
 const out=[];
 for(let i=0;i<3;i++){
  const r=SC_RUNS[(seed+i)%SC_RUNS.length];
  const d=new Date();d.setDate(d.getDate()-(i+1)*(t.period==='weekly'?7:1));
  out.push({at:(d.getMonth()+1)+'/'+d.getDate()+' '+t.time, say:r[0], k:r[1]});
 }
 return out;
}

function scRow(t){
 const on=t.enabled, nx=scWhen(t);
 return '<button type="button" class="sc-row'+(SC.pick===t.id?' on':'')+(on?'':' off')+'"'
  +' data-scpick="'+esc(t.id)+'" aria-current="'+(SC.pick===t.id)+'">'
  +'<span class="sc-row-t">'+esc(t.name)+'</span>'
  +'<span class="sc-row-m">'+esc(scCadence(t))+(on&&nx?' · 下次 '+esc(nx):'')+'</span>'
  +'</button>';
}

function scDetail(t){
 if(!t)return '<div class="mv-empty"><h2>还没有定时任务</h2>'
  +'<p>到点自动问一句话，结果存成一条对话。</p>'
  +'<button class="btn btn-pri" type="button" data-scnew>＋ 新建</button></div>';
 const nx=scWhen(t), runs=scRuns(t);
 const dir=mvModeName(MV_DIR[t.id]);
 return '<div class="sc-d">'
  +'<div class="row wrap" style="gap:var(--s3);align-items:center">'
   +'<h2 class="grow sc-d-t">'+esc(t.name)+'</h2>'
   +'<span class="mv-st2 '+(t.enabled?'is-run':'is-mut')+'">'+(t.enabled?'已启用':'已暂停')+'</span>'
   +'<button class="lnk" type="button" data-sctoggle="'+esc(t.id)+'">'
     +(t.enabled?'暂停':'启用')+'</button>'
   +'<button class="lnk" type="button" data-scedit="'+esc(t.id)+'">编辑</button>'
   +'<button class="lnk" type="button" data-scdel="'+esc(t.id)+'">删除</button></div>'
  +'<dl class="mv-meta sc-dl">'
   +'<dt>要做什么</dt><dd>'+esc(t.content||'')
     +'<div class="sc-chips"><span class="rs-tag">'+esc(dir)+'</span>'
     +(t.sources?'<span class="rs-tag">'+esc(String(t.sources).split(' · ')[0])+'</span>':'')
     +'</div></dd>'
   +'<dt>周期</dt><dd>'+esc(scCadence(t))+'</dd>'
   +'<dt>时区</dt><dd>'+esc(t.zone||'')+'</dd>'
   +'<dt>下次触发</dt><dd>'+(t.enabled?esc(nx||'—'):'已暂停')+'</dd>'
   +'<dt>结果去向</dt><dd>存成一条对话'+(t.notify?'，有结论时通知我':'')+'</dd>'
  +'</dl>'
  +'<div class="sc-runs"><div class="row" style="align-items:baseline;gap:var(--s2)">'
   +'<h3 class="mv-wb-h grow">最近几次</h3><span class="rs-tag">示例</span></div>'
   +runs.map(r=>'<div class="sc-run">'
     +'<span class="num sc-run-at">'+esc(r.at)+'</span>'
     +'<span class="mv-st2 '+r.k+'">'+esc(r.say)+'</span>'
     +'<span class="grow"></span>'
     +'<button class="lnk" type="button" data-scview>查看</button></div>').join('')
  +'</div></div>';
}

const scOriginalSchedules=V.schedules;
V.schedules=()=>{
 if(!MVP)return scOriginalSchedules();
 const L=scItems();
 if(L.length&&!L.some(x=>x.id===SC.pick))SC.pick=L[0].id;
 const on=L.filter(x=>x.enabled), off=L.filter(x=>!x.enabled);
 return `<div class="page sc-page">
  <aside class="sc-list">
    <div class="sc-list-h"><strong>定时任务</strong>
      <button class="btn btn-pri sc-new" type="button" data-scnew>＋ 新建</button></div>
    ${on.length?'<p class="sc-cap">已启用 <span class="num">'+on.length+'</span></p>'
      +on.map(scRow).join(''):''}
    ${off.length?'<p class="sc-cap">已暂停 <span class="num">'+off.length+'</span></p>'
      +off.map(scRow).join(''):''}
    ${L.length?'':'<p class="sc-cap">一个都还没有</p>'}
  </aside>
  <main class="sc-main">${scDetail(scCur())}</main>
 </div>`;
};
V.scheduledetail=()=>MVP
 ? '<div class="page"><button type="button" class="lnk pg-back" data-mvgo="tasklist">← 返回批量任务</button>'+scDetail(scCur())+'</div>'
 : V.schedules();

/* ── 新建 / 编辑：一个输入框加时间 ──────────────────────────
   刻意和对话的输入长得一样——定时任务就是到点发这一句话。 */
function scBlank(){
 return {id:'',name:'',content:'',expert:MV_EXPERT||'protein',tool:'',
   period:'daily',time:'08:30',zone:'Asia/Shanghai',notify:true};
}
function scFormBody(){
 const f=SC.form;
 const periods=(typeof ST_PERIODS!=='undefined')?ST_PERIODS
   :{daily:'每天',weekdays:'工作日',weekly:'每周',monthly:'每月',once:'仅一次'};
 const tools=mvAgentsFor(f.expert);
 return '<label class="nb-f"><span>任务名称</span>'
   +'<input class="input" id="sc-name" value="'+esc(f.name)+'" placeholder="从下面这句话自动取"></label>'
  +'<p class="nb-lab" style="margin-top:var(--s4)">要做什么</p>'
  +'<div class="sc-ask">'
   +'<textarea class="input sc-ta" id="sc-content" rows="3"'
   +' placeholder="例如：每天把 PubMed 上 RdRp 的新论文汇总给我">'+esc(f.content)+'</textarea>'
   +'<div class="sc-ask-bar">'
    +'<span class="ctl ctl-sel"><select id="sc-expert" aria-label="哪个专家">'
     +EXPERTS.map(e=>'<option value="'+esc(e.k)+'"'+(f.expert===e.k?' selected':'')+'>'
       +esc(e.n)+'</option>').join('')+'</select><span class="car"></span></span>'
    +'<span class="ctl ctl-sel"><select id="sc-tool" aria-label="指定工具">'
     +'<option value="">不指定工具</option>'
     +tools.map(a=>'<option value="'+esc(a.k)+'"'+(f.tool===a.k?' selected':'')+'>@'
       +esc(a.n)+'</option>').join('')+'</select><span class="car"></span></span>'
   +'</div></div>'
  +'<p class="nb-lab" style="margin-top:var(--s4)">什么时候</p>'
  +'<div class="sc-when">'
   +'<span class="ctl ctl-sel"><select id="sc-period" aria-label="周期">'
    +Object.keys(periods).map(k=>'<option value="'+k+'"'+(f.period===k?' selected':'')+'>'
      +esc(periods[k])+'</option>').join('')+'</select><span class="car"></span></span>'
   +'<input class="input num sc-time" id="sc-time" type="time" value="'+esc(f.time)+'" aria-label="时间">'
   +'<span class="ctl ctl-sel"><select id="sc-zone" aria-label="时区">'
    +['Asia/Shanghai','UTC','America/New_York'].map(z=>'<option value="'+z+'"'
      +(f.zone===z?' selected':'')+'>'+z+'</option>').join('')+'</select><span class="car"></span></span>'
  +'</div>'
  +'<p class="nb-hint">'+esc(scPreview(f))+'</p>'
  +'<label class="sc-chk"><input type="checkbox" id="sc-notify"'+(f.notify?' checked':'')+'>'
   +'<span>有结论时通知我</span></label>';
}
function scPreview(f){
 const p={daily:'每天',weekdays:'工作日',weekly:'每周',monthly:'每月',once:'仅一次'}[f.period]||f.period;
 return '会在 '+p+' '+f.time+'（'+f.zone+'）问这一句，结果存成一条对话。';
}
function scFormRender(){
 const d=document.getElementById('scdlg');if(!d)return;
 d.querySelector('.nb-body').innerHTML=scFormBody();
 d.querySelector('[data-scsave]').disabled=!(SC.form.content||'').trim();
 scFormBind(d);
}
function scFormBind(d){
 const g=id=>d.querySelector(id);
 const set=(id,k,fn)=>{const el=g(id);if(!el)return;
   el.oninput=el.onchange=()=>{SC.form[k]=fn?fn(el):el.value;
     const b=d.querySelector('[data-scsave]');if(b)b.disabled=!(SC.form.content||'').trim();
     if(k==='expert'||k==='period'||k==='time'||k==='zone')scFormRender();}};
 set('#sc-name','name');
 set('#sc-content','content');
 set('#sc-expert','expert');
 set('#sc-tool','tool');
 set('#sc-period','period');
 set('#sc-time','time');
 set('#sc-zone','zone');
 const nt=g('#sc-notify');if(nt)nt.onchange=()=>{SC.form.notify=nt.checked};
}
/* pre: 从对话里带过来的——这句话、哪个专家、挂了哪个工具。
   会想让一句话定期跑，往往是因为它已经问过一次、知道有用，
   所以带着内容过去，只剩时间要填。 */
function scOpen(id,pre){
 const L=scItems();
 const cur=id&&L.find(x=>x.id===id);
 SC.form=cur?{id:cur.id,name:cur.name,content:cur.content,expert:MV_DIR[cur.id]||'protein',
   tool:'',period:cur.period,time:cur.time,zone:cur.zone,notify:cur.notify!==false}:scBlank();
 if(!cur&&pre){
  if(pre.content)SC.form.content=pre.content;
  if(pre.expert)SC.form.expert=pre.expert;
  if(pre.tool)SC.form.tool=pre.tool;
  if(pre.content)SC.form.name=pre.content.slice(0,14);
 }
 const d=document.createElement('dialog');
 d.id='scdlg';d.className='dlg nb';
 d.innerHTML='<div class="nb-w"><div class="nb-hd"><strong>'
  +(cur?'编辑定时任务':'新建定时任务')+'</strong>'
  +'<button class="nb-x" type="button" data-scclose aria-label="关闭">✕</button></div>'
  +'<div class="nb-body"></div>'
  +'<div class="nb-ft"><span class="grow"></span>'
  +'<button class="lnk" type="button" data-scclose>取消</button>'
  +'<button class="btn btn-pri" type="button" data-scsave>'+(cur?'保存':'创建')+'</button></div></div>';
 document.body.appendChild(d);
 d.querySelectorAll('[data-scclose]').forEach(b=>b.onclick=()=>{d.close();d.remove()});
 d.querySelector('[data-scsave]').onclick=scSave;
 d.addEventListener('close',()=>d.remove());
 d.showModal();scFormRender();
}
function scSave(){
 const f=SC.form, L=scItems();
 const name=(f.name||'').trim()||(f.content||'').trim().slice(0,14);
 const tool=f.tool?agentBy(f.tool):null;
 const rec={
  id:f.id||('sc'+Date.now()), name,
  content:(f.content||'').trim()+(tool?'（@'+tool.n+'）':''),
  pid:'', sources:'', period:f.period, time:f.time, zone:f.zone,
  weekday:5, monthday:1, date:'', destination:'chat',
  notify:!!f.notify, enabled:true
 };
 const i=L.findIndex(x=>x.id===rec.id);
 if(i>=0)L[i]=Object.assign({},L[i],rec); else L.unshift(rec);
 MV_DIR[rec.id]=f.expert;
 if(typeof stPersist==='function')stPersist(L); else ST.items=L;
 SC.pick=rec.id;
 if(i<0)selectTaskTab('定时任务');
 const d=document.getElementById('scdlg');if(d){d.close();d.remove()}
 render();toast(i>=0?'已保存':'已创建，到点会自己跑');
}
function scBind(root){
 if(!MVP)return;
 const q=(s,f)=>root.querySelectorAll(s).forEach(f);
 q('[data-scpick]',b=>b.onclick=()=>{SC.pick=b.dataset.scpick;render()});
 q('[data-scnew]',b=>b.onclick=()=>scOpen(''));
 q('[data-scedit]',b=>b.onclick=()=>scOpen(b.dataset.scedit));
 q('[data-sctoggle]',b=>b.onclick=()=>{
   const L=scItems(),t=L.find(x=>x.id===b.dataset.sctoggle);if(!t)return;
   t.enabled=!t.enabled;
   if(typeof stPersist==='function')stPersist(L);
   render();toast(t.enabled?'已启用':'已暂停')});
 q('[data-scdel]',b=>b.onclick=()=>{
   const L=scItems(),t=L.find(x=>x.id===b.dataset.scdel);if(!t)return;
   confirmRemoval('删除「'+t.name+'」？它不会再自动跑了。',()=>{
     const left=scItems().filter(x=>x.id!==t.id);
     if(typeof stPersist==='function')stPersist(left); else ST.items=left;
     SC.pick='';render();toast('已删除');
   });
 });
 q('[data-scview]',b=>b.onclick=()=>toast('执行还没接进来，没有可看的记录。'));
}
