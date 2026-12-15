/* 项目保存在本机，只引用会话 ID，移除项目不会改动对话内容。 */
const chatGroups=LS.get('chat_groups',[]);

function seedSidebarGroups(){
  if(LS.get('chat_groups_seeded_v1',false))return;
  const byTopic={
    '蛋白质':['S-09','S-08','S-07','S-06','S-04','S-01'],
    '基因序列分析':['S-05','S-02'],
    '虚拟细胞':['S-03'],
    '脑机理':[],
    '病毒暗物质':[]
  };
  const topics={darkvirome:'病毒暗物质',vcell:'虚拟细胞',resist:'基因序列分析',sleep:'脑机理'};
  MV_DEMO_CHATS.forEach(([mode],i)=>byTopic[topics[mode]]?.push('mvdemo-'+i));
  const assigned=new Set(chatGroups.flatMap(g=>g.members));
  for(const [name,ids] of Object.entries(byTopic)){
    const members=ids.filter(id=>!assigned.has(id) && SESSIONS.some(s=>s.id===id));
    if(!members.length)continue;
    const existing=chatGroups.find(g=>g.name===name);
    if(existing)existing.members.push(...members);
    else chatGroups.push({id:crypto.randomUUID(),name,members,folded:true,pinned:false});
  }
  LS.set('chat_groups',chatGroups);
  LS.set('chat_groups_seeded_v1',true);
}

function saveChatGroups(){
  LS.set("desk_sidebar",chatGroups);
  LS.set('chat_groups',chatGroups);
  keepNow();
  researchHistoryList();
}

function assignChatGroup(sessionId,group){
  for(const g of chatGroups)g.members=g.members.filter(id=>id!==sessionId);
  if(group){group.members.unshift(sessionId);group.folded=false}
}

const groupIconPaths={
  '文件夹':'M3 7V5h6l2 2h10v12H3z',
  '星标':'m12 3 2.7 5.7 6.3.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.3-.9z',
  '实验':'M9 3h6 M10 3v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3 M7 15h10',
  '书签':'M6 3h12v18l-6-4-6 4z',
  '文献':'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4z M12 6v15',
  '标签':'M3 3h8l10 10-8 8L3 11z M7 7h.1'
};
const groupColors={'墨灰':'#515b69','靛蓝':'#435897','湖蓝':'#28718c','青绿':'#317661','紫色':'#79599b','橙色':'#aa6227'};
function groupChoices(name,options,current){
  const icon=name==='groupIcon';
  return '<fieldset class="group-choices"><legend>'+(icon?'项目图标':'图标颜色')+'</legend>'+Object.entries(options).map(([key,value])=>
    '<label title="'+key+'"><input type="radio" name="'+name+'" aria-label="'+key+'" value="'+key+'" '+(current===key?'checked':'')+'><span>'+
    (icon?mvSvg(value,19):'<i style="background:'+value+'"></i>')+'</span></label>').join('')+'</fieldset>';
}
function editChatGroup(group=null,session=null){
  modal(group?'编辑项目':'新建项目',
    '<label class="field"><span class="label">项目名称</span><input class="input" id="groupName" maxlength="40" value="'+esc(group?.name||'')+'"></label>'+groupChoices('groupIcon',groupIconPaths,group?.icon||'文件夹')+groupChoices('groupColor',groupColors,group?.color||'靛蓝'),
    group?'保存':'创建',()=>{
      const name=document.getElementById('groupName').value.trim();
      if(!name){toast('请输入项目名称');return false}
      if(chatGroups.some(g=>g!==group && g.name===name)){toast('项目名称已存在');return false}
      const icon=document.querySelector('#dlg [name="groupIcon"]:checked').value;
      const color=document.querySelector('#dlg [name="groupColor"]:checked').value;
      if(group){Object.assign(group,{name,icon,color});queueMicrotask(render);}
      else{
        const created={id:crypto.randomUUID(),name,icon,color,members:[],folded:false,pinned:false};
        chatGroups.push(created);
        if(session)assignChatGroup(session.id,created);
      }
      saveChatGroups();
    });
}

function chooseChatGroup(session){
  if(!chatGroups.length)return window.deskProjects.choose(null,session);
  const options=chatGroups.map(g=>'<option value="'+esc(g.id)+'" '+(g.members.includes(session.id)?'selected':'')+'>'+esc(g.name)+'</option>');
  modal('移动对话','<label class="field"><span class="label">目标项目</span><select id="groupTarget" class="input"><option value="">独立对话</option>'+options.join('')+'</select></label>','移动',()=>{
    const target=document.getElementById('groupTarget').value;
    assignChatGroup(session.id,chatGroups.find(g=>g.id===target));queueMicrotask(render);
    saveChatGroups();
  });
}

function groupOptions(button,g){
  const actions=[['pin',g.pinned?'取消置顶':'置顶'],['open',g.root?'项目文件':'关联文件夹'],...(g.root?[['detach','解除文件夹关联']]:[]),['edit','编辑项目'],['remove','移除项目']];
  const icons={pin:'M8 3h8l-1 6 3 4H6l3-4z M12 13v8',detach:groupIconPaths.文件夹,open:'M3 7V5h6l2 2h9v3 M3 10h18l-3 9H3z',edit:'M4 16l-1 5 5-1L20 8l-4-4z M14 6l4 4',remove:'M4 7h16 M9 7V4h6v3 M7 7l1 13h8l1-13'};
  menu(button,actions.map(([key,label])=>'<button type="button" class="menu-i group-menu-item'+(key==='remove'?' is-danger':'')+'" data-pick="'+key+'">'+mvSvg(icons[key],16)+'<span class="nm">'+label+'</span></button>').join(''),action=>{
    if(action==='open')return window.deskProjects.files(g);
    if(action==='detach')return window.deskProjects.detach(g);
    if(action==='edit')return editChatGroup(g);
    if(action==='remove'){
      return modal('移除项目','<p>「'+esc(g.name)+'」中的对话将保留在独立对话中，磁盘文件不会删除。</p>','移除',()=>{
        window.deskProjects.remove(g);
      });
    }
    if(action==='pin')g.pinned=!g.pinned;
    
    saveChatGroups();
  });
}

function paintChatGroups(){
  const host=document.getElementById('chatGroups');
  if(!host)return;
  seedSidebarGroups();
  if(!LS.get('chat_pin_seeded_v1',false)){
    const sample=SESSIONS.find(s=>s.id==='S-09'&&!s.arch);
    if(sample && sample.pin===undefined && !SESSIONS.some(s=>s.pin&&!s.arch))sample.pin=true;
    keepNow();LS.set('chat_pin_seeded_v1',true);
  }
  const recent=document.querySelector('#mvSidebarHistory .history-list');
  const rows=new Map([...recent.querySelectorAll('[data-history-open]')].map(b=>[b.dataset.historyOpen,b.closest('.history-item')]));
  const pinned=document.getElementById('chatPinned');
  pinned.innerHTML='<span class="lbl">置顶</span>';
  const pinnedIds=new Set(SESSIONS.filter(s=>s.pin).map(s=>s.id));
  for(const [id,row] of rows){
    if(!pinnedIds.has(id))continue;
    pinned.append(row.cloneNode(true));
  }
  bindHistoryRows(pinned);
  const sorted=[...chatGroups].sort((a,b)=>Number(b.pinned)-Number(a.pinned));
  const expand=sorted.length>0 && sorted.every(g=>g.folded);
  const foldLabel=expand?'展开所有项目':'折叠所有项目';
  host.innerHTML='<div class="group-bar"><span class="lbl">本地项目</span><button type="button" data-add-group title="选择文件夹新建项目" aria-label="选择文件夹新建项目">＋</button>'+
    (sorted.length?'<button type="button" data-fold-groups title="'+foldLabel+'" aria-label="'+foldLabel+'">'+(expand?'↗':'↙')+'</button>':'')+'</div>';
  host.querySelector('[data-add-group]').onclick=()=>window.deskProjects.choose();
  const fold=host.querySelector('[data-fold-groups]');
  if(fold)fold.onclick=()=>{sorted.forEach(g=>g.folded=!expand);saveChatGroups()};
  for(const g of sorted){
    const section=document.createElement('section');section.dataset.projectId=g.id;section.classList.toggle('desk-current',g.members.includes(S.sid));
    section.innerHTML='<div class="group-bar group-row"><button type="button" class="group-name" aria-expanded="'+!g.folded+'" title="'+esc(g.name)+'"><span aria-hidden="true">'+(g.folded?'▸':'▾')+'</span> '+esc(g.name)+(g.pinned?' · 置顶':'')+'</button><button type="button" data-group-chat title="在项目中新建对话" aria-label="在项目中新建对话">＋</button><button type="button" data-group-menu title="项目操作" aria-label="项目操作">···</button></div>';
    if(Object.hasOwn(groupIconPaths,g.icon)){
      const mark=section.querySelector('.group-name span');
      mark.insertAdjacentHTML('afterend','<span class="group-custom-icon" style="color:'+(groupColors[g.color]||groupColors['靛蓝'])+'">'+mvSvg(groupIconPaths[g.icon],16)+'</span>');
    }
    if(!g.folded){
      const fileButton=document.createElement('button');
      fileButton.type='button';fileButton.className='desk-files';
      fileButton.title=g.root?.path||'选择本机目录关联到这个项目';
      fileButton.innerHTML=mvSvg(groupIconPaths.文件夹,15)+'<span>'+(g.root?'项目文件':'关联文件夹')+'</span>';
      fileButton.onclick=()=>window.deskProjects.files(g);
      section.append(fileButton);
    }
    section.querySelector('.group-name').onclick=()=>{g.folded=!g.folded;saveChatGroups()};
    const more=section.querySelector('[data-group-menu]');
    more.onclick=()=>groupOptions(more,g);
    section.querySelector('[data-group-chat]').onclick=()=>{
      newChat();
      SESSIONS.unshift({id:S.sid,title:'新对话',groupDraft:true,at:nowStamp(),pid:null});
      assignChatGroup(S.sid,g);render();
      saveChatGroups();
      document.getElementById('ask')?.focus();
    };
    for(const id of g.members){
      const row=rows.get(id);
      if(!row)continue;
      if(!g.folded)section.append(row.cloneNode(true));
    }
    host.append(section);
  }
  bindHistoryRows(host);
}
