const fastaSession='example-batch-score';
const fastaFiles=[['作物材料_A.fasta',168],['作物材料_B.fasta',214],['作物材料_C.fasta',136]];
const fastaRubric=[
  {label:'抗病表型匹配度',weight:40,meaning:'材料与目标抗病表型的匹配程度'},
  {label:'参考证据支持度',weight:30,meaning:'参考材料对预测结论的支持程度'},
  {label:'预测一致性',weight:20,meaning:'不同评估窗口的预测结果是否一致'},
  {label:'输入数据质量',weight:10,meaning:'输入序列记录的完整性与可用性'}
];
const fastaExampleScores={
  '作物材料_A.fasta':[85,80,75,90],
  '作物材料_B.fasta':[95,90,88,84],
  '作物材料_C.fasta':[70,78,80,86]
};
function scoreFastaEntry(e){
  const values=fastaExampleScores[e.name];
  if(!values)return;
  e.rubricScores=values.slice();
  e.score=Number((values.reduce((sum,v,i)=>sum+v*fastaRubric[i].weight,0)/100).toFixed(1));
}
function fastaScoreArtifact(r){
  const rows=[['材料',...fastaRubric.map(d=>d.label+'（'+d.weight+'%）'),'加权总分（模拟）']];
  for(const e of [...r.entries].sort((a,b)=>b.score-a.score))rows.push([e.name,...e.rubricScores,e.score]);
  return {id:r.id,file:'作物材料模拟评分.csv',body:'\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')};
}
function fastaRubricView(entries){
  const scored=entries.filter(e=>e.rubricScores);
  if(!scored.length)return '';
  const rows=fastaRubric.map((d,i)=>tr([esc(d.label)+'<small>'+esc(d.meaning)+'</small>',d.weight+'%',...scored.map(e=>e.rubricScores[i])]));
  rows.push(tr(['<strong>加权总分</strong>','100%',...scored.map(e=>'<b>'+e.score+'</b>')]));
  return '<h3>基因序列分析模拟评分细则</h3>'+hint('各项满分 100。总分为各项分数乘以对应权重后相加。维度、权重和分值均为原型演示设定。')+
    table(['评分维度','权重',...scored.map(e=>esc(e.name.replace('作物材料_','材料 ').replace('.fasta','')))],rows);
}
const fastaQuestion='请比较这三个 FASTA 文件中作物材料的抗病效果，按预测得分从高到低排序。';
function makeFastaRun(session,name='作物材料抗病效果评分与排序'){
  const r=record({name,source:'批量执行',session,batch:uid('BATCH'),state:'运行中',scope:'三个 FASTA 文件 · 518 MB · 模拟上传',
    entries:fastaFiles.map(([name,mb])=>({name,mb,version:'v1',status:'等待',records:null}))});
  r.largeFasta=true;r.tool='CENO';return r;
}
function fastaResponse(r){
  return {role:'ai',text:'这三个 FASTA 文件分别为 168、214 和 136 MB。我已把它们放进同一个批量评分任务，开始逐份处理。完成后，三份材料会按模拟得分从高到低排列。你可以在这里看进度，也可以从任务列表打开这个批次。',usedTools:['CENO'],cards:[{t:'reviewRun',run:r.id,id:uid('card')}]};
}
if(!runState.largeFastaExample){
  const s=SESSIONS.find(s=>s.id===fastaSession);
  if(s){
    const history=CONV[s.id]||[],old=history[1]?.cards?.[0]?.run;
    if(getRun(old)?.session===s.id)getRun(old).session='';
    const r=makeFastaRun(s.id);
    s.title='三个大型 FASTA 文件的抗病评分';
    CONV[s.id]=[{role:'me',text:fastaQuestion,fastaFiles:true},fastaResponse(r),...history.slice(2)];
    runState.largeFastaExample=true;save();keepNow();
  }
}
if(!runState.geneSequenceGroup){
  const members=['example-continuation',fastaSession].filter(id=>SESSIONS.some(s=>s.id===id));
  if(members.length){
    const protein=chatGroups.find(g=>g.name==='蛋白质序列研究');
    const index=chatGroups.findIndex(g=>g.name==='基因序列分析');
    const group=index>=0?chatGroups.splice(index,1)[0]:{id:uid('group'),name:'基因序列分析',members:[]};
    for(const g of [...chatGroups,group])g.members=g.members.filter(id=>!members.includes(id));
    group.members.unshift(...members);group.folded=false;group.pinned=protein?.pinned||false;
    chatGroups.splice(protein?chatGroups.indexOf(protein)+1:chatGroups.length,0,group);
    LS.set('chat_groups',chatGroups);runState.geneSequenceGroup=true;save();
  }
}
const beforeFastaUser=userMessageBody;
userMessageBody=m=>m.fastaFiles?'<div class="fasta-uploads">'+fastaFiles.map(([name,mb])=>'<span><b>'+esc(name)+'</b><small>FASTA · '+mb+' MB</small></span>').join('')+'</div>'+esc(m.text):beforeFastaUser(m);
function fastaProgress(r){
  if(r.state!=='运行中')return;
  if(!r.started){r.started=Date.now();save();}
  const done=Math.min(3,Math.floor((Date.now()-r.started)/45000));
  if(count(r,'完成')===done)return;
  r.entries.slice(0,done).forEach((entry)=>{entry.status='完成';scoreFastaEntry(entry);});
  if(done===3){
    r.state='已完成';
    r.artifact=fastaScoreArtifact(r);
  }
  save();
}
for(const r of runs().filter(r=>r.largeFasta)){
  const legacy=r.entries.filter(e=>e.status==='完成'&&!e.rubricScores);
  if(!legacy.length)continue;
  legacy.forEach(scoreFastaEntry);
  if(r.state==='已完成')r.artifact=fastaScoreArtifact(r);
  save();
}
if(!runState.completedFastaExample){
  const id='example-completed-fasta',title='三份作物材料的抗病评分对比';
  const r=makeFastaRun(id,title);r.started=Date.now()-180000;fastaProgress(r);
  const ranked=[...r.entries].sort((a,b)=>b.score-a.score);
  const [first,second,last]=ranked;
  const label=e=>e.name.replace('作物材料_','材料 ').replace('.fasta','');
  const answer='三个文件都跑完了。'+label(first)+' 的模拟得分最高（'+first.score+' 分），比第二名'+label(second)+' 高 '+(first.score-second.score)+' 分，比'+label(last)+' 高 '+(first.score-last.score)+' 分。就这批材料而言，可以先复核'+label(first)+'；实际抗病效果还需要结合表型数据判断。';
  SESSIONS.splice(SESSIONS.findIndex(s=>s.id===fastaSession)+1,0,{id,title,at:nowStamp(),example:true});
  MV_DIR[id]='resist';
  CONV[id]=[{role:'me',text:'请给这三个 FASTA 文件里的作物材料做抗病评分，按得分排序，并告诉我第一名领先多少。',fastaFiles:true},{...fastaResponse(r),text:answer}];
  const group=chatGroups.find(g=>g.members.includes(fastaSession))||chatGroups.find(g=>g.name==='基因序列分析');
  if(group){group.members.splice(group.members.indexOf(fastaSession)+1,0,id);LS.set('chat_groups',chatGroups);}
  runState.completedFastaExample=true;save();keepNow();
}
function fastaTask(r,detail=false){
  fastaProgress(r);
  const done=count(r,'完成'),ranked=done===3;
  const entries=ranked?[...r.entries].sort((a,b)=>b.score-a.score):r.entries;
  return '<section class="rw-run-card fasta-task" data-fasta-task="'+esc(r.id)+'"><header><strong>'+esc(r.name)+'</strong>'+tag(r.state)+'</header>'+
    (ranked?'':'<progress max="3" value="'+done+'" aria-label="已完成文件"></progress>')+hint('已完成 '+done+' / 3 个文件 · 共 518 MB')+
    table(ranked?['排名','文件','加权总分']:['文件','大小','状态'],entries.map((e,i)=>tr(ranked?[i+1,esc(e.name),'<span class="fasta-score"><meter min="0" max="100" value="'+e.score+'" aria-label="模拟得分"></meter><b>'+e.score+'</b></span>']:[esc(e.name),e.mb+' MB',e.status==='完成'?'完成':i===done?'评分中':'等待'])))+
    fastaRubricView(entries)+
    (detail?(r.artifact?btn('下载评分 CSV','download',r.id):''):btn('查看任务','run',r.id,'link'))+'</section>';
}
const previousFastaCard=CARD.reviewRun;
CARD.reviewRun=c=>{const r=getRun(c.run);return r?.largeFasta?fastaTask(r)+'<span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(r.tool)+'</span>':previousFastaCard(c);};
setInterval(()=>{
  for(const r of runs().filter(r=>r.largeFasta&&r.started&&r.state==='运行中')){
    const before=count(r,'完成');fastaProgress(r);
    if(before!==count(r,'完成')&&['chat','tasklist','batchdetail','runview','runnotices'].includes(S.route)&&!document.querySelector('dialog[open]'))render();
  }
},1500);
