/* 分组保存在本机，只引用会话 ID，移除分组不会改动对话内容。 */
const chatGroups=LS.get('chat_groups',[]);

/* 2026-12-08 五个方向统一叫法后，光改种子不够：分组名存在本机的
   chat_groups 里，之前开过这个站的人看到的还是旧名字。而且两个仓库
   同在 okrabing.github.io 这一个源下，localStorage 是共用的。
   所以先把存着的旧名字改过来，再走播种。 */
const GROUP_RENAME={'蛋白质':'蛋白质设计','病毒暗物质':'暗病毒',
  '基因序列分析':'抗病基因簇','脑机理':'睡眠状态'};
function renameOldGroups(){
  let changed=false;
  for(const g of chatGroups){
    const n=GROUP_RENAME[g.name];if(!n)continue;
    /* 新名字已经存在就并过去，不留两个同义的组 */
    const dup=chatGroups.find(x=>x!==g&&x.name===n);
    if(dup){dup.members.push(...g.members);g.members=[];g.name='';}
    else g.name=n;
    changed=true;
  }
  if(changed){
    const keep=chatGroups.filter(g=>g.name);
    chatGroups.length=0;chatGroups.push(...keep);
    LS.set('chat_groups',chatGroups);
  }
}

function seedSidebarGroups(){
  renameOldGroups();
  if(LS.get('chat_groups_seeded_v2',false))return;
  const byTopic={
    '蛋白质设计':['S-09','S-08','S-07','S-06','S-04','S-01'],
    '抗病基因簇':['S-05','S-02'],
    '虚拟细胞':['S-03'],
    '睡眠状态':[],
    '暗病毒':[]
  };
  const topics={protein:'蛋白质设计',darkvirome:'暗病毒',vcell:'虚拟细胞',resist:'抗病基因簇',sleep:'睡眠状态'};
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
  LS.set('chat_groups_seeded_v2',true);
}

function saveChatGroups(){
  LS.set('chat_groups',chatGroups);
  keepNow();
  researchHistoryList();
}

function assignChatGroup(sessionId,group){
  for(const g of chatGroups)g.members=g.members.filter(id=>id!==sessionId);
  if(group){group.members.unshift(sessionId);group.folded=false}
}

function editChatGroup(group=null,session=null){
  modal(group?'编辑分组':'新建分组',
    '<label class="field"><span class="label">分组名称</span><input class="input" id="groupName" maxlength="40" value="'+esc(group?.name||'')+'"></label>',
    group?'保存':'创建',()=>{
      const name=document.getElementById('groupName').value.trim();
      if(!name){toast('请输入分组名称');return false}
      if(chatGroups.some(g=>g!==group && g.name===name)){toast('分组名称已存在');return false}
      if(group)group.name=name;
      else{
        const created={id:crypto.randomUUID(),name,members:[],folded:false,pinned:false};
        chatGroups.push(created);
        if(session)assignChatGroup(session.id,created);
      }
      saveChatGroups();
    });
}

function chooseChatGroup(session){
  if(!chatGroups.length)return editChatGroup(null,session);
  const options=chatGroups.map(g=>'<option value="'+esc(g.id)+'" '+(g.members.includes(session.id)?'selected':'')+'>'+esc(g.name)+'</option>');
  modal('移动对话','<label class="field"><span class="label">目标分组</span><select id="groupTarget" class="input"><option value="">未分组</option>'+options.join('')+'</select></label>','移动',()=>{
    const target=document.getElementById('groupTarget').value;
    assignChatGroup(session.id,chatGroups.find(g=>g.id===target));
    saveChatGroups();
  });
}

function groupOptions(button,g){
  const actions=[['pin',g.pinned?'取消置顶':'置顶'],['open','打开分组'],['edit','编辑分组'],['remove','移除分组']];
  const icons={pin:'M8 3h8l-1 6 3 4H6l3-4z M12 13v8',open:'M3 7V5h6l2 2h9v3 M3 10h18l-3 9H3z',edit:'M4 16l-1 5 5-1L20 8l-4-4z M14 6l4 4',remove:'M4 7h16 M9 7V4h6v3 M7 7l1 13h8l1-13'};
  menu(button,actions.map(([key,label])=>'<button type="button" class="menu-i group-menu-item'+(key==='remove'?' is-danger':'')+'" data-pick="'+key+'">'+mvSvg(icons[key],16)+'<span class="nm">'+label+'</span></button>').join(''),action=>{
    if(action==='edit')return editChatGroup(g);
    if(action==='remove'){
      return modal('移除分组','<p>「'+esc(g.name)+'」中的对话将回到最近对话。</p>','移除',()=>{
        chatGroups.splice(chatGroups.indexOf(g),1);
        saveChatGroups();
      });
    }
    if(action==='pin')g.pinned=!g.pinned;
    if(action==='open')g.folded=false;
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
  const foldLabel=expand?'展开所有分组':'折叠所有分组';
  host.innerHTML='<div class="group-bar"><span class="lbl">分组</span><button type="button" data-add-group title="新建分组" aria-label="新建分组">＋</button>'+
    (sorted.length?'<button type="button" data-fold-groups title="'+foldLabel+'" aria-label="'+foldLabel+'">'+(expand?'↗':'↙')+'</button>':'')+'</div>';
  host.querySelector('[data-add-group]').onclick=()=>editChatGroup();
  const fold=host.querySelector('[data-fold-groups]');
  if(fold)fold.onclick=()=>{sorted.forEach(g=>g.folded=!expand);saveChatGroups()};
  for(const g of sorted){
    const section=document.createElement('section');
    section.innerHTML='<div class="group-bar group-row"><button type="button" class="group-name" aria-expanded="'+!g.folded+'" title="'+esc(g.name)+'"><span aria-hidden="true">'+(g.folded?'▸':'▾')+'</span> '+esc(g.name)+(g.pinned?' · 置顶':'')+'</button><button type="button" data-group-chat title="组内新建对话" aria-label="组内新建对话">＋</button><button type="button" data-group-menu title="分组操作" aria-label="分组操作">···</button></div>';
    section.querySelector('.group-name').onclick=()=>{g.folded=!g.folded;saveChatGroups()};
    const more=section.querySelector('[data-group-menu]');
    more.onclick=()=>groupOptions(more,g);
    section.querySelector('[data-group-chat]').onclick=()=>{
      newChat();
      SESSIONS.unshift({id:S.sid,title:'新对话',groupDraft:true,at:nowStamp(),pid:null});
      assignChatGroup(S.sid,g);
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
