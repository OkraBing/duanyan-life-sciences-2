/* Delegation also covers controls created by dialogs, menus and new messages. */
(()=>{
  const controls='button,[role="button"],[role="tab"],[role="switch"],[role="menuitem"],input:is([type=button],[type=submit],[type=reset]),summary';
  const tip=document.createElement('div');
  tip.id='control-tooltip';tip.popover='manual';tip.setAttribute('role','tooltip');
  document.body.append(tip);
  let anchor=null,timer;
  const titles=new Map(),svgTitles=new Map();
  function close(){
    clearTimeout(timer);
    if(tip.matches(':popover-open'))tip.hidePopover();
    if(anchor){
      const ids=(anchor.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tip.id);
      if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
    }
    for(const [el,title] of titles)if(el.getAttribute('title')==='')el.setAttribute('title',title);
    for(const [node,label] of svgTitles)if(!node.textContent)node.textContent=label;
    titles.clear();svgTitles.clear();anchor=null;
  }
  function describe(el){
    const refs=(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.textContent).filter(Boolean).join(' ');
    return (el.dataset.tooltip||titles.get(el)||el.getAttribute('aria-label')||refs||el.querySelector('svg title')?.textContent||el.innerText||el.value||'').trim();
  }
  function schedule(e){
    if(e.pointerType==='touch')return;
    const path=e.composedPath().filter(node=>node instanceof Element);
    const el=path.find(node=>node.matches(controls))||path.find(node=>node===anchor||node.matches('[data-tooltip],[title]:not([title=""])')||(node instanceof SVGElement&&node.querySelector(':scope > title')));
    if(!el){close();return}
    if(anchor!==el)close();
    const same=anchor===el;
    anchor=el;
    const label=el.dataset.tooltip||titles.get(el)||el.getAttribute('title')||describe(el);
    let graphicLabel='';
    for(const n of path){
      if(n.getAttribute('title')){titles.set(n,n.getAttribute('title'));n.setAttribute('title','')}
      const svgTitle=n instanceof SVGElement&&n.querySelector(':scope > title');
      if(svgTitle?.textContent){graphicLabel||=svgTitle.textContent;svgTitles.set(svgTitle,svgTitle.textContent);svgTitle.textContent=''}
      if(n===el)break;
    }
    if(same)return;
    // History rows already expose a structured tooltip with the conversation metadata.
    if(el.matches('#mvSidebarHistory [data-history-open]'))return;
    const message=el.matches(controls)?label||graphicLabel:el.dataset.tooltip||titles.get(el)||graphicLabel||label;
    if(!message)return;
    timer=setTimeout(()=>{
      if(!el.isConnected||!el.getClientRects().length)return close();
      tip.textContent=message;tip.showPopover();
      el.setAttribute('aria-describedby',[el.getAttribute('aria-describedby'),tip.id].filter(Boolean).join(' '));
      const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
      tip.style.left=Math.max(6,Math.min(innerWidth-w-6,(r.left+r.right-w)/2))+'px';
      tip.style.top=Math.max(6,r.bottom+h+13<=innerHeight?r.bottom+6:r.top-h-6)+'px';
    },e.type==='focusin'?100:420);
  }
  function leave(e){if(anchor&&!anchor.contains(e.relatedTarget))close()}
  document.addEventListener('pointerover',schedule,true);
  document.addEventListener('focusin',schedule,true);
  document.addEventListener('pointerout',leave,true);
  document.addEventListener('focusout',leave,true);
  document.addEventListener('pointerdown',close,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()},true);
  document.addEventListener('scroll',close,true);
  window.addEventListener('resize',close);
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)close()}).observe(document.body,{childList:true,subtree:true});
})();
