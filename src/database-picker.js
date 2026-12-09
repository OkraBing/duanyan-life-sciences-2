// Resolve records when the picker opens so changes in My Datasets appear immediately.
function databaseReferenceRows(){
  const rows=[];
  for(const [id,d] of Object.entries(runState.collection)){
    rows.push({category:'个人收藏',detail:[d.summary||d.kind,'v'+d.versions.length].join(' · '),unavailable:(id==='J00153'||id==='source-P69905')&&!d.ready,
      ref:{id,name:d.name,version:'v'+d.versions.length,body:d.versions.at(-1).body,run:d.run}});
  }
  for(const r of runs()){
    if(!r.artifact&&!count(r,'完成'))continue;
    rows.push({category:'任务结果',detail:r.name+' · '+r.state,
      ref:{id:outputId(r),name:r.virtualCell?virtualFile:r.artifact?.file||outputName(r),version:'v1',body:r.artifact?.body,run:r.id}});
  }
  for(const d of runState.imports||[])rows.push({category:'文件导入',detail:'导入文件 · v1',ref:{id:d.id,name:d.name,version:'v1',body:d.body}});
  for(const ref of fastaExamples)rows.push({category:'文件导入',detail:'FASTA 示例 · v1',ref});
  rows.push({category:'文件导入',detail:'H5AD · 256 个细胞',ref:tcellReference()});
  return rows;
}
ceMaterialsMenu=function(){
  const rows=databaseReferenceRows(),categories=['全部','个人收藏','任务结果','文件导入'];
  const existing=new Set((runState.refs[sid()]||[]).map(r=>r.id)),selected=new Map();
  let category='全部';
  const dialog=formDialog('从数据库引用','<input type="search" class="input" data-ref-search aria-label="按名称搜索" placeholder="按名称搜索我的数据集" autocomplete="off"><div class="ref-categories" aria-label="数据分类"></div><div class="ref-results"></div>','引用到对话',()=>{
    if(!selected.size)return;
    const refs=runState.refs[sid()]||=[];
    for(const ref of selected.values())if(!refs.some(r=>r.id===ref.id))refs.push(ref);
    ensureThread('数据分析草稿');save();go('chat');document.querySelector('#ask')?.focus();
  });
  dialog.classList.add('database-picker');
  const search=dialog.querySelector('[data-ref-search]'),nav=dialog.querySelector('.ref-categories'),list=dialog.querySelector('.ref-results'),submit=dialog.querySelector('.primary');
  function updateCount(){submit.disabled=!selected.size;submit.textContent=selected.size?'引用到对话（'+selected.size+'）':'引用到对话';}
  function paint(){
    const query=search.value.trim().toLowerCase(),matches=rows.filter(row=>row.ref.name.toLowerCase().includes(query));
    nav.innerHTML=categories.map((c,i)=>'<button type="button" data-category="'+i+'" aria-pressed="'+(c===category)+'">'+c+' <small>'+matches.filter(r=>c==='全部'||r.category===c).length+'</small></button>').join('');
    list.innerHTML=matches.filter(r=>category==='全部'||category===r.category).map(r=>{
      const added=existing.has(r.ref.id),disabled=added||r.unavailable;
      return '<label class="ref-result"><input type="checkbox" data-index="'+rows.indexOf(r)+'" '+(added||selected.has(r.ref.id)?'checked ':'')+(disabled?'disabled':'')+'><span><b>'+esc(r.ref.name)+'</b><small>'+esc(r.detail)+'</small></span><em>'+esc(added?'已引用':r.unavailable?'待获取':r.category)+'</em></label>';
    }).join('')||'<p class="ref-empty">'+(query?'没有匹配的名称，试试其他关键词。':'该分类暂无记录。')+'</p>';
    list.scrollTop=0;updateCount();
  }
  nav.onclick=e=>{const b=e.target.closest('[data-category]');if(b){category=categories[+b.dataset.category];paint();nav.querySelector('[aria-pressed=true]').focus();}};
  list.onchange=e=>{const ref=rows[+e.target.dataset.index].ref;if(e.target.checked)selected.set(ref.id,ref);else selected.delete(ref.id);updateCount();};
  search.oninput=paint;
  search.onkeydown=e=>{if(e.key==='Enter')e.preventDefault();};
  paint();search.focus();
};
