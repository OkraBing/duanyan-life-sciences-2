/* 与全部对话共用 SESSIONS / CONV，搜索只刷新列表，不重建正在编辑的正文。 */
const historyUpdates=LS.get('chat_unread_v1',{'example-weekly-literature':true,'example-completed-fasta':true,'example-virtual-cell-drug':true});
function setHistoryUpdate(id,unread){
  if(unread)historyUpdates[id]=true;
  else delete historyUpdates[id];
  LS.set('chat_unread_v1',historyUpdates);
}
function researchHistoryList(){
  const host=document.querySelector('.history-list');if(!host)return;
  const scroll=host.scrollTop;
  const sessions=SESSIONS.filter(x=>!x.arch);
  const today=nowStamp().slice(0,10), yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
  const yd=[yesterday.getFullYear(),String(yesterday.getMonth()+1).padStart(2,'0'),String(yesterday.getDate()).padStart(2,'0')].join('-');
  /* 时间戳两种来源：示例是「今天 10:12」「11-11 16:40」，新建的是「2026-11-24 11:42」。
     统一成可比较的键再排序，显示时今天/昨天只给时分，更早给月-日 时:分。 */
  const key=x=>{const at=String(x.at||'');if(at.startsWith('今天'))return today+' '+at.slice(2).trim();if(at.startsWith('昨天'))return yd+' '+at.slice(2).trim();if(/^\d{4}-/.test(at))return at;if(/^\d{2}-\d{2}/.test(at))return today.slice(0,5)+at;return at;};
  const when=x=>{const k=key(x);if(k.startsWith(today))return '今天 '+k.slice(11,16);if(k.startsWith(yd))return '昨天 '+k.slice(11,16);return k.slice(5,16);};
  const group=x=>x.pin?'置顶':key(x).startsWith(today)?'今天':key(x).startsWith(yd)?'昨天':'更早';
  const sections=window.DY_MVP?['']:['置顶','今天','昨天','更早'];
  host.innerHTML=sections.map(g=>{
    const rows=sessions.filter(x=>!g||group(x)===g).sort((a,b)=>key(b).localeCompare(key(a))||(b.activity||0)-(a.activity||0));
    return rows.length?(g?`<h3 class="history-group">${g}</h3>`:'')+rows.map(x=>{
      const projectName=window.DY_MVP?'':(DB.projects.find(p=>p.id===x.pid)?.name||'未关联课题');
      const title=esc(x.title||'未命名对话');
      const meta=window.DY_MVP?'':`<span class="history-meta"><span class="history-meta-name">${esc(projectName)}</span><span class="history-meta-at">${esc(when(x))}</span></span>`;
      return `<div class="history-item${S.sid===x.id?' is-current':''}"><button type="button" class="history-open" data-history-open="${esc(x.id)}" ${S.sid===x.id?'aria-current="page"':''} ${window.DY_MVP?'':`title="${title}"`}><span class="history-title">${title}</span>${historyUpdates[x.id]?'<span class="history-update-dot" role="img" aria-label="有更新" title="有更新"></span>':''}${meta}</button><time class="thread-time" title="${esc(x.at||'')}">${esc(when(x))}</time><button type="button" class="history-more" data-history-more="${esc(x.id)}" aria-label="更多：${title}">···</button></div>`;
    }).join(''):'';
  }).join('')||`<p class="history-empty">暂无历史对话，发送问题后会自动保存在这里。</p>`;
  host.scrollTop=scroll;
  bindHistoryRows(host);
}
function bindHistoryRows(host){
  host.querySelectorAll('[data-history-open]').forEach(b=>b.onclick=()=>{
    const x=SESSIONS.find(x=>x.id===b.dataset.historyOpen);if(x)openSession(x);
  });
  host.querySelectorAll('[data-history-more]').forEach(b=>b.onclick=()=>sessMenu(b,b.dataset.historyMore));
}
function paintResearchHistory(){
  let panel=document.getElementById('chatHistory');
  if(!window.DY_MVP && S.route!=='chat'){if(panel)panel.hidden=true;return}
  const messages=convOf(),id=S.sid||'new';
  if(window.DY_MVP && S.route==='chat'){
    const draft=SESSIONS.find(s=>s.id===id && s.groupDraft);
    const first=draft && messages.find(m=>m.role==='me' && m.text);
    if(first){draft.title=first.text.slice(0,40);delete draft.groupDraft;keepSoon()}
  }
  if(S.route==='chat'&&messages.length&&!SESSIONS.some(x=>x.id===id)){
    const first=(messages.find(m=>m.role==='me')||{}).text||'未命名对话';
    SESSIONS.unshift({id,title:first.slice(0,40),pid:S.bind||null,at:nowStamp(),q:null});
  }
  if(window.DY_MVP){
    mvSeedDemo();
    let history=document.getElementById('mvSidebarHistory');
    if(!history){
      history=document.createElement('section');history.id='mvSidebarHistory';
      history.className='nav-group';
      history.innerHTML='<div class="chat-history-head"><span class="lbl">最近</span><button type="button" class="history-search-trigger" aria-label="搜索对话">'+SEARCH_IC+'</button></div><div class="history-list"></div>';
      document.getElementById('navScroll').append(history);
      history.querySelector('button').onclick=openHistorySearch;
      const groups=document.createElement('div');
      groups.id='chatGroups';
      history.prepend(groups);
      const pinned=document.createElement('section');
      pinned.id='chatPinned';history.prepend(pinned);
    }
    researchHistoryList();return;
  }
  if(!panel){
    panel=document.createElement('aside');panel.id='chatHistory';panel.className='chat-history';panel.setAttribute('aria-label','历史对话');
    panel.innerHTML=`<div class="chat-history-head"><strong>科研对话</strong><span class="chat-history-head-tools"><button type="button" class="history-search-trigger" aria-label="搜索对话" aria-haspopup="dialog">${SEARCH_IC}</button><button type="button" class="history-collapse" aria-label="收起对话列表" aria-expanded="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></span></div><button type="button" class="btn history-new">＋ 新建对话</button><button type="button" class="btn history-new-mini" aria-label="新建对话">＋</button><div class="history-list" id="historyBody"></div><div class="history-foot">对话保存在当前浏览器</div>`;
    document.getElementById('main').prepend(panel);
    panel.querySelector('.history-new').onclick=()=>newChat();
    panel.querySelector('.history-new-mini').onclick=()=>newChat();
    panel.querySelector('.history-search-trigger').onclick=()=>openHistorySearch();
    /* 收起/展开：收起后只留一条窄栏（展开、新建），状态记在本机 */
    const collapseBtn=panel.querySelector('.history-collapse');
    const applyCollapsed=()=>{const c=!!LS.get('chat_hist_collapsed');panel.classList.toggle('is-collapsed',c);collapseBtn.setAttribute('aria-expanded',String(!c));collapseBtn.setAttribute('aria-label',c?'展开对话列表':'收起对话列表');};
    collapseBtn.onclick=()=>{LS.set('chat_hist_collapsed',LS.get('chat_hist_collapsed')?0:1);applyCollapsed();};
    applyCollapsed();
  }
  panel.hidden=false;
  researchHistoryList();
}


/* 搜索在独立弹层完成，输入时不改变侧栏范围或正在编辑的对话。 */
function openHistorySearch(){
  let dialog=document.getElementById('historySearchDialog');
  if(!dialog){
    dialog=document.createElement('dialog');dialog.id='historySearchDialog';dialog.className='history-search-dialog';
    dialog.setAttribute('aria-labelledby','historySearchTitle');
    dialog.innerHTML=`<div class="history-search-dialog-head"><h2 id="historySearchTitle">搜索对话</h2><button type="button" class="history-search-close" aria-label="关闭搜索">×</button></div><label class="history-search-field">${SEARCH_IC}<span class="sr">搜索对话关键词</span><input type="search" aria-label="搜索对话关键词" placeholder="输入标题、课题或对话内容" autocomplete="off"></label><p class="history-search-count" role="status" aria-live="polite"></p><div class="history-search-results"></div>`;
    document.body.appendChild(dialog);
    dialog.querySelector('.history-search-close').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close()}});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
    dialog.querySelector('input').oninput=()=>paintHistorySearch(dialog);
    dialog.querySelector('input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();dialog.querySelector('[data-history-result]')?.click()}};
  }
  dialog.querySelector('input').value='';paintHistorySearch(dialog);dialog.showModal();dialog.querySelector('input').focus();
}
function paintHistorySearch(dialog){
  const term=dialog.querySelector('input').value.trim().toLowerCase();
  const project=x=>DB.projects.find(p=>p.id===x.pid)?.name||'未关联课题';
  const rows=SESSIONS.filter(x=>!term||[x.title,x.q,project(x),...(CONV[x.id]||[]).map(m=>m.text||'')].join(' ').toLowerCase().includes(term))
    .slice().sort((a,b)=>(!!b.pin-!!a.pin)||String(b.at||'').localeCompare(String(a.at||'')));
  dialog.querySelector('.history-search-count').textContent=term?`找到 ${rows.length} 条对话`:`全部 ${rows.length} 条对话`;
  const results=dialog.querySelector('.history-search-results');results.scrollTop=0;
  results.innerHTML=rows.map(x=>`<button type="button" class="history-search-result" data-history-result="${esc(x.id)}"><span class="history-title">${esc(x.title||'未命名对话')}</span><span class="history-meta">${esc(project(x))} · ${esc(x.at||'')}${x.arch?' · 已归档':''}${x.pin?' · 置顶':''}</span></button>`).join('')||`<p class="history-empty">${term?'没有找到匹配的对话，试试其他关键词。':'暂无历史对话。'}</p>`;
  results.querySelectorAll('[data-history-result]').forEach(b=>b.onclick=()=>{const x=SESSIONS.find(x=>x.id===b.dataset.historyResult);if(!x)return;dialog.close();openSession(x)});
}

const replyIcons={
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  up:'<path d="M3 10h4v11H3zM7 11l5-8c2-1 3 1 2 5l-.4 2h5a2 2 0 0 1 2 2.5l-2 7a2 2 0 0 1-2 1.5H7"/>',
  share:'<path d="m14 3 7 6-7 6v-4c-6 0-9 3-11 8 0-8 3-12 11-12z"/>',
  more:'<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>'
};
function userCopyButton(index,session){
  return `<button type="button" class="user-copy" data-user-copy="${index}" data-session="${esc(session)}" aria-label="复制输入" title="复制输入"><svg viewBox="0 0 24 24" aria-hidden="true">${replyIcons.copy}</svg></button>`;
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-user-copy]');
  if(!button)return;
  const message=CONV[button.dataset.session]?.[Number(button.dataset.userCopy)];
  if(message?.role!=='me')return;
  try{
    await navigator.clipboard.writeText(message.text);
    toast('已复制输入');
  }catch{
    toast('复制失败，请检查剪贴板权限');
  }
});
function replyToolbar(message,index){
  const actions=[['copy','复制回复'],['up','有帮助'],['down','没有帮助'],['share','分享回复'],['more','更多操作']];
  return '<div class="reply-actions" role="group" aria-label="回复操作" data-reply-index="'+index+'">'+actions.map(([key,label])=>{
    const vote=key==='up'||key==='down';
    return '<button type="button" data-reply-action="'+key+'" aria-label="'+label+'" title="'+label+'" '+(vote?'aria-pressed="'+(message.feedback===key)+'"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+(key==='down'?'<g transform="rotate(180 12 12)">'+replyIcons.up+'</g>':replyIcons[key])+'</svg></button>';
  }).join('')+'</div>';
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-reply-action]');if(!b)return;
  const bar=b.closest('.reply-actions'),message=convOf()[Number(bar.dataset.replyIndex)];
  if(!message||message.role!=='ai')return;
  const text=bar.closest('.turn-b')?.querySelector('.turn-p')?.innerText||message.text;
  const action=b.dataset.replyAction;
  try{
    if(action==='copy'){await navigator.clipboard.writeText(text);toast('已复制回复');}
    if(action==='up'||action==='down'){
      message.feedback=message.feedback===action?'':action;
      bar.querySelectorAll('[aria-pressed]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.replyAction===message.feedback)));
      keepSoon();
    }
    if(action==='share'){
      window.openThreadShare?.(Number(bar.dataset.replyIndex));
    }
    if(action==='more')menu(b,'<button class="menu-i" data-pick="feedback">提交反馈</button>',choice=>{
      if(choice==='feedback')openReplyFeedback(b,message);
    });
  }catch(error){if(error.name!=='AbortError')toast('操作未完成，请检查浏览器权限后重试');}
});

function saveReplyFeedback(record){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('duanyan-reply-feedback',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('feedback',{autoIncrement:true});
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('feedback','readwrite');
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onabort=()=>{db.close();reject(tx.error);};
      tx.objectStore('feedback').add(record);
    };
  });
}
function openReplyFeedback(opener,message){
  const thread=S.sid||'new',replyIndex=Number(opener.closest('.reply-actions').dataset.replyIndex);
  if(!message.logId){message.logId='LOG-'+crypto.randomUUID();keepSoon();}
  const dialog=document.createElement('dialog');
  dialog.className='rw-dialog reply-feedback';dialog.setAttribute('aria-labelledby','feedback-heading');
  dialog.innerHTML='<form><header><h2 id="feedback-heading">回复反馈</h2><button type="button" class="feedback-close" aria-label="关闭反馈">×</button></header>'+
    '<label class="rw-field">问题描述<textarea autofocus required maxlength="10000" placeholder="这条回复哪里有问题？你期望得到怎样的回答？"></textarea></label>'+
    '<div class="feedback-tools"><button type="button" class="rw-btn feedback-pick">添加截图</button><span class="feedback-count">0 / 6 张</span><small>0 / 10000</small></div>'+
    '<input hidden multiple type="file" accept="image/png,image/jpeg,image/webp,image/gif"><div class="feedback-images"></div>'+
    '<label class="rw-field feedback-log">日志 ID<input type="text" readonly></label><p role="status"></p>'+
    '<footer><button class="rw-btn primary" type="submit" disabled>提交反馈</button></footer></form>';
  document.body.append(dialog);
  const q=s=>dialog.querySelector(s),input=q('input[type=file]'),description=q('textarea'),submit=q('[type=submit]');
  q('.feedback-log input').value=message.logId;
  const files=[];
  function refresh(){
    q('small').textContent=description.value.length+' / 10000';
    q('.feedback-count').textContent=files.length+' / 6 张';
    q('.feedback-pick').disabled=files.length>=6;
    submit.disabled=!description.value.trim();
  }
  description.oninput=refresh;
  q('.feedback-close').onclick=()=>dialog.close();
  q('.feedback-pick').onclick=()=>input.click();
  input.onchange=()=>{
    const list=[...input.files];input.value='';
    if(files.length+list.length>6 || list.some(f=>!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type))){
      q('[role=status]').textContent='最多可添加 6 张 PNG、JPEG、WebP 或 GIF 图片。';return;
    }
    q('[role=status]').textContent='';
    for(const file of list){
      const url=URL.createObjectURL(file),item={file,url};files.push(item);
      const tile=document.createElement('span'),img=document.createElement('img'),remove=document.createElement('button');
      img.src=url;img.alt=file.name;remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','移除 '+file.name);
      remove.onclick=()=>{files.splice(files.indexOf(item),1);URL.revokeObjectURL(url);tile.remove();refresh();};
      tile.append(img,remove);q('.feedback-images').append(tile);
    }
    refresh();
  };
  let saving=false;
  q('form').onsubmit=async e=>{
    e.preventDefault();if(saving||!description.value.trim())return;
    saving=true;q('form').inert=true;
    try{
      await saveReplyFeedback({thread,replyIndex,at:Date.now(),description:description.value.trim(),logId:message.logId,images:files.map(item=>item.file)});
      dialog.close();toast('反馈已保存到本机');
    }catch{q('[role=status]').textContent='本地保存失败，请检查浏览器存储空间后重试。';}
    finally{saving=false;q('form').inert=false;}
  };
  dialog.oncancel=e=>{if(saving)e.preventDefault();};
  dialog.onclose=()=>{files.forEach(item=>URL.revokeObjectURL(item.url));dialog.remove();if(opener.isConnected)opener.focus();};
  dialog.showModal();
}
