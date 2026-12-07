function setPlanState(ids,enable){
  const apply=()=>{for(const id of ids){const p=getPlan(id);if(p)persistPlan({...p,enabled:enable});}selected.clear();render();};
  if(enable)apply();
  else formDialog('暂停后续触发',hint('已开始的运行会继续。历史运行及已有产物仍可查看。'),'确认暂停',apply);
}
function exportOutput(r){
  const csv=s=>{let v=String(s??'');if(/^[=+@\-\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  const data=[['文件 / 条目','输入版本','记录数（条）','检查结果'],...r.entries.filter(e=>e.status==='完成').map(e=>[e.name,e.version,e.records,'通过'])];
  let body='\uFEFF'+data.map(row=>row.map(csv).join(',')).join('\r\n'),type='text/csv;charset=utf-8';
  if(r.format==='report'){body='# '+r.name+'\n\n'+reportBody(r)+'\n\n来源运行 '+r.id+'\n'+r.entries.map(e=>e.name+' · '+e.version).join('\n');type='text/markdown;charset=utf-8';}
  if(r.format==='chart'){body=chartBody(r);type='image/svg+xml;charset=utf-8';}
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}));a.href=url;a.download=outputName(r);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function changeTab(t){Object.assign(ui,{tab:t,status:'全部',query:'',source:'全部',scroll:0});managing=false;selected.clear();showList();}
const actions={
  tab:changeTab,list:showList,run:id=>{if(!runState.read.includes(id)){runState.read.push(id);save();}showRun(id);},plan:showPlan,batch:id=>{ui.batch=id;remember();go('batchdetail');},
  back:()=>{const route=ui.origin;if(route==='data')DBT.tab='mine';if(route&&route!=='tasklist'&&V[route])go(route);else showList();},
  createPlan:()=>planForm(),editPlan:planForm,createBatch:()=>batchWizard(),toggle:id=>setPlanState([id],!getPlan(id).enabled),
  manage:()=>{managing=!managing;selected.clear();render();},bulk:v=>setPlanState([...selected],v==='启用'),confirmPlan,
  retry:id=>{const child=retryRun(getRun(id));if(child)showRun(child.id);},
  stop:id=>formDialog('停止剩余工作',hint('仅停止尚未完成的条目。已经完成的结果与失败记录会保留。'),'确认停止',()=>{const r=getRun(id);r.entries.filter(e=>e.status==='等待').forEach(e=>e.status='已停止');r.state='已停止';save();render();}),
  supply:id=>{const r=getRun(id);if(r.need){while(r.entries.length<2)r.entries.push({name:'matrix_'+(r.entries.length+1)+'.csv',version:'演示 v1',status:'等待',records:null});delete r.need;}else if(!r.entries.length)r.entries=weekInputs().slice(0,3);r.entries.forEach(e=>{if(e.status!=='完成')e.status='等待';});r.scope='本地演示文件清单 v1';r.state='排队中';save();render();},
  start:id=>{getRun(id).state='运行中';save();render();},finish:id=>{const r=getRun(id);r.entries.filter(e=>e.status==='等待').forEach(e=>e.status='完成');r.state=count(r,'失败')?'部分成功':'已完成';save();render();},
  moreItems:()=>{ui.limit=(ui.limit||30)+50;render();},ref:id=>referenceOutput(getRun(id)),download:id=>exportOutput(getRun(id)),output:id=>openOutput(getRun(id)),thread:selectThread,
  refDataset:id=>{const d=dsFind(id)?.d;if(d)addRef({id,name:d.name||d.n||id,version:d.fp||d.at||'v1',catalog:d.st!=='pub'});},
  removeRef:id=>{runState.refs[sid()]=(runState.refs[sid()]||[]).filter(x=>x.id!==id);save();render();},
  example:text=>{setDraft(text);const a=document.getElementById('ask');a.value=text;a.focus();},
  chooseTool:chooseSceneTool,
  drawer:()=>toggleDrawer(!document.body.classList.contains('rw-drawer-open'))
};
function toggleDrawer(open){
  document.body.classList.toggle('rw-drawer-open',open);document.querySelector('#rw-menu')?.setAttribute('aria-expanded',String(open));
  if(open)document.querySelector('#side .brand button,#side button')?.focus();else document.querySelector('#rw-menu')?.focus();
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-rw]'),row=e.target.closest('[data-rw-row]');
  if(action){e.preventDefault();e.stopPropagation();if(action.closest('.rw-dialog')&&['ref','run'].includes(action.dataset.rw))action.closest('dialog').close();actions[action.dataset.rw]?.(action.dataset.id,action);return;}
  if(row&&!e.target.closest('button,a,input')){showRun(row.dataset.rwRow);return;}
  if(document.body.classList.contains('rw-drawer-open')&&e.target.closest('#side [data-history-open],#side [data-navid],#side #bell'))toggleDrawer(false);
},true);
document.addEventListener('input',e=>{
  if(e.target.id==='ask'&&S.route==='chat')setDraft(e.target.value);
  if(e.target.matches('[data-rw-query]')){ui.query=e.target.value;selected.clear();remember();document.getElementById('rw-task-body').innerHTML=taskContent();updateBulk();}
});
function updateBulk(){const b=document.querySelector('.rw-bulk');if(b){b.querySelector('span').textContent='已选 '+selected.size+' 个';b.querySelectorAll('button').forEach(x=>x.disabled=!selected.size);}}
document.addEventListener('change',e=>{
  if(e.target.matches('[data-rw-select]')){const id=e.target.dataset.rwSelect;e.target.checked?selected.add(id):selected.delete(id);updateBulk();}
  if(e.target.matches('[data-rw-filter]')){const v=e.target.value;ui[e.target.dataset.rwFilter]=v.startsWith('全部')?'全部':v;selected.clear();remember();render();}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.isComposing||e.keyCode===229)){e.stopImmediatePropagation();return;}
  if(e.key==='Escape'){
    const settings=document.querySelector('.rw-settings[open]');if(settings){settings.open=false;settings.querySelector('summary').focus();return;}
    if(document.body.classList.contains('rw-drawer-open')&&!document.querySelector('dialog[open],#menu'))toggleDrawer(false);
    if(_menuAnchor){const a=_menuAnchor;queueMicrotask(()=>a.isConnected&&a.focus());}
  }
},true);
const mobileHeader=document.createElement('div');mobileHeader.className='rw-mobile';mobileHeader.innerHTML='<button id="rw-menu" data-rw="drawer" aria-expanded="false" aria-controls="side">☰　导航</button><strong>端砚 · 生命科学</strong>';
document.getElementById('app').prepend(mobileHeader);
const shade=document.createElement('button');shade.className='rw-shade';shade.dataset.rw='drawer';shade.setAttribute('aria-label','收起导航');document.body.append(shade);
// The rail and the mobile drawer share navigation, but only desktop uses a saved width.
function installSidebarResize(){
  const app=document.getElementById('app'),side=document.getElementById('side');
  const handle=document.createElement('div');
  handle.className='rw-sidebar-resize';
  handle.tabIndex=0;
  handle.setAttribute('role','separator');
  handle.setAttribute('aria-orientation','vertical');
  handle.setAttribute('aria-controls','side');
  handle.setAttribute('aria-label','侧栏宽度');
  handle.title='拖动调整侧栏宽度，双击恢复默认宽度';
  side.after(handle);
  const desktop=matchMedia('(min-width:861px)'),minWidth=200,defaultWidth=232;
  const maxWidth=()=>Math.max(minWidth,Math.min(480,app.clientWidth-480));
  const clamp=n=>Math.min(maxWidth(),Math.max(minWidth,Math.round(n)));
  let preferred=LS.get('sidebar_width',defaultWidth);
  if(!Number.isFinite(preferred))preferred=defaultWidth;
  let drag=null;
  function apply(n){
    const width=clamp(n);
    app.style.setProperty('--rw-side-width',width+'px');
    handle.setAttribute('aria-valuemin',minWidth);
    handle.setAttribute('aria-valuemax',maxWidth());
    handle.setAttribute('aria-valuenow',width);
    handle.setAttribute('aria-valuetext',width+' 像素');
    return width;
  }
  function commit(n){preferred=apply(n);LS.set('sidebar_width',preferred);}
  function endDrag(accept){
    if(!drag)return;
    const {id,width}=drag;drag=null;
    handle.removeAttribute('data-dragging');
    if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
    if(accept)commit(width);else apply(preferred);
  }
  handle.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||drag)return;
    e.preventDefault();
    const width=side.getBoundingClientRect().width;
    drag={id:e.pointerId,x:e.clientX,start:width,width};
    handle.setPointerCapture(e.pointerId);
    handle.setAttribute('data-dragging','');
  };
  handle.onpointermove=e=>{
    if(drag?.id===e.pointerId)drag.width=apply(drag.start+e.clientX-drag.x);
  };
  handle.onpointerup=e=>{if(drag?.id===e.pointerId)endDrag(true);};
  handle.onpointercancel=handle.onlostpointercapture=()=>endDrag(false);
  handle.ondblclick=()=>commit(defaultWidth);
  handle.onkeydown=e=>{
    const width=side.getBoundingClientRect().width;
    const sizes={ArrowLeft:width-8,ArrowRight:width+8,Home:minWidth,End:maxWidth()};
    if(Object.hasOwn(sizes,e.key)){e.preventDefault();commit(sizes[e.key]);}
    else if(e.key==='Escape')endDrag(false);
  };
  function syncMode(){
    endDrag(false);
    S.collapsed=desktop.matches?Number(!!LS.get('collapsed',0)):0;
    document.body.classList.remove('rw-drawer-open');
    document.getElementById('rw-menu')?.setAttribute('aria-expanded','false');
    apply(preferred);
  }
  syncMode();
  desktop.addEventListener('change',()=>{syncMode();render();});
  new ResizeObserver(()=>{if(!drag)apply(preferred);}).observe(app);
}
installSidebarResize();
seedReview();
