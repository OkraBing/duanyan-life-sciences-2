// Runs in the same scope as the MVP so native references use its existing conversation store.
{
const native=window.desktopAPI;
const folder='M2.5 6a2 2 0 0 1 2-2h5l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z';
const icons={folder,file:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8M8 17h5',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',back:'M18 12H6m5-5-5 5 5 5',close:'M6 6l12 12M6 18 18 6',refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6',open:'M13 4h7v7M20 4l-9 9M10 5H4v15h15v-6'};
const ic=k=>'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';

let project=null,dir='',listing=null,preview=null,files=[],selected=new Map(),seq=0;
const dialog=document.createElement('dialog');
dialog.id='desk';dialog.setAttribute('aria-label','本地项目');document.body.append(dialog);
const note=document.createElement('div');note.id='desk-note';note.hidden=true;note.role='status';document.body.append(note);
function saved(name){
 note.hidden=false;note.innerHTML=ic('file')+'<span>已保存 '+esc(name)+'</span><button data-desk="locate">在文件夹中显示</button><button aria-label="关闭" data-desk="dismiss">'+ic('close')+'</button>';
 clearTimeout(note.timer);note.timer=setTimeout(()=>note.hidden=true,12000);
}
native?.onSaved(saved);
async function call(action,id='',rel='',text=''){
 if(!native)throw Error('请使用端砚桌面客户端。');
 const {value,error}=await native.request(action,id,rel,text);
 if(error)throw Error(error);
 return value;
}
if(!LS.get('desktop_init',false)){
 S.sid=runState.active='s'+Date.now();S.ask='';S.route='chat';S.useTools=[];S.outOpen=false;save();LS.set('desktop_init',true);
}
const size=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
const button=(action,label,icon='',cls='')=>'<button type="button" class="'+cls+'" data-desk="'+action+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+(icon?ic(icon):'')+(cls.includes('icon')?'':'<span>'+esc(label)+'</span>')+'</button>';
// Conversation membership lives in chatGroups. A folder is optional for legacy projects.
const currentGroup=()=>chatGroups.find(g=>g.members.includes(sid()));
const snapshot=LS.get('desk_sidebar',null);
if(snapshot)chatGroups.splice(0,chatGroups.length,...snapshot);
else {
 const roots=LS.get('desk_known',{});
 const last=LS.get('desk_project',null);
 if(last)roots[last.id]=last;
 for(const g of chatGroups)g.folded=!g.members.includes(sid());
 for(const root of Object.values(roots)){
  const ids=runState.desktopLinks?.[root.id]||[];
  const group=chatGroups.find(g=>g.name===root.name&&!g.root&&g.members.some(id=>ids.includes(id)))||makeGroup(root);
  group.root=root;
  for(const id of [...ids].reverse())assignChatGroup(id,group);
 }
 LS.set('desk_sidebar',chatGroups);
}
function makeGroup(root){
 let name=root.name,i=1;
 while(chatGroups.some(g=>g.name===name))name=root.name+' ('+(++i)+')';
 const g={id:crypto.randomUUID(),name,root,members:[],folded:false,icon:'文件夹',color:'靛蓝'};
 chatGroups.unshift(g);
 return g;
}
async function chooseFolder(group=null,session=null){
 const id=await call('choose');if(!id)return;
 const root=(await call('projects')).find(r=>r.id===id);
 if(!root)throw Error('无法找到此文件夹，请重新选择。');
 const known=chatGroups.find(g=>g.root?.id===id);
 if(known&&group&&group!==known)return toast('文件夹已关联到「'+known.name+'」，请在该项目中打开');
 const target=known||group||makeGroup(root);
 target.root=root;target.folded=false;
 if(session)assignChatGroup(session.id,target);
 saveChatGroups();refresh();
 if(!session)await openDir(target);
}
async function releaseFolder(g,remove){
 if(g.root)await call('forget',g.root.id);
 delete g.root;
 if(remove)chatGroups.splice(chatGroups.indexOf(g),1);
 saveChatGroups();refresh();
}
window.deskProjects={
 choose:(g,x)=>chooseFolder(g,x).catch(problem),
 files:g=>{if(document.body.classList.contains('rw-drawer-open'))toggleDrawer(false);openDir(g).catch(problem)},
 remove:g=>releaseFolder(g,true).catch(problem),
 detach:g=>modal('解除文件夹关联','<p>保留「'+esc(g.name)+'」和其中的对话，磁盘文件不会删除。</p>','解除关联',()=>{releaseFolder(g,false).catch(problem)})
};
const baseComposer=composer;
composer=function(){
 const markup=baseComposer(...arguments);
 if(S.route!=='chat')return markup;
 return markup+'<div class="desk-strip">'+button(currentGroup()?'project':'choose',currentGroup()?.name||'打开文件夹','folder')+button('pick','添加文件','file')+
 '<small>仅本机 · 分析为演示</small>'+(convOf().length?button('save','另存对话','save','icon'):'')+'</div>';
};
function refresh(){
 const ask=document.querySelector('#ask');
 if(ask&&ask.value!==S.ask)setDraft(ask.value);
 render();
}
function problem(e){
 const msg=e.message||'操作失败，请重试。';
 if(!dialog.open)return toast(msg);
 dialog.querySelector('.desk-error').textContent=msg;
}
const join=name=>[dir,name].filter(Boolean).join('/');
function pathKey(row){return row.key??join(row.name)}
function paint(){
 const standalone=files.length>0;
 const title=standalone?'本地文件':project?.name||'项目文件';
 const path=standalone?'仅读取所选文件，原件保持不变':listing?.path||project?.root?.path||'打开一个文件夹作为研究项目';
 dialog.innerHTML='<header><div>'+ic('folder')+'<strong>'+esc(title)+'</strong></div>'+button('close','关闭','close','icon')+'</header>'+
 '<div class="desk-error" role="alert"></div><div class="desk-path" title="'+esc(path)+'">'+(!standalone&&dir?button('up','上一级','back','icon'):'')+'<span>'+esc(path)+'</span>'+(!standalone&&project?button('refresh','刷新','refresh','icon')+button('show',native?.mac?'在 Finder 中显示':'在资源管理器中显示','open','icon'):'')+'</div>'+
 '<div class="desk-layout">'+
 '<section><input type="search" aria-label="搜索当前目录" placeholder="搜索当前目录" /><div class="desk-list"></div></section><section class="desk-preview"></section></div>'+
 '<footer><span class="desk-count"></span>'+button('pick','添加本地文件','file')+button('attach','引用到对话','','primary')+'</footer>';
 dialog.querySelector('input').oninput=rows;
 rows();showPreview();
 if(!dialog.open)dialog.showModal();dialog.querySelector('input').focus();
}
function rows(){
 const q=dialog.querySelector('input').value.toLowerCase();
 const el=dialog.querySelector('.desk-list');
 el.innerHTML=(listing?.rows||[]).map((r,i)=>!r.name.toLowerCase().includes(q)?'':'<div class="desk-row '+(preview?.index===i?'current':'')+'">'+
 (r.folder?'':'<input type="checkbox" aria-label="选择 '+esc(r.name)+'" data-select="'+i+'" '+(selected.has(pathKey(r))?'checked':'')+'>')+
 '<button data-desk="row:'+i+'" title="'+esc(r.name)+'">'+ic(r.folder?'folder':'file')+'<span>'+esc(r.name)+'</span><small>'+(r.folder?'›':size(r.size))+'</small></button></div>').join('')||
 '<p>'+(q?'未找到匹配的文件':listing?'文件夹为空':project?'目录不可用':'打开文件夹，或直接添加文件')+'</p>';
 if(listing?.limited)el.insertAdjacentHTML('beforeend','<p>仅显示前 2,000 项，可单独添加文件。</p>');
 countSelection();
}
function countSelection(){
 dialog.querySelector('.desk-count').textContent=selected.size?'已选 '+selected.size+' 个文件 · 仅引用文件名和大小，内容仅供预览':'勾选文件以引用到对话';
 const submit=dialog.querySelector('[data-desk=attach]');submit.disabled=!selected.size;
 submit.textContent=project&&project!==currentGroup()&&(currentGroup()||convOf().length||runState.refs[sid()]?.length||S.ask)?'引用到新项目对话':'引用到对话';
}
function showPreview(){
 const el=dialog.querySelector('.desk-preview'),p=preview;
 el.innerHTML='<h3>文件预览</h3>'+(p?'<strong>'+esc(p.name)+'</strong><p>'+size(p.size)+' '+esc(p.date||'')+'</p>'+
 (p.body==null?'<p>此格式仅显示文件信息，可引用文件名。</p>':'<p>'+(p.limited?'仅预览前 32 KB':'UTF-8 文本')+'</p><pre>'+esc(p.body||'空文件')+'</pre>')+
 button('toggle',selected.has(p.key)?'取消选择':'选择此文件'):'<p>点击文件名查看内容。文本最多预览 32 KB。</p>');
}
async function openDir(next,rel=''){
 if(!next?.root)return chooseFolder(next);
 const n=++seq;
 let result=null,err;
 try{result=await call('list',next.root.id,rel)}catch(e){err=e}
 if(n!==seq)return;
 if(next!==project||files.length)selected.clear();
 dir=rel;files=[];project=next;listing=result;preview=null;
 paint();if(err)problem(err);
}
window.localProjects=()=>openDir(currentGroup()).catch(problem);
function importFiles(input){
 if(!input.length)return;
 ++seq;
 if(!dialog.open)project=currentGroup();
 const prior=files.length?files:[...selected].map(([key,r])=>({...r,key}));
 const offset=prior.length;
 files=prior.concat(Array.from(input,(file,i)=>({name:file.name,size:file.size,file,key:'direct:'+crypto.randomUUID()})));
 preview=null;dir='';listing={rows:files};
 files.slice(offset).forEach(r=>selected.set(r.key,r));paint();inspect(offset).catch(problem);
}
async function inspect(i){
 const r=listing.rows[i],key=pathKey(r);
 if(r.folder)return openDir(project,key);
 const n=++seq;
 let body=null,limited=r.size>32768;
 if(r.file){
  if(/\.(txt|md|csv|tsv|log|json|fa|fasta|fna|faa|pdb|xml|bed|gtf|vcf|fastq)$/i.test(r.name))body=await r.file.slice(0,32768).text();
  if(body?.includes('\0'))body=null;
 }else ({body,limited}=await call('read',project.root.id,key));
 if(n!==seq)return;
 preview={...r,key,index:i,body,limited};rows();showPreview();
}
function attach(){
 if(project&&project!==currentGroup()&&(currentGroup()||convOf().length||runState.refs[sid()]?.length||S.ask)){
  keepNow();newChat();
 }
 const ask=document.querySelector('#ask');if(ask&&ask.value!==S.ask)setDraft(ask.value);
 const refs=runState.refs[sid()]||=[];
 let added=0;
 for(const [key,r] of selected){
  const source=r.file?key:project.root.id+'/'+key;
  if(refs.some(x=>x.source===source))continue;
  let name=r.file?r.name:key;
  if(r.file){let index=1;while(refs.some(x=>x.name===name))name=r.name+' ('+(++index)+')';}
  refs.push({id:uid('local'),name,local:true,source,version:'本地 · '+size(r.size)});added++;
 }
 const x=ensureThread(S.ask?.slice(0,32)||'本地文件分析');if(!convOf().length)x.groupDraft=true;
 if(project){assignChatGroup(sid(),project);saveChatGroups()}save();keepNow();dialog.close();go('chat');document.querySelector('#ask')?.focus();
 if(!added)toast('文件已在当前对话中');
}
dialog.onclose=()=>{project=null;++seq;files=[];preview=null;listing=null;selected.clear();dialog.replaceChildren()};
dialog.onchange=e=>{
 if(!e.target.matches('[data-select]'))return;
 const i=+e.target.dataset.select,r=listing.rows[i],key=pathKey(r);
 if(e.target.checked)selected.set(key,r);else selected.delete(key);
 countSelection();showPreview();
};
async function perform(action){
 const [a,i]=action.split(':');
 if(a==='project')return openDir(currentGroup());
 if(a==='choose')return chooseFolder();
 if(a==='pick'){
  const input=document.createElement('input');input.type='file';input.multiple=true;
  input.onchange=()=>importFiles(input.files);input.click();return;
 }
 if(a==='close')return dialog.close();
 if(a==='refresh'){selected.clear();return openDir(project,dir);}
 if(a==='up')return openDir(project,dir.split('/').slice(0,-1).join('/'));
 if(a==='show')return call('show',project.root.id,dir);
 if(a==='row')return inspect(+i);
 if(a==='toggle')return dialog.querySelector('[data-select="'+preview.index+'"]').click();
 if(a==='attach')return attach();
 if(a==='save'){
  const title=SESSIONS.find(x=>x.id===sid())?.title||'科研对话';
  const text=title+'\r\n端砚 · 本地演示对话（仅正文）\r\n'+convOf().map(m=>'\r\n'+(m.role==='me'?'我':'端砚')+'\r\n'+(m.text||'（卡片或图表请在应用中查看）')).join('\r\n');
  const name=await call('save',currentGroup()?.root?.id||'','',text);if(name)saved(name);return;
 }
 if(a==='dismiss')note.hidden=true;
 if(a==='locate')return call('locate');
}
window.addEventListener('click',e=>{
 const b=e.target.closest('[data-desk]');
 if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();perform(b.dataset.desk||'project').catch(problem);
},true);
window.addEventListener('change',e=>{
 if(e.target.id!=='askfile')return;
 e.stopImmediatePropagation();importFiles(e.target.files);e.target.value='';
},true);
for(const type of ['dragover','drop'])window.addEventListener(type,e=>{
 if(!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(type==='drop'){
  if([...e.dataTransfer.items].some(x=>x.webkitGetAsEntry?.()?.isDirectory))return problem(Error('请通过“打开文件夹”添加项目。'));
  importFiles(e.dataTransfer.files);
 }
},true);
window.addEventListener('keydown',e=>{
 if((native?.mac?e.metaKey:e.ctrlKey)&&!e.altKey&&!dialog.open&&['o','s'].includes(e.key.toLowerCase())){
  e.preventDefault();if(e.key.toLowerCase()==='o')perform('choose').catch(problem);
  else if(S.route==='chat'&&convOf().length)perform('save').catch(problem);
 }
});
}
