const datasetTabs={favorites:'个人收藏',imports:'文件导入',results:'任务结果'};
const datasetViews=Object.fromEntries(Object.keys(datasetTabs).map(key=>[key,{query:'',ids:new Set()}]));
function syncChatImports(){
  const files=runState.imports||=[];
  let added=false;
  for(const [session,messages] of Object.entries(CONV)){
    messages.forEach((message,index)=>{
      if(message.role!=='me'||!message.fastaFiles)return;
      fastaFiles.forEach(([name,mb],slot)=>{
        const id=['chat-upload',session,index,slot].join(':');
        if(files.some(f=>f.id===id)||runState.removedFiles?.imports?.includes(id))return;
        files.push({id,name,session,mb,demoFile:'crop_demo_'+String.fromCharCode(65+slot)+'.fasta',body:'>material_'+String.fromCharCode(65+slot)+' synthetic UI fixture\n'+['ACGT','TGCA','CATG'][slot].repeat(16)+'\n'});added=true;
      });
    });
  }
  if(added)save();
}
syncChatImports();
function datasetSource(id){
  const session=SESSIONS.find(s=>s.id===id);
  return session?'<a href="#chat" data-rw="sourceConversation" data-id="'+esc(id)+'">'+esc(session.title)+'</a>':'';
}
function datasetRows(key){
  const category=datasetTabs[key];
  return databaseReferenceRows().filter(row=>row.category===category).map(({ref,detail,unavailable})=>{
    const {id}=ref,d=key==='favorites'?runState.collection[id]:null;
    const file=key==='imports'?runState.imports?.find(f=>f.id===id):null;
    const r=key==='results'?getRun(ref.run):null;
    const version=d?.versions.at(-1);
    const name=version?.file||ref.name;
    const format=name.includes('.')?name.split('.').pop().toUpperCase():'—';
    const session=file?.session||d?.session||getRun(d?.run)?.session;
    const source=datasetSource(session);
    let cells,tools='';
    if(key==='favorites'){
      const sequence=version.body?.startsWith('>')?version.body.split('\n').slice(1).join(''):'';
      cells=[btn(ref.name,'libraryDetail',id,'link'),esc(d.summary||d.kind),sequence?'<code class="dataset-sequence" title="'+esc(sequence)+'">'+esc(sequence)+'</code>':'—',source||esc(d.source||'—')];
      tools=btn('编辑','editFavorite',id,'link');
    }else if(key==='imports'){
      cells=[esc(name),esc(format),esc(ref.version),file?.session?'对话自动导入<br>'+source:'用户手动上传',file?.demoFile?'已导入 · 演示 FASTA':'已导入'];
      if(id===virtualRef.id)tools=btn('预览','tcellOpen','','link');
      if(file?.externalSource)cells[3]='综合检索下载 · '+esc(file.externalSource);
      if(/\.(fa|faa|fna|fasta)$/i.test(name))tools=btn('预览','openSequenceFile',id,'link');
      if(fastaExamples.some(example=>example.id===id))cells[3]='内置示例';
    }else{
      cells=[btn(name,'run',r.id,'link'),btn(r.name?.trim()||'未命名任务','run',r.id,'link'),esc(ref.version),tag(r.state)];
      tools=btn('预览',r.virtualCell?'run':'output',r.id,'link');
    }
    return {id,ref,file,version,r,name,unavailable,cells,tools,search:[id,name,ref.name,detail,d?.tags,d?.source,SESSIONS.find(s=>s.id===session)?.title,format].join(' ').toLowerCase()};
  });
}
function datasetWorkspace(){
  const key=DBT.section in datasetTabs?DBT.section:'favorites';DBT.section=key;
  const view=datasetViews[key];
  const nav='<div class="dataset-sections" role="tablist">'+Object.entries(datasetTabs).map(([k,label])=>'<button role="tab" aria-selected="'+(k===key)+'" data-rw="datasetSection" data-id="'+k+'">'+label+'</button>').join('')+'</div>';
  return nav+'<div class="rw-filters"><input type="search" data-dataset-search aria-label="搜索'+datasetTabs[key]+'" placeholder="搜索名称、编号或来源" value="'+esc(view.query)+'">'+(key==='imports'?btn('导入文件','openFileImport')+'<input type="file" hidden multiple data-personal-import>':'')+'</div><div data-dataset-body>'+datasetTable(key)+'</div>';
}
function datasetTable(key){
  const view=datasetViews[key],rows=datasetRows(key),visible=rows.filter(r=>r.search.includes(view.query.trim().toLowerCase()));
  for(const id of view.ids)if(!rows.some(r=>r.id===id))view.ids.delete(id);
  const available=visible.filter(r=>!r.unavailable);
  const box='<input type="checkbox" aria-label="全选当前搜索结果" data-dataset-all '+(available.length&&available.every(r=>view.ids.has(r.id))?'checked':'')+'>';
  const headers={favorites:['名称','简介','序列','来源'],imports:['文件名称','文件格式','版本','导入来源','状态'],results:['名称','来源运行','版本','状态']};
  const toolbar='<div class="rw-bulk"><span>已选 '+view.ids.size+' 项</span>'+[['批量引用到对话','datasetRefs'],['批量下载','datasetZip']].map(([label,act])=>'<button class="rw-btn" data-rw="'+act+'" '+(!view.ids.size?'disabled':'')+'>'+label+'</button>').join('')+'</div>';
  return toolbar+(visible.length?table([box,...headers[key],'操作'],visible.map(r=>tr(['<input type="checkbox" data-dataset-id="'+esc(r.id)+'" aria-label="选择 '+esc(r.ref.name)+'" '+(r.unavailable?'disabled':view.ids.has(r.id)?'checked':'')+'>',...r.cells,'<span class="favorite-actions">'+btn('引用到对话','datasetRef',r.id,'link')+r.tools+btn('下载','datasetDownload',r.id,'link')+'</span>']))):hint('暂无匹配记录。'));
}
function refreshDatasetRows(){document.querySelector('[data-dataset-body]').innerHTML=datasetTable(DBT.section);}
document.addEventListener('input',e=>{
  if(e.target.matches('[data-dataset-search]')){datasetViews[DBT.section].query=e.target.value;refreshDatasetRows();}
});
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-dataset-id],[data-dataset-all]'))return;
  const view=datasetViews[DBT.section];
  const ids=e.target.hasAttribute('data-dataset-all')?datasetRows(DBT.section).filter(r=>!r.unavailable&&r.search.includes(view.query.trim().toLowerCase())).map(r=>r.id):[e.target.dataset.datasetId];
  for(const id of ids)if(e.target.checked)view.ids.add(id);else view.ids.delete(id);
  refreshDatasetRows();
});
function selectedDatasets(){return datasetRows(DBT.section).filter(r=>datasetViews[DBT.section].ids.has(r.id));}
function referenceDatasets(rows){
  if(!rows.length||rows.some(r=>r.unavailable)){toast('请先获取来源快照');return;}
  const refs=runState.refs[sid()]||=[];
  for(const {ref} of rows)if(!refs.some(x=>x.id===ref.id))refs.push(ref);
  ensureThread('数据分析草稿');save();go('chat');document.querySelector('#ask')?.focus();
}
actions.datasetRef=id=>referenceDatasets(datasetRows(DBT.section).filter(r=>r.id===id));
actions.datasetRefs=()=>referenceDatasets(selectedDatasets());
actions.datasetTask=()=>{
  const rows=selectedDatasets();
  if(!rows.length)return;
  const sequences=rows.every(r=>r.version?.body?.startsWith('>'));
  formDialog('批量创建任务',field('任务名称','<input name="name" required value="文件汇总">')+
    field('处理方式','<select name="method"><option value="inventory">汇总文件清单</option>'+(sequences?'<option value="sequence">批量序列分析</option>':'')+'</select>')+
    table(['输入','版本'],rows.map(r=>tr([esc(r.ref.name),esc(r.ref.version)]))),'创建任务',v=>{
    if(v.method==='sequence'){teachingBatchDialog(rows.every(r=>runState.collection[r.id]?.kind==='蛋白质')?'protein':'score',rows.map(r=>r.version.body).join('\n'));return;}
    const entries=rows.map(r=>({name:r.ref.name,version:r.ref.version,sourceId:r.id,status:'完成'}));
    const r=record({name:v.name.trim()||'文件汇总',source:'批量执行',batch:uid('BATCH'),scope:datasetTabs[DBT.section],state:'已完成',entries});
    r.artifact={file:'文件清单.csv',body:[['名称','版本','来源编号'],...entries.map(e=>[e.name,e.version,e.sourceId])].map(row=>row.map(csvCell).join(',')).join('\r\n')};
    save();showRun(r.id);
  });
};
async function datasetFile(row){
  if(row.unavailable)throw Error('请先获取来源快照');
  if(row.file?.blobKey)return {name:row.name,blob:await chatFileBlob('readonly',row.file.blobKey)};
  if(row.file?.demoFile||row.id===virtualRef.id||row.r?.virtualCell){
    const url=(location.pathname.includes('/mvp/')?'../':'')+'assets/cases/'+(row.file?.demoFile||row.name);
    const res=await fetch(url);if(!res.ok)throw Error('文件读取失败');return {name:row.name,blob:await res.blob()};
  }
  return {name:row.name,blob:row.r?outputBlob(row.r):new Blob([row.version?.body??row.file?.body??row.ref.body??''])};
}
actions.datasetDownload=async id=>{
  try{const row=datasetRows(DBT.section).find(r=>r.id===id),f=await datasetFile(row);downloadDatasetBlob(f.blob,f.name);}catch(e){toast(e.message);}
};
// ZIP stored entries use UTF-8 names and preserve the original file bytes.
async function datasetZip(files){
  const entries=[],central=[],used=new Set();
  let offset=0,centralSize=0;
  for(const f of files){
    const data=new Uint8Array(await f.blob.arrayBuffer());
    const safe=f.name.replace(/[\\/]/g,'_');
    let name=safe,i=1;
    while(used.has(name))name=(++i)+'-'+safe;
    used.add(name);
    const filename=new TextEncoder().encode(name);
    let crc=-1;
    for(const byte of data){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    crc=(~crc)>>>0;
    const local=new Uint8Array(30+filename.length),l=new DataView(local.buffer);
    l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);
    l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);
    l.setUint16(26,filename.length,true);local.set(filename,30);
    const record=new Uint8Array(46+filename.length),c=new DataView(record.buffer);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);
    record.set(local.subarray(4,30),6);c.setUint32(42,offset,true);record.set(filename,46);
    entries.push(local,data);central.push(record);centralSize+=record.length;offset+=local.length+data.length;
  }
  const end=new Uint8Array(22),view=new DataView(end.buffer);
  view.setUint32(0,0x06054b50,true);view.setUint16(8,files.length,true);view.setUint16(10,files.length,true);
  view.setUint32(12,centralSize,true);view.setUint32(16,offset,true);
  return new Blob([...entries,...central,end],{type:'application/zip'});
}
actions.datasetZip=async()=>{
  const rows=selectedDatasets(),name=datasetTabs[DBT.section];
  try{const files=await Promise.all(rows.map(datasetFile));downloadDatasetBlob(await datasetZip(files),name+'.zip');}
  catch(e){toast(e.message);}
};
const pendingChatFiles=new Map();
function chatFileBlob(mode,key,file){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('duanyan-chat-attachments',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('files');
    req.onerror=()=>reject(Error('无法打开附件存储'));
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('files',mode),store=tx.objectStore('files');
      const op=file?store.put(file,key):store.get(key);
      tx.oncomplete=()=>{db.close();if(file||op.result)resolve(op.result);else reject(Error('未找到附件原文件'));};
      tx.onabort=()=>{db.close();reject(Error('附件存储失败'));};
    };
  });
}
document.addEventListener('change',e=>{
  if(e.target.id!=='askfile')return;
  const list=pendingChatFiles.get(sid())||[];
  list.push(...e.target.files);pendingChatFiles.set(sid(),list);
},true);
const pushWithDatasetImports=push;
push=function(message){
  const session=sid(),pending=pendingChatFiles.get(session);
  if(message.role==='me'&&pending?.length){
    const names=[...(S.askFiles||[])];
    pendingChatFiles.delete(session);
    for(const file of pending){
      const i=names.indexOf(file.name);if(i<0)continue;
      names.splice(i,1);
      const id=uid('upload');
      chatFileBlob('readwrite',id,file).then(async()=>{
        const textFile=file.size<=102400&&/\.(fa|fasta|faa|fna|txt|csv|tsv|md)$/i.test(file.name);
        const body=textFile?await file.text():undefined;
        (runState.imports||=[]).push({id,name:file.name,session,blobKey:id,body});save();
        if(S.route==='data')render();
      }).catch(e=>toast(e.message));
    }
  }
  return pushWithDatasetImports(message);
};
