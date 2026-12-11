/* Shared, non-modal output workspace for research conversations. */
const threadDock={
  session:null, figures:[], files:[], fileTabs:[], seen:new Set(), closedFigures:new Set(),
  active:'files', sourceViews:new Set(), open:false, width:Number(LS.get('thread_dock_width',0))||0
};
function dockBounds(){
  const side=document.getElementById('side').getBoundingClientRect();
  const available=innerWidth-(side.height>innerHeight*.7?side.width:0);
  const max=Math.max(240,available-310);
  return {min:Math.min(320,max),max,defaultWidth:Math.min(max,Math.max(440,available*.52))};
}
function sizeThreadDock(width){
  const {min,max,defaultWidth}=dockBounds(),w=Math.round(Math.max(min,Math.min(max,width||defaultWidth)));
  const dock=document.getElementById('threadDock');
  dock.style.setProperty('--dock-size',w+'px');
  const grip=dock.querySelector('[role=separator]');
  for(const [key,value] of Object.entries({min,max,now:w}))grip.setAttribute('aria-value'+key,Math.round(value));
  return w;
}
function createThreadDock(){
  const el=document.createElement('aside');
  el.id='threadDock';el.hidden=true;el.setAttribute('aria-label','对话产出');
  el.innerHTML='<div class="dock-grip" role="separator" aria-orientation="vertical" aria-label="调整产出面板宽度" tabindex="0"></div><header class="dock-bar"><div class="dock-tabs" role="tablist" aria-label="对话产出标签页"></div><button type="button" class="dock-close" aria-label="关闭产出面板" title="关闭产出面板">×</button></header><section class="dock-page" role="tabpanel" tabindex="0"></section>';
  document.getElementById('app').append(el);
  const grip=el.firstElementChild;
  const resize=w=>{threadDock.width=sizeThreadDock(w)};
  grip.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();grip.setPointerCapture(e.pointerId);el.classList.add('resizing');
    const start=e.clientX,w=el.getBoundingClientRect().width;
    grip.onpointermove=ev=>resize(w+start-ev.clientX);
    grip.onlostpointercapture=()=>{grip.onpointermove=null;el.classList.remove('resizing');LS.set('thread_dock_width',threadDock.width)};
  };
  grip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();const {min,max}=dockBounds();
    resize(e.key==='Home'?min:e.key==='End'?max:el.offsetWidth+(e.key==='ArrowLeft'?32:-32));
    LS.set('thread_dock_width',threadDock.width);
  };
  el.querySelector('.dock-close').onclick=()=>{
    threadDock.open=false;paintThreadDock();
    document.querySelector('[data-thread-ui="files"],.outbar-b')?.focus({preventScroll:true});
  };
  el.querySelector('.dock-tabs').onkeydown=e=>{
    const tabs=[...el.querySelectorAll('[role=tab]')],i=tabs.indexOf(e.target);
    if(i<0||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length;
    tabs[next].click();el.querySelector('[aria-selected=true]').focus();
  };
  window.addEventListener('resize',()=>{if(threadDock.open)sizeThreadDock(threadDock.width)});
  return el;
}
function openThreadWorkspace(fileId){
  const d=threadDock;
  const file=d.files.find(f=>f.id===fileId);
  if(file&&!d.fileTabs.includes(file.id))d.fileTabs.push(file.id);
  if(file)d.active='file:'+file.id;
  d.open=true;paintThreadDock();
}
function openDockFigure(key){
  threadDock.closedFigures.delete(key);threadDock.active=key;threadDock.open=true;paintThreadDock();
}
function dockInventory(d){
  const rows=[];
  const represented=new Set();
  for(const figure of d.figures){
    figure.items.forEach((item,index)=>{
      const file=d.files.find(f=>f.id===item.node.dataset.outputId);
      if(file)represented.add(file.id);
      rows.push({label:item.label,type:'可视化',file,open:()=>{
        openDockFigure(figure.key);
        if(index && !d.sourceViews.has(figure.key))item.node.scrollIntoView({block:'start'});
      }});
    });
  }
  for(const f of d.files)if(!represented.has(f.id))rows.push({file:f,standalone:true,label:f.name,type:(f.name.split('.').pop()||'文件').toUpperCase(),open:()=>openThreadWorkspace(f.id)});
  return rows;
}
function dockDownloadButton(file){
  const button=document.createElement('button');
  button.type='button';button.className='btn';button.textContent='下载';
  button.dataset.tooltip='下载 '+file.name;
  button.disabled=!file.r&&!file.d?.make;
  button.onclick=()=>window.threadWorkspaceDownload?window.threadWorkspaceDownload(file):docDl(file.d);
  return button;
}
const dockGlyphs={
  render:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m6 16 4-5 3 2 5-6"/>',
  source:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1"/>'
};
function dockIcon(action,label){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+dockGlyphs[action]+'</svg>';
  return b;
}
function conversationCodeBlock(label,source,copyLabel){
  const block=document.createElement('section');block.className='dock-code';
  const head=document.createElement('header'),title=document.createElement('strong'),pre=document.createElement('pre'),code=document.createElement('code');
  title.textContent=label;code.textContent=source;
  const copy=dockIcon('copy',copyLabel);
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(source);toast('已复制')}catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);toast('已选中，可按 Ctrl+C 或 ⌘C 复制')}};
  head.append(title,copy);pre.append(code);block.append(head,pre);return block;
}
function formatReplyCodeBlocks(root){
  for(const pre of root.querySelectorAll('.turn-p pre:not(.dock-code pre)')){
    const legacy=pre.closest('.mini-sequence-block');
    const label=pre.dataset.codeLabel||legacy?.querySelector('span')?.textContent||pre.querySelector('code')?.className.match(/(?:^|\s)language-([\w+-]+)/)?.[1]||'代码';
    (legacy||pre).replaceWith(conversationCodeBlock(label,pre.textContent,pre.dataset.copyLabel||'复制代码'));
  }
}
function dockView(page,key,preview,blocks){
  const tools=document.createElement('div'),body=document.createElement('div');
  tools.className='dock-mode';tools.setAttribute('role','group');tools.setAttribute('aria-label','预览视图');
  const render=dockIcon('render','渲染视图'),source=dockIcon('source','源码视图');
  tools.append(render,source);page.append(tools,body);
  function show(isSource){
    if(isSource)threadDock.sourceViews.add(key);else threadDock.sourceViews.delete(key);
    render.setAttribute('aria-pressed',String(!isSource));source.setAttribute('aria-pressed',String(isSource));
    body.replaceChildren(...(isSource?blocks().map(([label,language,source])=>conversationCodeBlock(label+' · '+language,source,'复制'+label+'源码')):[preview]));
  }
  render.onclick=()=>show(false);source.onclick=()=>show(true);show(threadDock.sourceViews.has(key));
}
function dockMarkup(node){
  return node.outerHTML.replace(/>(?=<(?:div|section|article|header|svg|path|rect|table|tr|th|td|\/table|\/tr|\/section|\/div)\b)/g,'>\n');
}
function dockFigureSources(items){
  const blocks=[],components=new Set();
  for(const item of items){
    blocks.push([item.label,item.node.matches('svg')?'SVG':'HTML',item.source]);
    for(const el of [item.node,...item.node.querySelectorAll('*')]){
      const name=el.localName;
      if(!name.includes('-')||components.has(name))continue;
      const renderer=customElements.get(name);
      if(renderer){
        components.add(name);
        blocks.push([name,'JavaScript','customElements.define('+JSON.stringify(name)+', '+renderer.toString()+');']);
      }
    }
  }
  return blocks;
}
function paintThreadDock(){
  const d=threadDock,el=document.getElementById('threadDock')||(d.open?createThreadDock():null);
  if(!el)return;
  const visible=d.open&&S.route==='chat';
  document.body.classList.toggle('thread-split',visible);
  el.hidden=!visible;
  const page=el.querySelector('.dock-page');
  if(!visible){page.replaceChildren();return;}
  sizeThreadDock(d.width);
  const tabs=[...d.figures.filter(f=>!d.closedFigures.has(f.key)),...d.fileTabs.map(id=>d.files.find(f=>f.id===id)).filter(Boolean).map(f=>({key:'file:'+f.id,label:f.name,file:true}))];
  if(!tabs.length)tabs.push({key:'files',label:'产出物',file:true});
  const active=tabs.find(t=>t.key===d.active)||tabs[0];
  d.active=active.key;
  const strip=el.querySelector('.dock-tabs');
  strip.replaceChildren(...tabs.map(t=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','tab');
    b.setAttribute('aria-selected',String(t===active));b.tabIndex=t===active?0:-1;
    b.innerHTML=(t.file?'<svg viewBox="0 0 20 20"><path d="M2.5 6V4h5l2 2h8v10h-15z"/></svg>':'<svg viewBox="0 0 20 20"><path d="M3 3v13h14M6 12l3-4 3 2 4-6"/></svg>')+'<span>'+esc(t.label)+'</span>';
    b.title=t.label;b.onclick=()=>{d.active=t.key;paintThreadDock()};
    if(t.key==='files')return b;
    const group=document.createElement('div');group.className='dock-tab-group';
    const close=document.createElement('button');close.type='button';close.className='dock-tab-close';
    close.textContent='×';close.title='关闭「'+t.label+'」';close.setAttribute('aria-label',close.title);
    const dismiss=()=>{
      if(t.file)d.fileTabs=d.fileTabs.filter(id=>'file:'+id!==t.key);
      else d.closedFigures.add(t.key);
      d.sourceViews.delete(t.key);
      if(d.active===t.key){const i=tabs.indexOf(t);d.active=(tabs[i+1]||tabs[i-1])?.key||'files';}
      paintThreadDock();strip.querySelector('[aria-selected=true]').focus({preventScroll:true});
    };
    close.onclick=dismiss;
    b.onkeydown=e=>{if(e.key==='Delete'){e.preventDefault();dismiss();}};
    group.append(b,close);return group;
  }));
  strip.querySelector('[aria-selected=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  page.setAttribute('aria-label',active.label);
  const previousKey=page.dataset.content,scroll=page.scrollTop;
  page.dataset.content=d.session+'/'+active.key;
  page.replaceChildren();
  if(active.node){
    dockView(page,active.key,active.node,()=>dockFigureSources(active.items));
  }else if(active.key==='files'){
    const rows=dockInventory(d);
    page.innerHTML='<h2>产出物 <small>'+rows.length+'</small></h2>';
    if(!rows.length)page.insertAdjacentHTML('beforeend','<p class="dock-empty">当前对话暂无产出物</p>');
    for(const row of rows){
      const b=document.createElement('button');b.type='button';b.className='dock-file-row';b.innerHTML='<small>'+esc(row.type)+'</small><span>'+esc(row.label)+'</span><span aria-hidden="true">›</span>';
      b.onclick=row.open;
      const line=document.createElement('div');line.className='dock-inventory-row';line.append(b);
      if(row.file){
        if(!row.standalone){
          const fileButton=document.createElement('button');fileButton.type='button';fileButton.className='btn';
          fileButton.textContent='查看文件';fileButton.dataset.tooltip=row.file.name;
          fileButton.onclick=()=>openThreadWorkspace(row.file.id);line.append(fileButton);
        }
        line.append(dockDownloadButton(row.file));
      }
      page.append(line);
    }
  }else{
    const f=d.files.find(f=>'file:'+f.id===active.key);
    const header=document.createElement('header');header.className='dock-file-head';header.innerHTML='<h2>'+esc(f.name)+'</h2>';header.append(dockDownloadButton(f));
    const box=document.createElement('article');page.append(header,box);
    (async()=>{if(window.threadWorkspaceFileBody)await window.threadWorkspaceFileBody(f,box);
      else {const pre=document.createElement('pre');pre.textContent=await f.d.make?.()||f.d.note||'暂无内容预览';box.append(pre);}
      if(box.isConnected&&box.querySelector('figure,svg,canvas,table,.cell-result,.cell-scatter')){
        box.remove();
        dockView(page,active.key,box,()=>[[f.name,'HTML',dockMarkup(box)]]);
      }})().catch(()=>{box.textContent='文件预览暂不可用。'});
  }
  page.scrollTop=previousKey===page.dataset.content?scroll:0;
}
const dockKindLabels={miniDesign:'微蛋白序列与结构',proteinReply:'蛋白质特征',virtualCell:'细胞扰动分析',externalResults:'数据库检索结果',dnaContinuation:'序列续写',track:'序列特征',struct3:'三维结构',scat:'散点图',vol:'火山图',metric:'指标对比',vtab:'变异明细'};
function syncThreadDock(){
  const d=threadDock;
  if(S.route!=='chat'){d.session=null;d.open=false;paintThreadDock();return;}
  formatReplyCodeBlocks(view);
  const session=S.sid||'new';
  if(d.session!==session){d.session=session;d.open=false;d.active='files';d.fileTabs=[];d.seen.clear();d.closedFigures.clear();d.sourceViews.clear();}
  d.files=window.threadWorkspaceFiles?window.threadWorkspaceFiles():convDocs().map(doc=>({id:doc.key,name:doc.name,d:doc}));
  const trigger=view.querySelector('.outbar-b');
  if(trigger){trigger.disabled=false;trigger.onclick=()=>openThreadWorkspace();trigger.title='打开产出物面板';}
  const figures=[];
  let latest;
  view.querySelectorAll('.turn-ai').forEach((turn,ti)=>{
    const items=[];
    const candidates=turn.querySelectorAll('.turn-b > [data-kind], .turn-p :is(figure,canvas,svg[role=img],svg[role=group],table,img)');
    for(const card of candidates){
      if(!card.dataset.kind && card.parentElement.closest('figure,table,svg,[data-kind]'))continue;
      const kind=card.dataset.kind||'inlineFigure';
      const matched=kind==='inlineFigure'||card.matches('[data-kind^=dv],[data-kind=sbTrack],[data-kind=sbStats],[data-kind=sbStage],[data-kind=sbConfusion]')||!!dockKindLabels[kind]||card.querySelector('figure,svg[role=img],svg[role=group],canvas,table,hemoglobin-views,.bv-bars,.cell-scatter');
      if(!matched||kind==='cot'||(kind==='virtualCell'&&!card.querySelector('.cell-result')))continue;
      let node=card;
      if(kind==='virtualCell')node=card.querySelector('.cell-result');
      if(kind==='reviewRun')node=card.querySelector('hemoglobin-views,.rw-output')||card;
      const label=dockKindLabels[kind]||node.querySelector('.kard-h strong,h2,h3,caption,figcaption')?.textContent.trim()||node.getAttribute('aria-label')||node.getAttribute('alt')||node.querySelector('svg[aria-label]')?.getAttribute('aria-label')||(kind==='reviewRun'?'任务结果':'结果图表');
      items.push({kind,node,label,source:dockMarkup(node)});
    }
    if(!items.length)return;
    const key='fig:'+ti;
    const first=items[0];
    const kind=first.kind;
    const grouped=items.length>1;
    const label=grouped?'图表预览（'+items.length+'）':first.label;
    const linkLabel=grouped?items.map(item=>item.label).join('、'):label;
    const button=document.createElement('button');button.type='button';button.className='dock-chart-link';
    button.innerHTML='<span class="dock-link-icon" aria-hidden="true">▥</span><span><b>'+esc(linkLabel)+'</b>'+(!grouped&&kind==='miniDesign'?'<small>72 aa · 2 个示意标注区段 · 三维结构</small>':'')+'</span><i aria-hidden="true">↗</i>';
    if(!grouped&&kind==='virtualCell'){
      const file=d.files.find(f=>f.id===first.node.dataset.outputId);
      if(file){
        button.dataset.tooltip=file.name;
        button.setAttribute('aria-label',label);
        turn.querySelectorAll('.thread-file-link').forEach(link=>{
          if(link.dataset.previewFile===file.id){
            const row=link.closest('.thread-file-row');
            if(row){
              const download=row.querySelector('[data-download-file]');

              if(download)items[0].download=download;
              row.remove();
            }else link.remove();
          }
        });
      }
    }
    if(!grouped&&kind==='miniDesign'){
      button.classList.add('dock-feature-link');
      button.innerHTML='<span><b>微蛋白序列特征</b><small>72 个氨基酸 · 模拟序列</small><span class="dock-sites">示意标注区段 <code>19–24 aa</code><code>49–54 aa</code></span></span><i aria-hidden="true">↗</i>';
      button.title='查看序列特征与三维结构';
    }
    button.onclick=()=>openDockFigure(key);
    first.node.replaceWith(button);
    if(first.download)button.after(first.download);
    let preview=first.node;
    if(grouped){
      button.title=label;
      button.classList.add('dock-group-link');
      preview=document.createElement('div');
      preview.className='dock-figure-stack';
      for(const item of items)preview.append(item.node);
    }
    figures.push({key,label,node:preview,items});
    if(!d.seen.has(key))latest=key;
  });
  d.figures=figures;
  if(trigger){const count=trigger.querySelector('.num'),name=trigger.querySelector('.outbar-t');if(count)count.textContent=dockInventory(d).length;if(name)name.textContent='产出物';}
  d.seen=new Set(figures.map(f=>f.key));
  if(latest){d.open=true;d.active=latest;}
  paintThreadDock();
}
const renderBeforeThreadDock=render;
render=function(){const sideOnly=S._sideOnly;const result=renderBeforeThreadDock.apply(this,arguments);if(!sideOnly)syncThreadDock();return result;};
