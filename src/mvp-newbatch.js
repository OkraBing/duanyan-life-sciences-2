/* 新建批量任务：四步

   批量任务的本质是「一个工具 × 一批条目」，所以第一步必须是选工具——
   条目长什么样完全由工具决定，模板的列也是按工具生成的，
   一张通用表装不下 ΔΔG 预测的「编号, 突变, 序列」和暗病毒的「SRA 号, 宿主」。

   上传不是唯一入口：暗病毒单样本 6-8 GB，上传这条路走不通，
   它的条目是 SRA 号，端砚按号去取。所以条目来源给了三条路。

   校验要说清第几行第几列不对，不能让人提交完才发现。
   这一版没有后端，所以「上传」是把文件读进来数行数，不发出去，弹窗里写明了。 */

const NB={open:false,step:0,tool:'',name:'',src:'have',file:null,rows:0,bad:[],picked:0};
const NB_STEPS=['选工具','命名','给条目','确认'];

/* 模板的列按工具生成 */
const NB_COLS={
 ddg:['编号','突变','序列（可选）'],
 fold:['编号','序列'],
 homo:['编号','序列'],
 parse:['编号','序列'],
 design:['编号','结构文件'],
 recheck:['编号','设计序列'],
 engineer:['野生型编号','序列','目标指标'],
 lit:['问题'],
};
function nbCols(k){return NB_COLS[k]||['编号','内容']}
function nbTool(){return agentBy(NB.tool)}
function nbHaveSay(){
 const t=nbTool();if(!t)return '';
 if(t.expert==='protein')return '候选库里测过和没测过的变体、上一轮的排序结果';
 if(t.expert==='*')return '上一轮的结论、对话里引用过的材料';
 return '这个方向的数据集';
}
function nbCanNext(){
 if(NB.step===0)return !!NB.tool;
 if(NB.step===1)return !!NB.name.trim();
 if(NB.step===2)return NB.src==='have'?NB.picked>0:(NB.src==='upload'?NB.rows>0:true);
 return true;
}
function nbCount(){
 return NB.src==='have'?NB.picked:NB.rows;
}

function nbBody(){
 const t=nbTool();
 if(NB.step===0){
  const gs=mvtGroups();
  return '<div class="nb-tools">'+gs.map(g=>
   '<div class="nb-g"><p class="nb-gt">'+esc(g.n)+'</p>'
   +g.items.map(a=>'<button type="button" class="nb-tool'+(NB.tool===a.k?' on':'')+'"'
     +' data-nbtool="'+esc(a.k)+'" aria-pressed="'+(NB.tool===a.k)+'">'
     +'<b>'+esc(a.n)+'</b><small>'+esc(a.kind==='agent'?'agent · 多步':a.outs)+'</small>'
     +'</button>').join('')+'</div>').join('')+'</div>';
 }
 if(NB.step===1){
  return '<label class="nb-f"><span>任务名称</span>'
   +'<input class="input" id="nb-name" value="'+esc(NB.name)+'"></label>'
   +'<p class="nb-hint">默认用工具名加日期，改成你认得出的那个。</p>';
 }
 if(NB.step===2){
  const cols=nbCols(NB.tool);
  const row=(k,n,sub,extra)=>'<button type="button" class="nb-src'+(NB.src===k?' on':'')+'"'
    +' data-nbsrc="'+k+'" aria-pressed="'+(NB.src===k)+'">'
    +'<span class="nb-r"></span>'
    +'<span class="nb-src-t"><b>'+esc(n)+'</b><small>'+esc(sub)+'</small></span>'
    +(extra||'')+'</button>';
  return '<p class="nb-lab">条目来源</p>'
   +row('have','从端砚已有的选',nbHaveSay())
   +(NB.src==='have'?'<div class="nb-sub">'
     +'<label class="nb-inline"><span>选多少条</span>'
     +'<input class="input num" id="nb-pick" value="'+(NB.picked||'')+'" placeholder="例如 240"></label>'
     +'<p class="nb-hint">候选库尚未接通，先填个数。真接上之后这里是一张可勾选的表。</p>'
     +'</div>':'')
   +row('tpl','下载模板','按「'+esc((t||{}).n||'')+'」生成的列：'+cols.join(', '),
     '<span class="nb-fmt">'+['json','csv','xlsx'].map(x=>
       '<span class="rs-tag" data-nbfmt="'+x+'">'+x+'</span>').join('')+'</span>')
   +row('upload','上传任务文件','把填好的模板传回来')
   +(NB.src==='upload'?'<div class="nb-drop">'
     +'<input type="file" id="nb-file" accept=".csv,.tsv,.json,.txt" hidden>'
     +(NB.file
       ? '<p class="nb-file"><b>'+esc(NB.file.n)+'</b> <span class="mut2">'+esc(NB.file.s)+'</span></p>'
         +'<p class="nb-chk">'+(NB.bad.length
            ? '读到 <b class="num">'+NB.rows+'</b> 行 · <b class="num">'+NB.bad.length
              +'</b> 行缺少「'+esc(cols[1]||cols[0])+'」列（第 '
              +NB.bad.slice(0,3).map(x=>'<b class="num">'+x+'</b>').join('、')+' 行'
              +(NB.bad.length>3?' 等':'')+'）'
            : '读到 <b class="num">'+NB.rows+'</b> 行，没有发现缺列')+'</p>'
       : '<button class="btn" type="button" data-nbpick>选择文件</button>'
         +'<p class="nb-hint">只在这台电脑上读一遍行数和列，不会传出去。</p>')
     +'</div>':'');
 }
 const t2=nbTool()||{};
 return '<dl class="mv-meta nb-sum">'
  +'<dt>工具</dt><dd>'+esc(t2.n||'')+'<span class="chip c-mut" style="margin-left:6px">未接入</span></dd>'
  +'<dt>名称</dt><dd>'+esc(NB.name)+'</dd>'
  +'<dt>条目</dt><dd class="num">'+nbCount()+' 条'
   +(NB.src==='have'?'（从端砚已有的选）':NB.src==='upload'?'（上传文件）':'')+'</dd>'
  +'<dt>预计</dt><dd>工具未接入，提交后会一直排队</dd>'
  +'</dl>'
  +'<p class="nb-hint">提交之后它会出现在批量任务列表里，状态「排队中」。</p>';
}

function nbRender(){
 const d=document.getElementById('nbdlg');if(!d)return;
 d.querySelector('.nb-steps').innerHTML=NB_STEPS.map((n,i)=>
  '<span class="nb-step'+(i===NB.step?' on':'')+(i<NB.step?' done':'')+'">'
  +'<i></i>'+esc(n)+'</span>').join('');
 d.querySelector('.nb-body').innerHTML=nbBody();
 d.querySelector('[data-nbnext]').disabled=!nbCanNext();
 d.querySelector('[data-nbnext]').textContent=NB.step===3?'提交':'下一步';
 d.querySelector('[data-nbback]').hidden=NB.step===0;
 nbBind(d);
}

function nbBind(d){
 const q=(s,f)=>d.querySelectorAll(s).forEach(f);
 q('[data-nbtool]',b=>b.onclick=()=>{
   NB.tool=b.dataset.nbtool;
   const t=nbTool();
   const dd=new Date();
   NB.name=(t?t.n:'批量任务')+' · '+(dd.getMonth()+1)+'-'+String(dd.getDate()).padStart(2,'0');
   nbRender()});
 q('[data-nbsrc]',b=>b.onclick=()=>{NB.src=b.dataset.nbsrc;nbRender()});
 q('[data-nbfmt]',b=>b.onclick=ev=>{ev.stopPropagation();nbTemplate(b.dataset.nbfmt)});
 const nm=d.querySelector('#nb-name');
 if(nm)nm.oninput=()=>{NB.name=nm.value;
   d.querySelector('[data-nbnext]').disabled=!nbCanNext()};
 const pk=d.querySelector('#nb-pick');
 if(pk)pk.oninput=()=>{NB.picked=Math.max(0,parseInt(pk.value,10)||0);
   d.querySelector('[data-nbnext]').disabled=!nbCanNext()};
 q('[data-nbpick]',b=>b.onclick=()=>d.querySelector('#nb-file').click());
 const fi=d.querySelector('#nb-file');
 if(fi)fi.onchange=()=>{
   const f=fi.files&&fi.files[0];if(!f)return;
   const rd=new FileReader();
   rd.onload=()=>{
     const lines=String(rd.result||'').split(/\r?\n/).filter(x=>x.trim());
     const head=lines.length?lines[0]:'';
     const sep=head.indexOf('\t')>=0?'\t':',';
     const want=head.split(sep).length;
     const bad=[];
     lines.slice(1).forEach((ln,i)=>{if(ln.split(sep).length<want)bad.push(i+2)});
     NB.rows=Math.max(0,lines.length-1);NB.bad=bad;
     NB.file={n:f.name,s:(f.size>=1048576?(f.size/1048576).toFixed(1)+' MB':Math.round(f.size/1024)+' KB')};
     nbRender();
   };
   rd.readAsText(f.slice(0,2*1024*1024));
 };
}
/* 模板按工具的列生成，在本地下载，不经过任何服务 */
function nbTemplate(fmt){
 const cols=nbCols(NB.tool), t=nbTool();
 const base=(t?t.n:'batch')+'-模板';
 let text='',mime='text/plain';
 if(fmt==='json'){text=JSON.stringify([Object.fromEntries(cols.map(c=>[c,'']))],null,1);mime='application/json'}
 else{text=cols.join(',')+'\n';mime='text/csv'}
 const blob=new Blob([text],{type:mime+';charset=utf-8'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=base+'.'+(fmt==='xlsx'?'csv':fmt);
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 if(fmt==='xlsx')toast('给的是 csv：Excel 能直接打开，省掉一个依赖');
 else toast('模板已下载');
}
function nbSubmit(){
 const t=nbTool();if(!t)return;
 const n=nbCount();
 MV_BATCH.unshift({
  id:'nb'+Date.now(), n:NB.name.trim()||t.n, k:(t.expert==='*'?'protein':t.expert),
  st:'queued', tool:t.n, all:n, done:0, fail:0,
  at:'刚刚', from:NB.from||'新建批量任务',
  note:'工具未接入，该批次将一直排队'
 });
 selectTaskTab('批量任务');
 nbClose();go('batchjobs');
 toast('已提交：'+n+' 条，排队中');
}
function nbClose(){
 const d=document.getElementById('nbdlg');
 if(d){try{d.close()}catch(e){}d.remove()}
 NB.open=false;
}
/* pre: 从对话里带过来的——哪个工具、这一批叫什么、来自哪句话。
   带了工具就直接跳到第二步：选工具这一步已经由那句话替他做了。 */
function nbOpen(pre){
 Object.assign(NB,{open:true,step:0,tool:'',name:'',src:'have',file:null,rows:0,bad:[],picked:0,from:''});
 if(pre&&pre.tool){
  NB.tool=pre.tool;NB.from=pre.from||'';
  const t=nbTool(), d=new Date();
  NB.name=pre.name||((t?t.n:'批量任务')+' · '+(d.getMonth()+1)+'-'+String(d.getDate()).padStart(2,'0'));
  NB.step=1;
 }
 const d=document.createElement('dialog');
 d.id='nbdlg';d.className='dlg nb';
 d.innerHTML='<div class="nb-w">'
  +'<div class="nb-hd"><strong>新建批量任务</strong>'
   +'<button class="nb-x" type="button" data-nbclose aria-label="关闭">✕</button></div>'
  +'<div class="nb-steps"></div>'
  +'<div class="nb-body"></div>'
  +'<div class="nb-ft"><button class="lnk" type="button" data-nbback>上一步</button>'
   +'<span class="grow"></span>'
   +'<button class="lnk" type="button" data-nbclose>取消</button>'
   +'<button class="btn btn-pri" type="button" data-nbnext>下一步</button></div>'
  +'</div>';
 document.body.appendChild(d);
 d.querySelectorAll('[data-nbclose]').forEach(b=>b.onclick=nbClose);
 d.querySelector('[data-nbback]').onclick=()=>{if(NB.step>0){NB.step--;nbRender()}};
 d.querySelector('[data-nbnext]').onclick=()=>{
   if(!nbCanNext())return;
   if(NB.step<3){NB.step++;nbRender()}else nbSubmit();
 };
 d.addEventListener('close',()=>{d.remove();NB.open=false});
 d.showModal();
 nbRender();
}
