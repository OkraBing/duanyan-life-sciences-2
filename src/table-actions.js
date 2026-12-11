/* Enhance action columns in both table renderers, including filtered and paginated rows. */
(()=>{
  const layouts=new WeakMap();
  let openMenu=null;
  function closeMenu(){
    if(!openMenu)return;
    const {menu,more}=openMenu;
    if(menu.isConnected && menu.matches(':popover-open'))menu.hidePopover();
    more.setAttribute('aria-expanded','false');
    openMenu=null;
  }
  function enhanceCell(cell){
    cell.classList.add('table-action-cell');
    if(layouts.has(cell))return;
    let host=cell;
    while(host.children.length===1 && host.firstElementChild.matches('div,span'))host=host.firstElementChild;
    const items=[...host.children];
    if(!items.length||!items.every(el=>el.matches('button,a')))return;
    host.classList.add('row-action-strip');
    // A table cell must keep its table display even when the actions have no wrapper.
    if(host===cell){
      host=document.createElement('div');host.className='row-action-strip';
      cell.classList.remove('row-action-strip');cell.append(host);host.append(...items);
    }
    const more=document.createElement('button');
    more.type='button';more.textContent='…';more.className='row-action-more';more.hidden=true;
    more.setAttribute('aria-label','更多操作');more.setAttribute('aria-expanded','false');
    const menu=document.createElement('div');menu.className='row-action-menu';menu.popover='manual';
    menu.setAttribute('role','group');menu.setAttribute('aria-label','更多操作');
    host.append(more,menu);
    let timer;
    function show(){
      clearTimeout(timer);
      if(openMenu?.menu===menu)return;
      closeMenu();openMenu={menu,more};menu.showPopover();
      more.setAttribute('aria-expanded','true');
      const r=more.getBoundingClientRect();
      menu.style.left=Math.max(4,r.right-menu.offsetWidth)+'px';
      menu.style.top=(r.bottom+menu.offsetHeight<innerHeight-4?r.bottom:Math.max(4,r.top-menu.offsetHeight))+'px';
    }
    function leave(){
      clearTimeout(timer);timer=setTimeout(()=>{
        if(openMenu?.menu===menu&&!menu.matches(':hover,:focus-within')&&!more.matches(':hover'))closeMenu();
      },150);
    }
    more.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
    more.onclick=e=>{e.stopPropagation();show();if(e.detail===0)menu.querySelector(':is(button,a):not(:disabled)')?.focus()};
    more.onpointerleave=menu.onpointerleave=leave;
    menu.onpointerenter=()=>clearTimeout(timer);
    menu.addEventListener('click',()=>queueMicrotask(()=>{if(openMenu?.menu===menu)closeMenu()}));
    layouts.set(cell,{host,items,menu,more});
  }
  function layout(table){
    const head=table.tHead?.rows[0]||table.rows[0];
    if(!head)return;
    const col=[...head.cells].findIndex(th=>th.textContent.trim()==='操作');
    if(col<0)return;
    const cells=Array.from(table.tBodies).flatMap(b=>[...b.rows]).filter(r=>r.cells.length===head.cells.length).map(r=>r.cells[col]);
    const scroll=table.parentElement;
    scroll.classList.add('table-action-scroll');
    table.classList.add('has-row-actions');head.cells[col].classList.add('table-action-cell');
    cells.forEach(enhanceCell);
    const rows=cells.map(c=>layouts.get(c)).filter(Boolean);
    if(!rows.length)return;
    if(openMenu&&table.contains(openMenu.menu))closeMenu();
    let desired=68;
    for(const r of rows){
      for(const item of r.items)if(item.parentElement===r.menu)r.host.insertBefore(item,r.more);
      r.more.hidden=true;
      r.gap=parseFloat(getComputedStyle(r.host).columnGap)||0;
      r.widths=r.items.map(item=>item.getBoundingClientRect().width);
      const style=getComputedStyle(r.host.closest('td'));
      desired=Math.max(desired,r.widths.reduce((a,b)=>a+b,0)+r.gap*(r.items.length-1)+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+2);
    }
    const width=Math.min(Math.ceil(desired),Math.max(94,Math.min(320,Math.round(scroll.clientWidth*.22))));
    table.style.setProperty('--row-action-width',width+'px');
    for(const r of rows){
      const available=r.host.clientWidth;
      if(!available||r.widths.reduce((a,b)=>a+b,0)+r.gap*(r.items.length-1)<=available+1)continue;
      r.more.hidden=false;
      let used=r.more.offsetWidth,full=false;
      r.items.forEach((item,i)=>{
        used+=r.widths[i]+r.gap;
        if(used>available)full=true;
        if(full)r.menu.append(item);
      });
    }
  }
  const pending=new Set(),sizes=new WeakMap(),known=new WeakSet();
  let frame=0;
  function schedule(table){
    pending.add(table);
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const t of pending)if(t.isConnected)layout(t);pending.clear()});
  }
  const resize=new ResizeObserver(entries=>{
    for(const entry of entries){
      const w=entry.contentRect.width,el=entry.target;
      if(sizes.get(el)===w)continue;
      sizes.set(el,w);for(const t of el.children)if(t.matches('table'))schedule(t);
    }
  });
  function inspect(root){
    if(root.nodeType!==1)return;
    for(const el of [root,...root.querySelectorAll('button,a')]){
      if(el.matches('button,a')&&/^(删除|确认删除)$/.test(el.textContent.trim()))el.classList.add('delete-action');
    }
    const tables=root.matches('table')?[root]:[...root.querySelectorAll('table')];
    if(root.matches('thead,tbody,tr,td,th'))tables.push(root.closest('table'));
    for(const t of tables){
      if(!t||![...(t.tHead?.rows[0]||t.rows[0])?.cells||[]].some(c=>c.textContent.trim()==='操作'))continue;
      if(!known.has(t.parentElement)){known.add(t.parentElement);resize.observe(t.parentElement)}
      schedule(t);
    }
  }
  new MutationObserver(changes=>{
    for(const {addedNodes} of changes)for(const node of addedNodes)if(node.isConnected)inspect(node);
    if(openMenu&&!openMenu.more.isConnected)closeMenu();
  }).observe(document.body,{childList:true,subtree:true});
  inspect(document.body);
  document.addEventListener('pointerdown',e=>{if(openMenu&&!openMenu.menu.contains(e.target)&&!openMenu.more.contains(e.target))closeMenu()},true);
  document.addEventListener('focusin',e=>{if(openMenu&&!openMenu.menu.contains(e.target)&&openMenu.more!==e.target)closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&openMenu){const b=openMenu.more;closeMenu();b.focus();e.preventDefault();e.stopPropagation()}},true);
  document.addEventListener('scroll',e=>{if(openMenu&&!openMenu.menu.contains(e.target))closeMenu()},true);
})();
