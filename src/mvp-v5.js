/* ── v5 行为层 ─────────────────────────────────────────────
   2026-12-08。这一层解决一件事：v3.5（mvp-review.js）重写了整个
   对话页，顺手关掉了 MVP 这边三样已经做好的东西——

     mvExpertSel=scenePicker  → 专家选择器被换成了模型选择器
     V.chat 自己拼 rw-examples → 带照片的案例卡从来没机会渲染
     mvPaintCalls=()=>{}      → 调用卡被关掉

   用户确认的 v5 稿上，输入块底边有专家胶囊、下面是四张照片案例卡。
   所以这里把前两样装回去。第三样（调用卡）先不动：v3.5 的对话体
   自己有一套运行卡，两套叠在一起会重复说同一件事。

   不改 mvp-review.js 本体，只在它之后覆盖——那个文件是一整块，
   从中间替换容易误删（之前就误删过一次 MV_DIR 那一段）。 */

if(typeof MVP!=='undefined'&&MVP){

 /* 1 专家选择器装回输入框底边 */
 if(typeof mvExpertSelOrig==='function')mvExpertSel=mvExpertSelOrig;

 /* 2 案例卡换掉那三颗通用 chip
    V.chat 的返回串固定以 '<div class="rw-examples">…</div></div></div>' 收尾，
    所以从 rw-examples 处截断再自己接上，比正则匹配可靠。 */
 const v5PrevChat=V.chat;
 V.chat=function(){
  const h=v5PrevChat();
  if(typeof researchPromptButtons!=='function')return h;
  const i=h.indexOf('<div class="rw-examples">');
  if(i<0)return h;                      /* 有对话内容时走的是另一条分支 */
  return h.slice(0,i)
    +'<div class="rw-examples is-v5">'+researchPromptButtons()+'</div></div></div>';
 };


 /* 2b 没选方向时也要有案例卡
    researchPromptButtons 在 expertBy(MV_EXPERT) 为空时退回成一排纯文字 chip，
    而落地页默认就是没选方向的通用态——于是案例卡一次也没出现过。
    v5 稿上这一屏是四张卡，所以通用态自己凑一组：
    五个方向各取第一句，取前四张，点哪张就把方向切到哪个。 */
 const v5PrevPrompts=researchPromptButtons;
 researchPromptButtons=function(){
  const picked=typeof expertBy==='function'&&expertBy(MV_EXPERT);
  if(picked||typeof EXPERTS==='undefined')return v5PrevPrompts();
  const cards=EXPERTS.filter(e=>e.k&&e.asks&&e.asks.length).slice(0,4).map((e,i)=>{
   const a=e.asks[0], q=a.q||a, d=a.d||'';
   const ph=typeof mvPhoto==='function'?mvPhoto(e.k,0):'';
   return '<button class="mv-cc" type="button" data-v5dir="'+esc(e.k)+'"'
    +' data-research-prompt="'+esc(q)+'">'
    +'<span class="mv-cc-th">'
    +(ph?'<img class="mv-cc-img" src="'+esc(ph)+'" alt="" loading="lazy">':'')
    +'</span><span class="mv-cc-b"><span class="mv-cc-t">'+esc(q)+'</span>'
    +(d?'<span class="mv-cc-d">'+esc(d)+'</span>':'')+'</span></button>';
  }).join('');
  return cards?'<div class="mv-ccs is-v5">'+cards+'</div>':v5PrevPrompts();
 };

 /* 案例卡和动作行的点击：v3.5 的 bind 不认识这些 data 属性 */
 const v5PrevBind=typeof mvBind==='function'?mvBind:null;
 const v5Wire=root=>{
  if(!root||!root.querySelectorAll)return;
  root.querySelectorAll('[data-research-prompt]').forEach(b=>{
   if(b._v5)return;b._v5=1;
   b.onclick=()=>{
    const t=b.getAttribute('data-research-prompt')||'';
    const dir=b.getAttribute('data-v5dir');
    if(dir&&typeof MV_EXPERT!=='undefined')MV_EXPERT=dir;
    if(typeof setDraft==='function')setDraft(t);
    else{S.ask=t;save&&save();}
    render();
    setTimeout(()=>{const a=document.getElementById('ask');
      if(a){a.focus();a.setSelectionRange(a.value.length,a.value.length)}},60);
   };
  });
 };
 if(v5PrevBind)mvBind=function(root){v5PrevBind(root);v5Wire(root)};

 /* 渲染后再兜一次，覆盖那些不走 mvBind 的路径 */
 const v5PrevRender=render;
 render=function(){const r=v5PrevRender.apply(this,arguments);
  v5Wire(document.getElementById('view'));return r};
}

/* ── 工具页重做 ───────────────────────────────────────────
   旧版一张卡上压了三层分类：组名是学科（遗传与基因组学）、眉题
   又是学科（功能基因组学）、工具名的位置放的却是方向（抗病基因簇）。
   而且五个学科组每组只有一张卡——分组是为了把同类聚起来，
   一组一个等于没分组，只是把八个东西摊成了半屏空白。

   本来就只有两种工具：认研究对象的（五个方向各一个）和不认的
   （文献、证据链、数据库）。所以只分这两组，方向降成行内一个标签。
   工具名用 t.name（蛋白改造与设计、病毒挖掘、睡眠分期），方向用
   t.scene——上一轮我把 taxonomy 的 label 改成方向名，结果把工具名
   顶掉了，卡片标题才会和侧栏分组一模一样。

   卡片改成行：八条内容撑不起大卡，行列表更紧凑也更好扫。 */
if(typeof MVP!=='undefined'&&MVP&&typeof sceneTools!=='undefined'){
 const v5Row=t=>'<div class="v5-tool">'
   +'<span class="v5-tool-ic">'+toolIcon(t.key)+'</span>'
   +'<span class="v5-tool-b">'
     +'<span class="v5-tool-h"><strong>'+esc(t.name)+'</strong>'
     +(t.scene?'<span class="v5-tool-tag">'+esc(t.scene)+'</span>':'')+'</span>'
     +'<span class="v5-tool-d">'+esc(t.summary.replace(/。$/,''))+'</span></span>'
   +'<span class="v5-tool-a">'+btn('添加到对话','chooseTool',t.key,'link')+'</span>'
   +'</div>';

 const v5Group=(name,note,list)=>list.length
   ? '<section class="v5-tool-sec"><h2>'+esc(name)
     +'<span class="v5-tool-note">'+esc(note)+'</span></h2>'
     +'<div class="v5-tool-list">'+list.map(v5Row).join('')+'</div></section>'
   : '';

 V.shelf=()=>{
  const byScene=sceneTools.filter(t=>t.scene), any=sceneTools.filter(t=>!t.scene);
  return page(title('工具','对话里 @ 能挂的就是这些，共 '+sceneTools.length+' 个')
   +v5Group('按方向','选了方向就会自动叫起对应的那个',byScene)
   +v5Group('通用','哪个方向都能用',any));
 };
}
