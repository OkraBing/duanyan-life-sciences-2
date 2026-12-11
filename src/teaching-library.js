/* A collection entry owns its labels and versions. Run snapshots stay immutable. */
runState.collection ||= {};
function collectionView(){
  const rows=Object.entries(runState.collection);
  return '<section class="rw-panel">'+field('搜索收藏','<input data-library-search placeholder="名称、编号、来源或标签">')+
    '<div data-library-list>'+collectionRows(rows)+'</div></section>';
}
function collectionRows(rows){
  return rows.length?table(['名称','类型','版本','来源','操作'],rows.map(([id,d])=>tr([btn(d.name,'libraryDetail',id,'link'),esc(d.kind),'v'+d.versions.length,esc(d.source),btn('引用','libraryRef',id)]))):hint('暂无匹配的收藏。');
}
function collectTeaching(id){
  const r=getRun(id);
  if(!r?.artifact)return;
  if(!runState.collection[id]){
    const a=r.artifact;
    runState.collection[id]={name:a.file,kind:a.file.endsWith('.md')?'解读报告':a.file.endsWith('.csv')?'评分表':(a.id==='CEN-201'||r.teachingMethod==='extend')?'DNA':'蛋白质',tags:'',source:r.name,run:id,versions:[{...a}]};
    save();
  }
  render();toast('已加入我的数据集');
}
actions.collectResult=collectTeaching;
actions.libraryRef=id=>{
  const d=runState.collection[id];addRef({id,name:d.name,version:'v'+d.versions.length,run:d.run,body:d.versions.at(-1).body});
};
actions.libraryDetail=id=>{
  const d=runState.collection[id],a=d.versions.at(-1);
  const dlg=formDialog(d.name,hint(d.kind+' · v'+d.versions.length+' · '+d.source)+
    '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(a.body)+'</pre>'+
    field('名称','<input required name="name" value="'+esc(d.name)+'">')+
    field('标签','<input name="tags" value="'+esc(d.tags)+'">')+
    field('替换文件并新增版本','<input type="file" data-version-file accept=".txt,.md,.csv,.tsv,.fa,.fasta">')+
    (d.run?btn('来源运行','run',d.run):'')+btn('下载当前版本','libraryDownload',id)+btn('移出集合','libraryRemove',id)+btn('删除记录','libraryDelete',id),'保存',v=>{
      d.name=v.name.trim()||d.name;d.tags=v.tags;save();render();
    });
  dlg.querySelector('[data-version-file]').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    if(f.size>1024*1024){toast('请选择小于 1 MB 的文件');return;}
    d.versions.push({...a,file:f.name,body:await f.text()});save();dlg.close();render();actions.libraryDetail(id);
  };
};
actions.libraryDownload=id=>exportOutput({entries:[],artifact:runState.collection[id].versions.at(-1)});
actions.libraryRemove=id=>{
  document.querySelector('.rw-dialog[open]')?.close();
  const d=runState.collection[id];
  formDialog('移出个人集合',hint(d.name+' · 来源运行 '+(d.run||'无')+'。历史运行保留原输入与结果。'),'确认移出',()=>{delete runState.collection[id];save();render();});
};
document.addEventListener('input',e=>{
  if(!e.target.matches('[data-library-search]'))return;
  const query=e.target.value.trim().toLowerCase();
  document.querySelector('[data-library-list]').innerHTML=collectionRows(Object.entries(runState.collection).filter(([id,d])=>[id,d.name,d.kind,d.tags,d.source].join(' ').toLowerCase().includes(query)));
});
const teachingWindows=[
  {name:'WIN-A',seq:'ACGTTCAGGTCA',score:-1.18},
  {name:'WIN-B',seq:'ACGTACAGGTCA',score:-1.26},
  {name:'WIN-C',seq:'ACGTGCAGGTCA',score:-1.37}
];
const teachingPeptides=[{name:'LNK-A',seq:'GGGGSGGGGSGS'},{name:'LNK-B',seq:'GGSGSGGSGSGS'},{name:'LNK-C',seq:'GG?GSGGGGSGS'}];
const batchLabels={design:'教学连接肽候选设计',protein:'蛋白质组成解读',score:'候选评分',extend:'教学窗口续写'};
function inspectRecords(rows,method){
  const seen=new Set();
  return rows.map(({name,seq},index)=>{
    name=name.trim();
    if(method==='design'){
      const valid=name&&!seen.has(name)&&/12/.test(seq)&&/连接肽/.test(seq);
      seen.add(name);return {name,seq,version:'v1',line:index+1,status:valid?'等待':'输入有误',reason:valid?'':'请提供独立编号及 12 aa 教学连接肽需求'};
    }
    seq=seq.replace(/\s/g,'').toUpperCase();
    const bad=seq.search(method==='protein'?/[^ACDEFGHIKLMNPQRSTVWY]/:/[^ACGTN]/);
    let reason=!name?'缺少编号':seen.has(name)?'编号重复':!seq?'缺少序列':bad>=0?'第 '+(bad+1)+' 位含非法字符 '+seq[bad]:'';
    const sample=teachingWindows.find(w=>w.seq===seq);
    if(!reason&&method!=='protein'&&!sample)reason='此记录没有本地模型结果快照';
    seen.add(name);
    return {name,seq,version:'v1',line:index+1,status:reason?'输入有误':'等待',reason,score:sample?.score};
  });
}
function readSequenceRows(text,idCol=0,seqCol=1){
  const lines=text.trim().split(/\r?\n/).filter(l=>l.trim());
  if(!lines.length)return [];
  if(lines[0].startsWith('>')){
    const rows=[];
    for(const line of lines){if(line.startsWith('>'))rows.push({name:line.slice(1).trim(),seq:''});else rows.at(-1).seq+=line.trim();}
    return rows;
  }
  const sep=lines[0].includes('\t')?'\t':',';
  const cells=line=>{
    const values=[];let value='',quoted=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i];
      if(ch==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
      else if(ch===sep&&!quoted){values.push(value.trim());value='';}
      else value+=ch;
    }
    values.push(value.trim());return values;
  };
  if(/^(id|name|identifier|编号|候选|sample_id|candidate_id)$/i.test(cells(lines[0])[idCol])||/^(seq|sequence|dna|protein|序列)$/i.test(cells(lines[0])[seqCol]))lines.shift();
  return lines.map(l=>{const c=cells(l);return {name:c[idCol]||'',seq:c[seqCol]||''};});
}
function batchProduct(r){
  const good=r.entries.filter(e=>e.status==='完成'),method=r.teachingMethod;
  const file=r.id+((method==='extend'||method==='design')?'.fasta':method==='score'?'.csv':'.md');
  const body=method==='design'?good.map(e=>'>'+e.name+'\nGGGGSGGGGSGS').join('\n'):method==='extend'?good.map(e=>'>'+e.name+'\n'+e.seq+'TACGGTAC').join('\n'):
    method==='score'?['候选,长度(bp),参与评分(bp),平均对数似然',...good.map(e=>[e.name,e.seq.length,e.seq.length-1,e.score].join(','))].join('\n'):
    good.map(e=>'## '+e.name+'\n'+e.seq+' · '+e.seq.length+' aa\n'+[...new Set(e.seq)].map(c=>c+' × '+(e.seq.split(c).length-1)).join('，')).join('\n\n');
  r.artifact={id:r.id,name:r.name,file,body};
}
function makeTeachingBatch(method,rows,thread,finished=false){
  const entries=inspectRecords(rows,method);
  const r=record({name:batchLabels[method],source:'批量执行',batch:uid('BATCH'),session:thread,entries,state:'运行中',scope:'已确认的本地输入快照'});
  r.teachingMethod=method;r.started=Date.now()-(finished?entries.length*1400:0);advanceTeaching(r);return r;
}
function advanceTeaching(r){
  if(r.state!=='运行中')return;
  const n=Math.floor((Date.now()-r.started)/1200);
  r.entries.slice(0,n).forEach(e=>{if(e.status==='等待'){
    if(r.teachingMethod==='score'&&e.name==='WIN-C'&&!r.parent){e.status='失败';e.reason='演示请求超时';}
    else e.status='完成';
  }});
  if(!r.entries.some(e=>e.status==='等待'))r.state=r.entries.some(e=>e.status!=='完成')?'部分成功':'已完成';
  batchProduct(r);
}
function teachingBatchDialog(method='protein',initial='',thread=sid()){
  const sample=method==='design'?[{name:'需求 A',seq:'设计一条 12 aa 的教学连接肽'}]:method==='protein'?teachingPeptides:teachingWindows;
  const raw=initial||sample.map(x=>'>'+x.name+'\n'+x.seq).join('\n');
  const d=formDialog('确认批量分析',field('操作','<select name="method">'+Object.entries(batchLabels).map(([k,v])=>'<option value="'+k+'" '+(k===method?'selected':'')+'>'+v+'</option>').join('')+'</select>')+
    field('上传 FASTA、CSV 或 TSV','<input type="file" data-seq-file accept=".fa,.fasta,.faa,.fna,.csv,.tsv,.txt">')+
    field('输入记录','<textarea required name="records" rows="6">'+esc(raw)+'</textarea>')+
    '<div class="rw-form-row">'+field('编号列（从 1 开始）','<input name="idcol" type="number" min="1" value="1">')+field('序列列','<input name="seqcol" type="number" min="1" value="2">')+'</div><div data-preflight></div>','仅运行有效项',v=>{
      const rows=readSequenceRows(v.records,Number(v.idcol)-1,Number(v.seqcol)-1);
      if(!rows.length)return;
      selectThread(thread);ensureThread(batchLabels[v.method]);const r=makeTeachingBatch(v.method,rows,thread);
      push({role:'me',text:'提交 '+rows.length+' 条记录进行'+r.name});push({role:'ai',text:'已登记输入快照。',cards:[{t:'reviewRun',run:r.id,id:uid('card')}]});save();render();
    });
  const form=d.querySelector('form');
  const update=()=>{
    const v=Object.fromEntries(new FormData(form)),rows=inspectRecords(readSequenceRows(v.records,+v.idcol-1,+v.seqcol-1),v.method);
    const valid=rows.filter(x=>!x.reason).length;
    d.querySelector('[data-preflight]').innerHTML=hint('共 '+rows.length+' 条 · '+valid+' 条有效')+table(['编号','长度','预检'],rows.map(e=>tr([esc(e.name),e.seq.length,esc(e.reason||'有效')])));
    d.querySelector('.primary').disabled=!valid;
  };
  d.querySelector('[data-seq-file]').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>1024*1024){toast('请选择小于 1 MB 的文件');return;}form.elements.records.value=await f.text();update();};
  form.addEventListener('input',update);update();
}
const previousOutputPreview=outputPreview;
outputPreview=function(r,compact){
  if(!r.teachingMethod)return previousOutputPreview(r,compact);
  const all=r.entries.filter(e=>e.status==='完成'),rows=r.scoreOrder?[...all].reverse():all;
  return '<section class="rw-output"><small>本地演示 · '+esc(r.state)+'</small><h3>'+esc(r.name)+'</h3>'+
    table(['样本','输入快照','结果','操作'],r.entries.map(e=>tr([esc(e.name),short(e.seq),esc(e.reason||e.status),e.status==='完成'?btn(runState.collection[r.id+'/'+r.entries.indexOf(e)]?'已加入':'收藏此项','keepRow',r.id+'/'+r.entries.indexOf(e)):'—'])))+
    (r.teachingMethod==='score'?btn('切换分数排序','scoreOrder',r.id)+table(['候选','长度','参与评分','平均对数似然'],(r.scoreOrder?rows.sort((a,b)=>a.score-b.score):rows.sort((a,b)=>b.score-a.score)).map(e=>tr([esc(e.name),e.seq.length,e.seq.length-1,e.score])))+hint('分数表示该教学窗口在示例模型下的平均对数似然。'):hint(r.artifact.body))+
    '<footer>'+btn('下载成功结果','download',r.id)+btn('下载问题清单','issues',r.id)+btn(runState.collection[r.id]?'已加入':'加入我的数据集','collectResult',r.id)+
    (r.entries.some(e=>e.status==='失败')?btn('仅重试失败项','sampleRetry',r.id):'')+'</footer></section>';
};
actions.keepRow=id=>{
  const [runId,index]=id.split('/'),r=getRun(runId),e=r.entries[Number(index)];
  if(e.status!=='完成')return;
  const key=runId+'/'+index,a={file:e.name+'.fasta',body:'>'+e.name+'\n'+e.seq+(r.teachingMethod==='extend'?'TACGGTAC':'')};
  runState.collection[key]||={name:e.name,kind:r.teachingMethod==='protein'?'蛋白质':'DNA',source:r.name,run:r.id,tags:'',versions:[a]};
  save();render();toast('已加入我的数据集');
};
actions.issues=id=>{const r=getRun(id);exportOutput({entries:[],artifact:{file:id+'-issues.txt',body:r.entries.filter(e=>e.reason).map(e=>e.name+' · '+e.reason).join('\n')}});};
actions.scoreOrder=id=>{getRun(id).scoreOrder=!getRun(id).scoreOrder;render();};
actions.sampleRetry=id=>{
  const r=getRun(id);for(const e of r.entries)if(e.status==='失败'){r.retryLog||=[];r.retryLog.push({name:e.name,reason:e.reason,at:Date.now()});e.status='完成';e.reason='';e.retried=true;}
  r.state=r.entries.some(e=>e.reason)?'部分成功':'已完成';batchProduct(r);save();render();
};
const oldRetry=actions.retry;actions.retry=id=>getRun(id)?.teachingMethod?actions.sampleRetry(id):oldRetry(id);
const oldCreateBatch=actions.createBatch;actions.createBatch=()=>formDialog('新建批次',field('处理方式','<select name="method"><option value="protein">蛋白质组成解读</option><option value="design">教学连接肽设计</option><option value="score">候选评分</option><option value="extend">教学窗口续写</option><option value="quality">文件质量检查</option></select>'),'选择输入',v=>v.method==='quality'?oldCreateBatch():teachingBatchDialog(v.method));
const previousSend=agentSend;
agentSend=function(){
  const text=(document.querySelector('#ask')?.value||S.ask||'').trim();
  if(text.startsWith('>')||/PRO-B07|CEN-B12|CEN-B13|批量.*(评分|续写|解读)/i.test(text)){
    const method=/B13|续写/i.test(text)?'extend':/B12|评分/i.test(text)?'score':'protein';
    return teachingBatchDialog(method,text.startsWith('>')?text:'');
  }
  return previousSend();
};
if(!runState.batchTeachingHistory){
  for(const [method,rows,titleText,question] of [
    ['score',teachingWindows,'比较三个 DNA 窗口的评分','比较三个教学窗口的评分，并检查失败项。'],
  ]){
    const session='example-batch-'+method;
    SESSIONS.push({id:session,title:titleText,at:nowStamp(),example:true});
    const r=makeTeachingBatch(method,rows,session,true);
    CONV[session]=[{role:'me',text:question},{role:'ai',text:'输入快照、逐条状态与可下载结果如下。',cards:[{t:'reviewRun',id:uid('card'),run:r.id}]}];
  }
  runState.batchTeachingHistory=true;save();keepNow();
}
setInterval(()=>{
  const active=runs().filter(r=>r.teachingMethod&&r.state==='运行中');if(!active.length)return;
  const before=active.map(r=>r.entries.map(e=>e.status).join()).join('|');
  active.forEach(advanceTeaching);
  if(active.map(r=>r.entries.map(e=>e.status).join()).join('|')!==before){save();if(!document.querySelector('dialog[open]'))render();}
},1200);

const proteinSnapshot='MVLSPADKTNVKAAWGKVGAHAGEYGAEALERMFLSFPTTKTYFPHFDLSHGSAQVKGHGKKVADALTNAVAHVDDMPNALSALSDLHAHKLRVDPVNFKLLSHCLLVTLAAHLPAEFTPAVHASLDKFLASVSTVLTSKYR';
const uniprotSource='https://www.uniprot.org/uniprotkb/P69905/entry';
const proteinQuestion='解释这条蛋白质的功能';
const pastedReport=[
  '这条氨基酸序列与 UniProt P69905 的记录完全匹配，对应**人的血红蛋白 α 链（hemoglobin subunit alpha）**。你粘贴的序列共 **142 个氨基酸**，包含起始甲硫氨酸；成熟 α 链通常为 141 个氨基酸。',
  '以下是它的主要功能：',
  '**气体运输**——成人血红蛋白 HbA 由两条 α 链和两条 β 链组成（α₂β₂）。每条 α 链结合一个血红素，其中的铁离子可以可逆地结合氧。这使红细胞能在肺部摄取 O₂，再把它释放到需要氧的组织。',
  '**协同结合**——四个亚基会相互影响。一个血红素结合氧后，整个四聚体更倾向于高亲和力的 R 态，其余位点也更容易结合氧。这种协同性使血红蛋白的氧解离曲线呈 S 形。',
  '**CO₂ 和酸碱缓冲**——血红蛋白的末端氨基可以结合部分 CO₂，蛋白质上的多个残基也能结合 H⁺。在代谢活跃的组织中，较低的 pH 会降低血红蛋白对氧的亲和力，使氧更容易释放，这称为 Bohr 效应。',
  '**临床意义**——HBA1 和 HBA2 编码相同的 α 链。影响这些基因的缺失或其他致病变异可使 α 链合成减少，引起 α-地中海贫血。',
  '如果你想进一步分析，可以把这条序列与 β 链比对，或在血红蛋白结构中查看 α 链与血红素的位置。'
].join('\n\n');
teachingCases.pastedProtein={...teachingCases.hemoglobin,scope:'用户粘贴的氨基酸序列 · 1 条 · '+proteinSnapshot.length+' aa',file:'粘贴序列-功能解读.md',body:pastedReport};
const proteinTool=sceneTools.find(tool=>tool.key==='protein');
if(!runState.proteinCatalogUpdated){
  const retired='example-batch-protein';
  const index=SESSIONS.findIndex(s=>s.id===retired);
  if(index>=0)SESSIONS.splice(index,1);
  delete CONV[retired];delete MV_DIR[retired];delete runState.refs[retired];delete runState.drafts[retired];
  for(const group of chatGroups)group.members=group.members.filter(id=>id!==retired);
  LS.set('chat_groups',chatGroups);
  for(const run of runs())if(run.session===retired)run.session='';
  if(S.sid===retired){S.sid='example-pasted-protein';S.ask='';}
  if(runState.active===retired)runState.active='example-pasted-protein';
  const rename=names=>names.map(name=>name==='蛋白质理解、设计与改造'?proteinTool.name:name);
  for(const messages of Object.values(CONV))for(const m of messages)if(m.usedTools)m.usedTools=rename(m.usedTools);
  if(S.useTools)S.useTools=rename(S.useTools);
  runState.proteinCatalogUpdated=true;save();keepNow();
}
const linkedProteinReport=`根据你贴出的 UniProt 条目，**P69905** 是**人源血红蛋白 α 链（Hemoglobin subunit alpha）**。*HBA1* 和 *HBA2* 都能编码这条链，它是成人血红蛋白（HbA）的组成亚基。

它的核心功能如下：

1. **结合与运输氧气** — 每条 α 链都结合一个血红素（heme）。血红素中心的铁离子能可逆地结合一个氧分子，使红细胞能够在肺部摄取氧，再将氧释放到组织。
2. **组装成血红蛋白四聚体** — 两条 α 链与两条 β 链（UniProt P68871）组装成 α₂β₂ 四聚体。这就是 HbA，也是成人红细胞中含量最丰富的血红蛋白形式。
3. **协同结合氧气** — 一个亚基结合氧气后，整个四聚体的构象随之改变，其余亚基也更容易结合氧。这种协同作用有助于血红蛋白在肺部充分载氧，在氧分压较低的组织中释放氧。
4. **参与二氧化碳运输与酸碱平衡** — 血红蛋白的末端氨基可以结合一部分组织产生的 CO₂。血红蛋白还能结合氢离子，帮助缓冲血液的 pH 变化。

UniProt 收录的完整序列有 **142 个氨基酸**。去掉起始甲硫氨酸后，成熟 α 链有 **141 个氨基酸**。它具有典型的球蛋白折叠（globin fold），血红素位于 E 和 F 螺旋之间的口袋中。下方的序列特征图标出了参与血红素铁配位的组氨酸，三维结构图则显示了 α 链在四聚体中的位置。

如果你想进一步了解，可以继续问我血红素结合位点的作用，或 α 链与 α-地中海贫血的关系。`;
function proteinMarkdown(text){
  const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
  return text.split('\n\n').map(block=>/^1\. /.test(block)
    ?'<ol>'+block.split('\n').map(line=>'<li>'+inline(line.replace(/^\d+\. /,''))+'</li>').join('')+'</ol>'
    :'<p>'+inline(block)+'</p>').join('');
}
for(const messages of Object.values(CONV))for(const m of messages){
  if(m.cards?.some(c=>c.t==='proteinReply'&&c.key==='hemoglobin'))m.text=linkedProteinReport;
}
function proteinReply(key){
  const pasted=key==='pastedProtein';
  return {role:'ai',text:pasted?pastedReport:linkedProteinReport,usedTools:[proteinTool.name],sources:[pasted?'粘贴序列':'UniProt P69905'],cards:[{t:'proteinReply',key,id:uid('card')}]};
}
BARE.proteinReply=true;
CARD.proteinReply=()=>'<hemoglobin-views></hemoglobin-views>';
if(!runState.proteinInputExamples){
  const linkMessages=CONV['example-hemoglobin']||[];
  if(linkMessages[0]?.role==='me')linkMessages[0].text=uniprotSource+'\n'+proteinQuestion;
  const session='example-pasted-protein';
  SESSIONS.splice(1,0,{id:session,title:'从氨基酸序列解读蛋白质功能',at:nowStamp(),example:true});
  MV_DIR[session]='protein';
  CONV[session]=[{role:'me',text:proteinSnapshot+'\n'+proteinQuestion},proteinReply('pastedProtein')];
  runState.proteinInputExamples=true;save();keepNow();
}
const priorConfirmCard=CARD.teachingConfirm;
// Upgrade saved conversations and retain independently collected files.
for(const r of [...runs()]){
  if(r.source!=='对话分析'||r.entries.length!==1)continue;
  const key=r.artifact?.file===teachingCases.pastedProtein.file?'pastedProtein':r.artifact?.file==='P69905.md'?'hemoglobin':'';
  if(!key)continue;
  for(const msg of CONV[r.session]||[]){
    if(msg.cards?.some(c=>c.t==='reviewRun'&&c.run===r.id))Object.assign(msg,proteinReply(key));
    for(const c of msg.cards||[])if(c.t==='teachingConfirm'&&c.id===r.confirmation)c.answered=true;
  }
  for(const item of Object.values(runState.collection))if(item.run===r.id)delete item.run;
  runs().splice(runs().indexOf(r),1);
  save();keepNow();
}
const startWithRun=actions.teachingStart;
actions.teachingStart=id=>{
  const c=convOf().flatMap(m=>m.cards||[]).find(c=>c.id===id);
  if(!['pastedProtein','hemoglobin'].includes(c?.key))return startWithRun(id);
  if(c.answered)return;
  c.answered=true;push(proteinReply(c.key));save();render();
};
CARD.teachingConfirm=c=>{
  if(c.answered)return hint('已完成蛋白质功能解读');
  if(c.key!=='hemoglobin'||runs().some(r=>r.confirmation===c.id))return priorConfirmCard(c);
  const fetched=runState.collection['source-P69905']?.ready;
  return '<section class="rw-run-card"><small>UniProt · 公共条目快照 v1</small><h3>人血红蛋白 α 链</h3>'+hint('P69905 · 1 条 · 142 aa')+'<a href="'+uniprotSource+'" target="_blank" rel="noopener">原始条目</a><details><summary>预览输入</summary><code style="overflow-wrap:anywhere">'+proteinSnapshot+'</code></details>'+btn(runState.collection['source-P69905']?'已收藏':'收藏链接','bookmarkProtein')+btn(fetched?'已获取':'获取到平台','fetchProtein')+(fetched?btn('开始分析','teachingStart',c.id,'primary'):'')+'</section>';
};
function proteinSource(ready){
  const id='source-P69905';
  const d=runState.collection[id]||={name:'人血红蛋白 α 链',kind:'蛋白质',tags:'',source:uniprotSource,versions:[{file:'P69905.url',body:uniprotSource}]};
  if(ready){d.ready=true;d.versions=[{file:'P69905.fasta',body:'>P69905\n'+proteinSnapshot}];}
  save();render();
}
actions.bookmarkProtein=()=>proteinSource(false);actions.fetchProtein=()=>proteinSource(true);
const initialLibraryRef=actions.libraryRef;
actions.libraryRef=id=>{
  if((id==='source-P69905'||id==='J00153')&&!runState.collection[id].ready){toast('请先获取来源快照');return;}
  initialLibraryRef(id);
};
if(runState.windowExamples){
  for(const w of teachingWindows){
    const item=runState.collection[w.name];
    if(item?.source==='基因序列分析（CENO）教学快照' && item.name===w.name && item.tags==='教学窗口' &&
       item.versions?.length===1 && item.versions[0].body==='>'+w.name+'\n'+w.seq){
      delete runState.collection[w.name];
    }
  }
  delete runState.windowExamples;
  save();
}
actions.selectedWindows=()=>{
  const ids=[...document.querySelectorAll('[data-window-id]:checked')].map(x=>x.dataset.windowId);
  if(!ids.length){toast('请先选择 DNA 记录');return;}
  teachingBatchDialog(ids.every(id=>runState.collection[id].kind==='蛋白质')?'protein':'extend',ids.map(id=>runState.collection[id].versions.at(-1).body).join('\n'));
};
const priorRows=collectionRows;
document.addEventListener('change',event=>{
  if(!event.target.matches('[data-window-id]'))return;
  const list=event.target.closest('[data-library-list]');
  if(list)list.querySelector('.favorite-batch-action').hidden=!list.querySelector('[data-window-id]:checked');
});
collectionRows=function(rows){
  if(!rows.length)return priorRows(rows);
  return '<div class="favorite-batch-action" hidden>'+btn('+创建批量任务','selectedWindows','','link')+'</div>'+table(['选择','名称','简介','序列','来源对话','操作'],rows.map(([id,d])=>{
    const file=d.versions.at(-1),sequence=file.body?.startsWith('>')?file.body.split('\n').slice(1).join(''):'';
    const conversation=SESSIONS.find(s=>s.id===(d.session||getRun(d.run)?.session));
    return tr([
    ['DNA','蛋白质','候选表'].includes(d.kind)&&d.versions.at(-1).body.startsWith('>')?'<input type="checkbox" aria-label="选择 '+esc(d.name)+'" data-window-id="'+esc(id)+'">':'',
    btn(d.name,'libraryDetail',id,'link'),esc(d.summary??d.kind)||'—',sequence?'<code class="dataset-sequence" title="'+esc(sequence)+'">'+esc(sequence)+'</code>':'—',
    conversation?'<a href="#chat" data-rw="sourceConversation" data-id="'+esc(conversation.id)+'">'+esc(conversation.title)+'</a>':'—','<span class="favorite-actions">'+btn('引用','libraryRef',id,'link')+btn('编辑','editFavorite',id,'link')+'</span>']);
  }));
};
actions.sourceConversation=id=>selectThread(id);
actions.editFavorite=id=>{
  const item=runState.collection[id];
  if(!item)return;
  formDialog('编辑收藏',field('名称','<input name="name" required pattern=".*\\S.*" value="'+esc(item.name)+'">')+
    field('简介','<textarea name="summary" rows="3">'+esc(item.summary??item.kind)+'</textarea>'),'保存',values=>{
      item.name=values.name.trim();item.summary=values.summary.trim();save();render();
    });
};
actions.datasetSection=key=>{DBT.section=key;render();};
actions.openFileImport=()=>document.querySelector('[data-personal-import]')?.click();
actions.refImported=id=>{
  const file=runState.imports.find(d=>d.id===id);
  if(file)addRef({id,name:file.name,version:'v1',body:file.body});
};
const personalImportJobs=[];
function refreshImportProgress(){
  const body=document.querySelector('[data-desk-imports]');
  if(body)body.innerHTML=deskImportRows();
}
function readPersonalFile(file,job){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onprogress=e=>{job.loaded=e.loaded;refreshImportProgress();};
    reader.onerror=()=>reject(reader.error);
    reader.onload=()=>resolve(reader.result);
    reader.readAsText(file);
  });
}
document.addEventListener('change',async e=>{
  if(!e.target.matches('[data-personal-import]'))return;
  const files=[...e.target.files];e.target.value='';
  if(files.some(f=>f.size>102400||! /\.(txt|csv|tsv|fa|fasta|faa|fna|md)$/i.test(f.name))){toast('请选择 100 KB 以内的文本、表格或 FASTA 文件');return;}
  await Promise.all(files.map(async file=>{
    const job={name:file.name,total:file.size,loaded:0,status:'正在导入'};
    personalImportJobs.unshift(job);refreshImportProgress();
    try{
      const body=await readPersonalFile(file,job);
      (runState.imports??=[]).push({id:uid('file'),name:file.name,body});
      save();job.loaded=file.size;job.status='已完成';
    }catch{job.status='导入失败';}
    refreshImportProgress();
  }));
  if(S.route==='data')render();
});
userMessageBody=m=>{
  if(!m.text?.includes(proteinSnapshot))return esc(m.text);
  const saved=!!runState.collection['pasted-P69905/'+sid()];
  return esc(m.text).replace(proteinSnapshot,'<span class="sequence-bookmark" tabindex="0"><mark>'+proteinSnapshot+'</mark><button type="button" data-rw="savePastedSequence" '+(saved?'disabled':'')+'>'+(saved?'已收藏':'收藏到我的数据集')+'</button></span>');
};
actions.savePastedSequence=()=>{
  const session=sid(),id='pasted-P69905/'+session;
  runState.collection[id]||={name:'人血红蛋白 α 链',summary:'人源血红蛋白 α 亚基 · 142 aa',kind:'蛋白质',source:SESSIONS.find(s=>s.id===session)?.title||'来源对话',session,versions:[{file:'P69905.fasta',body:'>P69905\n'+proteinSnapshot}]};
  save();render();toast('已收藏到我的数据集');
};
const teachingPreviewWithBatch=outputPreview;
outputPreview=function(r,compact){
  let html=teachingPreviewWithBatch(r,compact);
  if(r.artifact?.id==='CEN-201')html+=btn('继续评分','rangeReview',r.id);
  if(r.teachingMethod==='score')html+=btn('比较两次评分','compareSample',r.id)+btn('复核变异','variantSample',r.id);
  return html;
};
actions.rangeReview=id=>{
  const r=getRun(id);
  formDialog('选择评分输入',hint('来源 '+r.id+' · v1')+field('范围','<select name="part"><option>完整序列</option><option>仅新增段</option></select>'),'预览输入',v=>{
    const seq=v.part==='完整序列'?r.artifact.body.split('\n')[1]:'TACGGTAC';
    selectThread(r.session);push({role:'me',text:'使用'+v.part+'继续评分。'});
    push({role:'ai',text:'已引用 '+r.id+' · v1 · '+v.part+' · '+seq.length+' bp。',cards:[{t:'rangeScore',seq,source:r.id,part:v.part,id:uid('range')}]});save();render();
  });
};
CARD.rangeScore=c=>'<section class="rw-run-card"><h3>评分输入</h3>'+short(c.seq)+hint(c.part+' · '+c.seq.length+' bp · 来源 '+c.source)+btn('开始分析','rangeStart',c.id)+'</section>';
actions.rangeStart=id=>{
  const c=convOf().flatMap(m=>m.cards||[]).find(c=>c.id===id);
  const existing=runs().find(r=>r.confirmation===id);if(existing){showRun(existing.id);return;}
  const r=record({name:'教学片段评分',source:'对话分析',session:sid(),state:'已完成',scope:c.source+' · '+c.part,entries:[{name:c.part,seq:c.seq,version:'v1',records:1,status:'完成'}]});
  r.confirmation=id;r.artifact={id:r.id,file:'教学评分.csv',body:'范围,长度,平均对数似然（界面演示值）\n'+c.part+','+c.seq.length+',-1.20'};push({role:'ai',text:'教学评分结果已生成。',cards:[{t:'reviewRun',run:r.id,id:uid('card')}]});save();render();
};
actions.compareSample=id=>formDialog('WIN-A 两次评分',hint('同一输入版本 · 本地教学记录')+table(['上次','本次','差值'],[tr(['−1.18','−1.15','+0.03'])]),'关闭',()=>{});
actions.variantSample=id=>formDialog('WIN-A 变异复核',hint('窗口 v1 · 从 1 开始计数')+field('位置','<input name="pos" type="number" min="1" max="12" required value="5">')+field('参考碱基','<input name="ref" required value="T">')+field('替换碱基','<input name="alt" required value="A">'),'核对',v=>{
  const ref=teachingWindows[0].seq[+v.pos-1];
  const text=ref!==v.ref.toUpperCase()?'坐标不匹配，该位置为 '+ref:+v.pos===5&&v.alt.toUpperCase()==='A'?'参考 −1.18 · 变异 −1.26 · 差值 −0.08。变异窗口在示例模型下评分更低。':'该变异缺少本地评分快照。';
  formDialog('复核结果',hint(text),'关闭',()=>{});
});
function batchUpload(text){
  const method=/WIN-|CEN-/i.test(text)?'score':'protein';
  teachingBatchDialog(method,text);
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='askfile')return;
  const files=[...e.target.files];if(!files.length||!files.every(f=>/\.(?:fa|faa|fna|fasta|csv|tsv)$/i.test(f.name)))return;
  e.stopImmediatePropagation();e.target.value='';
  if(files.reduce((n,f)=>n+f.size,0)>1024*1024){toast('请选择总计小于 1 MB 的输入');return;}
  try{const texts=await Promise.all(files.map(f=>f.text()));batchUpload(texts.join('\n'));}catch{toast('读取失败，请重新选择文件');}
},true);
const inputSend=agentSend;
agentSend=function(){
  const text=(document.querySelector('#ask')?.value||S.ask||'').trim();
  const refs=runState.refs[sid()]||[],ref=refs.at(-1);
  if(ref&&/解读|理解|评分|续写|分析/.test(text)){
    const d=runState.collection[ref.id],snapshot=ref.body||d?.versions.at(-1)?.body;
    if(ref.id==='source-P69905'){acceptMessage(text);teachingConfirm('hemoglobin');return;}
    if(ref.run&&getRun(ref.run)?.artifact?.file==='LNK-01.fasta'){acceptMessage(text);teachingConfirm('interpretation',ref.run);return;}
    if(snapshot?.startsWith('>')){teachingBatchDialog(/续写/.test(text)?'extend':/评分/.test(text)?'score':'protein',snapshot);return;}
  }
  if(/^https?:\/\//i.test(text)&&!text.includes('P69905')&&!text.includes('J00153')){
    acceptMessage(text);push({role:'ai',text:'当前目录没有找到这个链接。原始地址已保留，可改用 P69905 条目或上传 FASTA。'});save();render();return;
  }
  if(/J00153/i.test(text)){
    acceptMessage(text);push({role:'ai',text:'已识别 NCBI 核酸条目 J00153。可保存来源链接；分析输入请使用具体窗口文件。',cards:[{t:'ncbiSource'}]});save();render();return;
  }
  if(/^[ACGTN]+$/i.test(text)){acceptMessage(text);push({role:'ai',text:'需要续写还是评分？',cards:[{t:'choosePurpose',seq:text.toUpperCase()}]});save();render();return;}
  if(/^[ACDEFGHIKLMNPQRSTVWY]{2,}$/i.test(text)){teachingBatchDialog('protein','>输入蛋白\n'+text);return;}
  return inputSend();
};
CARD.choosePurpose=c=>'<section class="rw-run-card">'+short(c.seq)+btn('续写','dnaExtend',c.seq)+btn('评分','dnaScore',c.seq)+'</section>';
actions.dnaExtend=seq=>teachingBatchDialog('extend','>窗口\n'+seq);actions.dnaScore=seq=>teachingBatchDialog('score','>窗口\n'+seq);
actions.saveNcbi=()=>{runState.collection.J00153||={name:'J00153',kind:'DNA',tags:'来源链接',source:'NCBI',versions:[{file:'J00153.url',body:'https://www.ncbi.nlm.nih.gov/nuccore/J00153'}]};save();render();};
document.addEventListener('input',e=>{
  if(!e.target.matches('[data-sample-find]'))return;
  ui.sampleQuery=e.target.value;
  document.querySelector('[data-sample-rows]').innerHTML=itemRows(getRun(ui.run));
});
actions.libraryDelete=id=>{
  const d=runState.collection[id];
  document.querySelector('.rw-dialog[open]')?.close();
  formDialog('删除个人数据记录',hint('将删除「'+d.name+'」的 '+d.versions.length+' 个个人版本。关联运行：'+(d.run||'无')+'。已提交的运行保留原快照。'),'确认删除',()=>{delete runState.collection[id];save();render();});
};
const generalFinish=actions.finish;
actions.finish=id=>{
  const r=getRun(id);if(!r.teachingMethod)return generalFinish(id);
  r.started=Date.now()-(r.entries.length+1)*1200;advanceTeaching(r);save();render();
};
const genericRunDetails=V.runview;
V.runview=()=>{
  const r=getRun(ui.run);
  return genericRunDetails()+(r?.retryLog?.length?page('<h2>失败项重试记录</h2>'+table(['条目','原失败原因','重试时间'],r.retryLog.map(e=>tr([esc(e.name),esc(e.reason),stamp(e.at)])))):'');
};
const fixedNcbi='https://www.ncbi.nlm.nih.gov/nuccore/J00153.1';
const fetchTeachingFasta=async()=>{
  const response=await fetch('https://www.ebi.ac.uk/ena/browser/api/fasta/J00153.1',{signal:AbortSignal.timeout(10000),credentials:'omit'});
  if(!response.ok)throw Error('unavailable');
  const records=readSequenceRows(await response.text());
  if(records.length!==1||!records[0].name.includes('J00153')||!/^[ACGTN]+$/i.test(records[0].seq))throw Error('invalid');
  return records[0].seq.toUpperCase();
};
CARD.ncbiSource=()=>{
  const d=runState.collection.J00153;
  return '<section class="rw-run-card"><small>GenBank · 公共核酸记录</small><h3>J00153.1</h3><a href="'+fixedNcbi+'" target="_blank" rel="noopener">原始条目</a>'+
    hint(d?.ready?'已解析 · '+d.length+' bp · ENA J00153.1':d?.error||'尚未获取序列')+
    btn(d?'已收藏':'收藏链接','saveNcbi')+btn(d?.ready?'查看快照':'获取到平台','fetchNcbi')+'</section>';
};
actions.fetchNcbi=async(id,button)=>{
  const existing=runState.collection.J00153;
  if(existing?.ready&&existing.length){actions.libraryDetail('J00153');return;}
  if(button){button.disabled=true;button.textContent='正在获取…';}
  try{
    const seq=await fetchTeachingFasta();
    runState.collection.J00153={name:'J00153.1',kind:'DNA',source:fixedNcbi,tags:'',ready:true,length:seq.length,versions:[{file:'J00153.1.fasta',body:'>J00153.1\n'+seq}]};
  }catch{
    runState.collection.J00153||={name:'J00153.1',kind:'DNA',source:fixedNcbi,tags:'',versions:[{file:'J00153.url',body:fixedNcbi}]};
    runState.collection.J00153.error='未能获取 ENA 序列。来源链接已保留，可稍后重试或上传 FASTA。';
  }
  save();render();
};
const baseTeachingPreview=outputPreview;
outputPreview=function(r,compact){
  const result=baseTeachingPreview(r,compact);
  if(r.teachingMethod!=='score')return result;
  return result+'<details><summary>选择候选并预览 DNA</summary>'+r.entries.filter(e=>e.status==='完成').map((e,i)=>btn(e.name,'samplePreview',r.id+'/'+r.entries.indexOf(e))).join('')+'</details>';
};
actions.samplePreview=id=>{
  const [run,index]=id.split('/'),e=getRun(run).entries[+index];
  formDialog(e.name,short(e.seq)+hint('输入版本 '+e.version+' · '+e.seq.length+' bp'),'关闭',()=>{});
};
const confirmWithSources=CARD.teachingConfirm;
CARD.teachingConfirm=c=>{
  const html=confirmWithSources(c);
  if(runs().some(r=>r.confirmation===c.id))return html;
  return html.replace('</section>',btn('更换输入','replaceTeaching',c.id)+'</section>');
};
actions.replaceTeaching=id=>{
  const c=convOf().flatMap(m=>m.cards||[]).find(c=>c.id===id);
  if(!c)return;
  teachingBatchDialog(c.key==='continuation'?'extend':c.key==='linker'?'design':'protein','',sid());
};
const routedSend=agentSend;
agentSend=function(){
  const text=(document.querySelector('#ask')?.value||S.ask||'').trim();
  const pasted=text.match(/[ACDEFGHIKLMNPQRSTVWY]{20,}/ig)||[];
  if(pasted.length===1&&pasted[0].toUpperCase()===proteinSnapshot&&/解释|解读|功能/.test(text)){
    acceptMessage(text);push(proteinReply('pastedProtein'));save();render();return;
  }
  if(/批量.*设计|逐条.*设计/.test(text)){teachingBatchDialog('design');return;}
  if(/^(?:请|帮我)?(?:解读|分析|解释)(?:这条)?蛋白质[。？?]?$/.test(text)&&!runState.refs[sid()]?.length){
    acceptMessage(text);push({role:'ai',text:'请补充一个蛋白质编号，或粘贴 FASTA 记录。',cards:[{t:'missingProtein',id:uid('missing')}]});save();render();return;
  }
  return routedSend();
};
CARD.missingProtein=c=>'<section class="rw-run-card">'+field('输入蛋白质','<textarea data-protein-input rows="3" placeholder="P69905 或 FASTA"></textarea>')+btn('预览输入','supplyProtein',c.id)+'</section>';
actions.supplyProtein=(id,b)=>{
  const value=b.closest('section').querySelector('textarea').value.trim();if(!value)return;
  if(/\bP69905\b/i.test(value)){acceptMessage(value);teachingConfirm('hemoglobin');}
  else teachingBatchDialog('protein',value.startsWith('>')?value:'>输入蛋白\n'+value);
};

// Render the answer separately from visual evidence and file actions.
replyBody=m=>{
  const card=m.cards?.length===1&&m.cards[0];
  if(card?.t==='proteinReply')return proteinMarkdown(m.text)+
    (card.key==='hemoglobin'?' <a href="'+uniprotSource+'" target="_blank" rel="noopener" aria-label="查看 UniProt 条目（在新标签页打开 uniprot.org）">查看 UniProt 条目<span aria-hidden="true"> ↗</span></a>':'');
  const r=card?.t==='reviewRun'&&getRun(card.run);
  if(!r||!r.artifact)return m.html||esc(m.text);
  const a=r.artifact;
  if(r.teachingMethod){
    const done=count(r,'完成'),failed=count(r,'失败'),invalid=count(r,'输入有误');
    const parts=['这批有 '+r.entries.length+' 条记录，已完成 '+done+' 条。'];
    if(invalid){const e=r.entries.find(e=>e.status==='输入有误');parts.push(e.name+' '+e.reason+'，已跳过。');}
    if(failed)parts.push(r.entries.filter(e=>e.status==='失败').map(e=>e.name).join('、')+' 未能完成，可以只重试失败项。');
    if(r.teachingMethod==='extend'&&done)parts.push('每条完成的序列都增加了 8 个碱基，下载的 FASTA 会保留原编号。');
    return esc(parts.join(''));
  }
  if(a.file===teachingCases.pastedProtein.file)return a.body.split('\n\n').map(line=>esc(line).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')).join('<br><br>');
  if(a.file==='P69905.md'){
    const intro=a.file==='P69905.md'?'你发来的链接指向 UniProt 的 P69905 条目，对应人血红蛋白 α 链。':'你粘贴的序列有 142 个氨基酸，与本地 UniProt 快照中的 P69905 完全匹配，对应人血红蛋白 α 链。';
    return esc(intro+'它是血红蛋白的一个亚基。α 链上的血红素可以结合氧，和其他亚基一起帮助红细胞把氧从肺运送到身体各处。')+' <a href="'+uniprotSource+'" target="_blank" rel="noopener" aria-label="查看 UniProt 条目（在新标签页打开 uniprot.org）">查看 UniProt 条目<span aria-hidden="true"> ↗</span></a>';
  }
  if(a.file==='LNK-01.fasta')return '按你的要求，教学示例给出的候选 LNK-01 是 <code>GGGGSGGGGSGS</code>。它正好有 12 个残基，由 9 个甘氨酸和 3 个丝氨酸组成。';
  if(a.file==='LNK-01.md')return 'LNK-01 里有 9 个甘氨酸和 3 个丝氨酸，符合你对长度和组成的要求。它在实际蛋白中能否起到预期的连接作用，还需要实验验证。';
  if(a.id==='CEN-201')return '这次教学示例在原有的 12 个碱基后接上了 8 个碱基，得到一条 20 bp 的序列。下方高亮的是新增片段。';
  return esc(m.text);
};
BARE.reviewRun=true;
CARD.reviewRun=c=>{
  const r=getRun(c.run);
  if(!r?.artifact)return runCard(r);
  const a=r.artifact, visual=r.teachingMethod||a.id==='CEN-201'||a.file.endsWith('.csv');
  if(visual)return outputPreview(r)+btn('查看运行','run',r.id,'link');
  const figures=a.file===teachingCases.pastedProtein.file?'<hemoglobin-views></hemoglobin-views>':'';
  return figures+'<div class="conversation-file-actions"><small>本地演示</small>'+btn(a.file.endsWith('.md')?'下载报告':'下载 FASTA','download',r.id,'link')+
    btn(runState.collection[r.id]?'已加入':'加入我的数据集','collectResult',r.id,'link')+
    (a.file==='LNK-01.fasta'?btn('解读此候选','teachingInterpret',r.id,'link'):'')+btn('查看运行','run',r.id,'link')+'</div>';
};
