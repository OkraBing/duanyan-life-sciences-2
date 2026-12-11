/* Dynamic route fragments, file previews and dialogs use the same control renderers. */
(function(){
  const selector='select:not([data-dressed]),input:is([type=date],[type=time]):not([data-temporal])';
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  function enhance(root){
    if(!root.querySelector(selector))return;
    dressSelects(root);
    root.querySelectorAll('input:is([type=date],[type=time]):not([data-temporal])').forEach(input=>{
      const label=input.getAttribute('aria-label')||input.labels?.[0]?.textContent.trim()||(input.type==='date'?'日期':'时间');
      const trigger=document.createElement('button');
      input.dataset.temporal='1';input.classList.add('sel-raw');input.tabIndex=-1;
      trigger.type='button';trigger.className='ui-temporal-trigger';
      trigger.setAttribute('aria-haspopup','dialog');
      input.before(trigger);
      const paint=()=>{
        trigger.textContent=input.value||(input.type==='date'?'选择日期':'选择时间');
        trigger.setAttribute('aria-label',label+' '+trigger.textContent);
        trigger.disabled=input.disabled||input.readOnly;
      };
      paint();input.addEventListener('change',paint);
      input.form?.addEventListener('reset',()=>queueMicrotask(paint));
      trigger.onclick=()=>openPicker(input,trigger,label);
    });
  }
  let opened=null;
  function openPicker(input,trigger,label){
    opened?.hidePopover();
    const box=document.createElement('div');box.className='ui-temporal-popup';box.popover='auto';
    box.setAttribute('role','dialog');box.setAttribute('aria-label',label);
    (trigger.closest('dialog[open]')||document.body).append(box);
    opened=box;trigger.setAttribute('aria-expanded','true');
    box.addEventListener('toggle',e=>{if(e.newState==='closed'){box.remove();trigger.setAttribute('aria-expanded','false');if(opened===box)opened=null;}});
    function pick(value){
      input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));box.hidePopover();trigger.focus();
    }
    function button(text,action,parent){
      const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;parent.append(b);return b;
    }
    if(input.type==='date'){
      let month=new Date((input.value||input.min||iso(new Date()))+'T12:00:00');month.setDate(1);
      function calendar(){
        box.replaceChildren();const head=document.createElement('header');box.append(head);
        const shift=n=>{month.setMonth(month.getMonth()+n);calendar();headFocus(n)};
        const prev=button('‹',()=>shift(-1),head);prev.setAttribute('aria-label','上个月');
        const title=document.createElement('strong');title.textContent=month.getFullYear()+' 年 '+(month.getMonth()+1)+' 月';head.append(title);
        button('›',()=>shift(1),head).setAttribute('aria-label','下个月');
        const grid=document.createElement('div');grid.className='ui-calendar';box.append(grid);
        for(const day of '一二三四五六日'){const span=document.createElement('span');span.textContent=day;grid.append(span);}
        const first=(month.getDay()+6)%7, days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
        for(let i=1;i<=days;i++){
          const value=iso(new Date(month.getFullYear(),month.getMonth(),i));
          const b=button(String(i),()=>pick(value),grid);
          if(i===1)b.style.gridColumnStart=String(first+1);
          b.setAttribute('aria-label',value);b.setAttribute('aria-pressed',String(value===input.value));
          b.disabled=Boolean(input.min&&value<input.min||input.max&&value>input.max);
        }
        if(!input.required)button('清除日期',()=>pick(''),box);
      }
      const headFocus=n=>box.querySelector(n<0?'header button:first-child':'header button:last-child')?.focus();
      calendar();
    }else{
      let [hour,minute]=(input.value||'09:00').split(':').map(Number);
      const fields=document.createElement('div');fields.className='ui-clock';box.append(fields);
      function column(title,count,step,current,change){
        const group=document.createElement('section');fields.append(group);
        const heading=document.createElement('strong');heading.textContent=title;group.append(heading);
        const list=document.createElement('div');group.append(list);
        for(let i=0;i<count;i++){if(i%step&&i!==current)continue;
          const b=button(pad(i),()=>{list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');change(i)},list);
          b.setAttribute('aria-pressed',String(i===current));b.setAttribute('aria-label',i+title);
        }
      }
      column('时',24,1,hour,v=>{hour=v});
      column('分',60,Math.max(1,Math.floor((Number(input.step)||60)/60)),minute,v=>{minute=v});
      button('确定',()=>pick(pad(hour)+':'+pad(minute)),box).className='ui-clock-apply';
    }
    box.showPopover();
    const rect=trigger.getBoundingClientRect(),gap=4;
    box.style.left=Math.max(8,Math.min(rect.left,innerWidth-box.offsetWidth-8))+'px';
    box.style.top=Math.max(8,rect.bottom+gap+box.offsetHeight<=innerHeight?rect.bottom+gap:rect.top-box.offsetHeight-gap)+'px';
    box.querySelectorAll('.ui-clock [aria-pressed=true]').forEach(b=>b.parentElement.scrollTop=Math.max(0,b.offsetTop-b.parentElement.offsetTop-48));
    (box.querySelector('[aria-pressed=true]:not(:disabled)')||box.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
  }
  const observer=new MutationObserver(changes=>{
    const roots=new Set();
    for(const change of changes){
      const el=change.target;
      if(change.type==='attributes'){
        if(el.matches('select[data-dressed],input[data-temporal]')&&el.previousElementSibling?.matches('.ctl-dd,.ui-temporal-trigger'))el.previousElementSibling.disabled=el.disabled||Boolean(el.readOnly);
        continue;
      }
      for(const node of change.addedNodes){
        if(node.nodeType!==1||!node.isConnected)continue;
        if(node.matches(selector))roots.add(node.parentElement);
        else if(node.querySelector(selector))roots.add(node);
      }
    }
    roots.forEach(enhance);
  });
  enhance(document);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','readonly']});
})();

function confirmRemoval(message,onConfirm){
  modal('确认删除','<p>'+esc(message)+'</p>','删除',onConfirm);
  const ok=document.querySelector('#dlg [value=ok]');
  if(ok){ok.classList.remove('btn-pri');ok.classList.add('btn-danger');}
  document.querySelector('#dlg button[value=cancel]')?.focus();
}
function showCopyLink(url){
  modal('复制链接','<input class="input" aria-label="链接" readonly value="'+esc(url)+'">','完成');
  document.querySelector('#dlg input')?.select();
}
