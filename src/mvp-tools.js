/* 工具页（MVP）

   之前这一页是完整版的模型市场（Skills / SCP / 模型），而对话里 @ 得到的
   是另一套东西——蛋白改造、ΔΔG 预测这些。同一个词指两样东西，
   用户在对话里挂了一个工具，到这一页找不到它。

   现在这一页就是对话里那一套：@ 能挂的、会被自动叫起的，都在这儿，
   一个不多一个不少。模型市场降成这一页上的一个入口，它是另一件事——
   那是「平台接了哪些模型」，不是「这个 agent 手上有什么」。

   方向在这一页只是分组，不是筛选器：方向是对话的设定，
   不是全站的开关，所以这里不放那条 pill。 */

const MVT={open:''};

function mvtKindSay(a){
 return a.kind==='agent'?'agent · 多步':'单步工具';
}
/* 每个工具归到哪个方向下。两个不认研究对象的单列一组。 */
function mvtGroups(){
 const g=EXPERTS.map(e=>({k:e.k,n:e.n,items:AGENTS.filter(a=>a.expert===e.k)}))
   .filter(x=>x.items.length);
 const any=AGENTS.filter(a=>a.expert==='*');
 if(any.length)g.push({k:'*',n:'通用工具',items:any});
 return g;
}
/* 这个工具能做的事。改造要填表，所以它有自己的入口；
   别的工具都是在对话里说一句话就用，所以动作是「在对话里用」。 */
function mvtActions(a){
 const out=[];
 if(a.k==='engineer')out.push('<button class="btn" type="button" data-mvtgo="penew">开一轮改造</button>');
 out.push('<button class="btn" type="button" data-mvtuse="'+esc(a.k)+'">在对话里用</button>');
 return out.join('');
}
function mvtCard(a){
 return '<article class="mv-bt mvt-card">'
  +'<div class="row" style="gap:var(--s2);align-items:center">'
   +'<strong class="grow">'+esc(a.n)+'</strong>'
   +'<span class="chip '+(a.wired?'c-ok':'c-mut')+'">'+(a.wired?'已接入':'未接入')+'</span></div>'
  +'<p class="mv-bt-n">'+esc(mvtKindSay(a))+(a.slow?' · 慢':'')
   +(a.note?'<br>'+esc(a.note):'')+'</p>'
  +'<dl class="mv-io"><dt>输入</dt><dd>'+esc(a.eats)+'</dd>'
   +'<dt>输出</dt><dd>'+esc(a.outs)+'</dd></dl>'
  +'<p class="mv-bt-n">出现这些词时自动调用：'
   +(a.auto||[]).map(w=>'<span class="rs-tag">'+esc(w)+'</span>').join('')+'</p>'
  +'<div class="row" style="gap:var(--s2);margin-top:auto">'
   +'<span class="grow"></span>'+mvtActions(a)+'</div>'
  +'</article>';
}

const mvtOriginalShelf=V.shelf;
V.shelf=()=>{
 if(!MVP)return mvtOriginalShelf();
 const gs=mvtGroups();
 const n=AGENTS.length, on=AGENTS.filter(a=>a.wired).length;
 return `<div class="page">
  <div class="pg-hd"><h1>工具</h1>
    <p class="t-sm">对话里 @ 得到的就是这些，一个不多一个不少。
      共 ${n} 个，已接入 ${on} 个。</p></div>
  ${gs.map(g=>`<section class="mv-sec">
    <h2 class="mv-wb-h">${esc(g.n)}<small class="t-sm"> · ${g.items.length} 个</small></h2>
    <div class="mv-bt-grid">${g.items.map(mvtCard).join('')}</div>
  </section>`).join('')}
  <section class="mv-sec">
    <h2 class="mv-wb-h">平台接了哪些模型</h2>
    <article class="mv-bt" style="max-width:34rem">
      <div class="row" style="gap:var(--s2);align-items:center">
        <strong class="grow">模型与 Skills 市场</strong></div>
      <p class="mv-bt-n">AlphaFold2、ESMFold、Protenix 这些，是平台这一层接了什么。
        上面那些工具用到它们的时候会自己去调，不用你先选。</p>
      <div class="row" style="gap:var(--s2);margin-top:auto">
        <span class="grow"></span>
        <button class="btn" type="button" data-mvtmarket>打开市场</button></div>
    </article>
  </section>
 </div>`;
};

/* 「在对话里用」：挂成 chip，并切到它所属的方向，然后回到对话。
   不替用户把话写好——要做什么只有他自己知道。 */
function mvtUse(k){
 const a=agentBy(k);if(!a)return;
 if(a.expert!=='*')MV_EXPERT=a.expert;
 S.useTools=(S.useTools||[]).concat((S.useTools||[]).indexOf(a.n)>=0?[]:[a.n]);
 go('chat');
 setTimeout(()=>{const t=document.getElementById('ask');if(t)t.focus()},60);
}

function mvtBind(root){
 if(!MVP)return;
 const q=(s,f)=>root.querySelectorAll(s).forEach(f);
 q('[data-mvtuse]',b=>b.onclick=()=>mvtUse(b.dataset.mvtuse));
 q('[data-mvtgo]',b=>b.onclick=()=>go(b.dataset.mvtgo));
 /* 市场还是完整版那一页，只是不再占着「工具」这个名字 */
 q('[data-mvtmarket]',b=>b.onclick=()=>{MVT.open='market';render()});
}
