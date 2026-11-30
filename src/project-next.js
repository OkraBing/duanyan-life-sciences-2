/* 课题详情「下一步」版 · 对比稿（2026-11-30）

   默认关着。?next=1 打开，或者控制台 LS.set('pjnext','1')。
   开着的时候只换课题详情这一页，别的页一个字不动。

   做法是渲染完之后改 DOM，不是另写一份 V.project：
   左边那半（知识库/工具/实验/定时）要和现状一模一样才比得出差别，
   复制一份模板出来迟早会飘。底下那块输入框是**搬过去**不是重做的，
   所以它原来绑的事件都还在。

   数字全部来自 pjFacts()——和开场白同一个出处，不另算一遍。 */
(function(){
 if(typeof render!=='function')return;

 function on(){
  try{ if(new URLSearchParams(location.search).get('next')==='1')return true }catch(e){}
  try{ return typeof LS!=='undefined' && LS.get('pjnext','')==='1' }catch(e){ return false }
 }

 const CHEV='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"'
  +' stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'
  +'><path d="M9 6l6 6-6 6"/></svg>';

 function n(v){ return '<span class="num">'+v+'</span>' }

 /* 状态那四行。有什么说什么，数不出来的那一行就不出现。 */
 function facts(f){
  const rows=[];
  rows.push(['轮次', n('R'+f.r)]);
  rows.push(['候选', n(f.cands)+' 条，'+n(f.meas)+' 条有实测值']);
  const b=[];
  if(f.running.length)b.push(n(f.running.length)+' 个在跑');
  if(f.waitMe.length)b.push(n(f.waitMe.length)+' 个等你处理');
  if(b.length)rows.push(['批次', b.join('，')]);
  if(f.best){
   /* ρ 和留出集条数必须一起说，单独一个 0.943 会被当成「很准」 */
   const sub='留出 ρ '+n(f.best.rho.toFixed(3))
    +(Number.isFinite(f.best.nTest)?'（'+n(f.best.nTest)+' 条'+(f.caveat?'，'+f.caveat:'')+'）'
      :(f.caveat?'（'+f.caveat+'）':''));
   rows.push(['打分器', esc(f.best.name||f.best.id)
    +'<span class="pjn-sub">'+sub+'</span>']);
  }
  return '<dl class="pjn-kv">'+rows.map(r=>'<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>').join('')+'</dl>';
 }

 /* 待你处理。第一条接的是真的批次抽屉；
    另外两条现在还没有对应的面板（挑选器、排序面板要新做），
    所以暂时仍旧送进对话——这一版里它们长一个样，但行为不一样，写在交付说明里。 */
 function actions(f){
  const rows=f.asks.filter(a=>a.k!=='ask').slice(0,3).map(a=>{
   const hook=(a.k==='import'&&f.waitMe.length)
    ? ' data-pjbatch="'+esc(f.waitMe[0].id)+'"'
    : ' data-askthis="'+esc(a.t)+'"';
   return '<button class="pjn-act" type="button"'+hook+'><span>'+esc(a.t)+'</span>'+CHEV+'</button>';
  });
  if(!rows.length)return '<p class="pjn-empty">没有等你处理的事。</p>';
  return rows.join('');
 }

 function panel(p,f,convN){
  const acts=f.asks.filter(a=>a.k!=='ask').slice(0,3).length;
  return '<div class="pjn">'
   +'<div class="pjn-h"><h2>下一步</h2></div>'
   +'<div class="pjn-b">'
    + facts(f)
    +'<div class="pjn-sec"><span class="pjn-lbl">待你处理'
      +(acts?' <span class="num">'+acts+'</span>':'')+'</span>'+actions(f)+'</div>'
    +'<div class="pjn-sec pjn-conv-sec"><span class="pjn-lbl">本课题的对话'
      +' <span class="num">'+convN+'</span></span>'
      +'<span><button class="pjn-link" type="button" data-pjn-conv>打开对话'+CHEV+'</button></span>'
      +'</div>'
   +'</div></div>';
 }

 function paint(){
  const p=(typeof PRJ==='function')?PRJ():null;
  if(!p||typeof pjFacts!=='function')return;
  const chat=document.querySelector('#view .pjx-chat');
  if(!chat||chat.querySelector('.pjn'))return;
  const f=pjFacts(p);
  const convN=(typeof SESSIONS!=='undefined'?SESSIONS.filter(x=>x.pid===p.id).length:0)+1;

  /* 输入框整个节点搬过去，不重做——重做就丢了它绑的那一堆事件 */
  const ask=chat.querySelector('.pjx-ask');
  chat.innerHTML=panel(p,f,convN);
  if(ask)chat.querySelector('.pjn').appendChild(ask);

  /* 新塞进来的按钮不在 render 的绑定范围里，自己接 */
  chat.querySelectorAll('[data-pjbatch]').forEach(b=>b.onclick=()=>{
   S.jobPick=null;S.pjBatch=b.dataset.pjbatch;render()});
  chat.querySelectorAll('[data-askthis]').forEach(b=>b.onclick=()=>{
   S.ask=b.dataset.askthis;
   const t=chat.querySelector('.pjx-ask textarea');if(t)t.value=S.ask;
   if(typeof agentSend==='function')agentSend()});
  const cv=chat.querySelector('[data-pjn-conv]');
  if(cv)cv.onclick=()=>{ if(typeof go==='function')go('chat') };

  /* 页头的主按钮：一屏不该有第三个入口指向同一个对话。
     让给这个课题此刻真正该做的那件事。 */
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
  const yes=on()&&(typeof ROUTE_HOME==='function'?ROUTE_HOME(S.route):S.route)==='project';
  document.body.classList.toggle('pj-next',!!yes);
  if(yes){try{paint()}catch(e){}}
  return r;
 };
})();
