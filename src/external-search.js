/* 外部数据库综合检索。原样取自 v3.6.1 的发布产物——
   那个版本只发了构建好的 docs/，没有 src/，所以这一份是从打包页里
   按 diff 切出来的，逻辑一行没动。

   它做三件事：在数据库页加第三个页签「综合检索」，查 UniProtKB 和 NCBI Gene；
   结果可收藏、下载到文件导入、引用到对话、跳官方详情；
   对话里选了这个工具或说「综合检索 / 外部数据库」时，直接在对话里出结果。

   接口打不通时退回三条内置快照，并在提示里写明「接口暂不可用」。 */

const externalName='外部数据库检索';
const externalPrompt='帮我在外部数据库查找人血红蛋白 α 链及对应的基因。';
function extRecord(source,id,name,species,summary){
  const url=source==='UniProtKB'?'https://www.uniprot.org/uniprotkb/'+encodeURIComponent(id)+'/entry':'https://www.ncbi.nlm.nih.gov/gene/'+encodeURIComponent(id);
  return {source,id,name,species,summary,url,key:source+'/'+id};
}
const extExamples=[
  extRecord('UniProtKB','P69905','Hemoglobin subunit alpha','Homo sapiens','HBA1 · HBA2 · 142 aa'),
  extRecord('NCBI Gene','3039','HBA1','Homo sapiens','hemoglobin subunit alpha 1'),
  extRecord('NCBI Gene','3040','HBA2','Homo sapiens','hemoglobin subunit alpha 2')
];
const extState={query:'',rows:[],notes:[],filter:'全部',pending:false,serial:0};
const extCache=new Map(extExamples.map(r=>[r.key,r]));
const extDownloads=new Set();
sceneTools.push({key:'externaldb',name:externalName,zh:externalName,en:'External Database Search',scene:'',summary:'跨 UniProtKB 和 NCBI Gene 查找蛋白质与基因记录。'});
toolPaths.externaldb=toolPaths.database;
toolDetailContent.externaldb={graphic:['综合检索','UniProtKB','NCBI Gene'],overview:'UniProtKB 提供蛋白质名称、物种和序列；NCBI Gene 提供基因符号、编号及官方条目摘要。支持编号、官方条目链接、英文名称及基因符号。中文血红蛋白示例可直接试用。'};
detailScenarios.externaldb=[detailScene('跨库查找蛋白质与基因','关键词、编号或条目链接','带来源的结果清单',[
  researcher(externalPrompt),agentReply('示例命中一条蛋白质与两条基因记录。可收藏来源、获取数据文件，或将条目链接引用到对话。',['来源','编号','条目'],extExamples.map(r=>[r.source,r.id,r.name]))
])];
function extTerms(raw){
  const protein=raw.match(/uniprot(?:kb)?\/([A-Z0-9]+)(?:[/.?#]|$)/i),gene=raw.match(/ncbi\.nlm\.nih\.gov\/gene\/(\d+)/i);
  if(protein)return protein[1].toUpperCase();
  if(gene)return gene[1];
  const accession=raw.match(/\b(P69905|HBA[12]|3039|3040)\b/i);
  if(accession)return accession[1].toUpperCase();
  if(/血红蛋白|血紅蛋白/.test(raw))return 'human hemoglobin alpha';
  return raw.replace(/^(请|帮我|在|用|通过|外部数据库|综合检索|搜索|检索|查找|查询|一下|\s)+/g,'').replace(/[。？]+$/,'').trim();
}
async function extFetch(url,json=true){
  const r=await fetch(url,{signal:AbortSignal.timeout(7500)});
  if(!r.ok)throw Error(String(r.status));
  return json?r.json():r.text();
}
async function extLookup(source,q){
  if(source==='UniProtKB'){
    const query=q==='human hemoglobin alpha'?'gene_exact:HBA1 AND organism_id:9606 AND reviewed:true':q;
    const data=await extFetch('https://rest.uniprot.org/uniprotkb/search?'+new URLSearchParams({query,format:'json',size:5,fields:'accession,protein_name,gene_names,organism_name,length'}));
    return data.results.map(x=>extRecord(source,x.primaryAccession,x.proteinDescription?.recommendedName?.fullName?.value||x.proteinDescription?.submissionNames?.[0]?.fullName?.value||x.primaryAccession,x.organism?.scientificName||'',[(x.genes||[]).map(g=>g.geneName?.value).filter(Boolean).join(' · '),x.sequence?.length?x.sequence.length+' aa':''].filter(Boolean).join(' · ')));
  }
  const base='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
  const term=q==='human hemoglobin alpha'?'(HBA1[Gene Name] OR HBA2[Gene Name]) AND Homo sapiens[Organism]':q;
  const found=await extFetch(base+'esearch.fcgi?'+new URLSearchParams({db:'gene',term,retmode:'json',retmax:5}));
  const ids=found.esearchresult.idlist;
  if(!ids.length)return [];
  const data=await extFetch(base+'esummary.fcgi?'+new URLSearchParams({db:'gene',id:ids.join(','),retmode:'json'}));
  return ids.map(id=>{const x=data.result[id];return extRecord(source,id,x.name,x.organism?.scientificname||'',x.description);});
}
async function extSearch(raw){
  const q=extTerms(raw);
  if(!q)return {rows:[],notes:['请输入名称、编号或官方链接。']};
  const sources=/uniprot\.org/i.test(raw)?['UniProtKB']:/ncbi\.nlm\.nih\.gov\/gene\//i.test(raw)?['NCBI Gene']:['UniProtKB','NCBI Gene'];
  const parts=await Promise.all(sources.map(async source=>{
    try{const rows=await extLookup(source,q);return {rows,note:source+' · 在线 '+rows.length+' 条'};}
    catch{
      const rows=extExamples.filter(r=>r.source===source&&(q==='human hemoglobin alpha'||[r.id,r.name,r.summary].join(' ').toLowerCase().includes(q.toLowerCase())));
      return {rows,note:source+' · 接口暂不可用'+(rows.length?'，显示 '+rows.length+' 条示例快照':'，暂无匹配快照')};
    }
  }));
  return {rows:parts.flatMap(p=>p.rows),notes:parts.map(p=>p.note)};
}
function extRows(rows){
  rows.forEach(r=>extCache.set(r.key,r));
  return table(['来源','条目 / 编号','物种与摘要','操作'],rows.map(r=>tr([tag(esc(r.source)),esc(r.name)+'<small>'+esc(r.id)+'</small>',esc(r.species)+'<small>'+esc(r.summary)+'</small>',
    '<div class="ext-row-actions">'+btn(runState.collection['ext:'+r.key]?'已收藏':'收藏','extKeep',r.key,'link')+
    btn(runState.imports?.some(f=>f.id==='ext:'+r.key)?'已导入':extDownloads.has(r.key)?'获取中':'下载到文件导入','extDownload',r.key,'link')+
    btn('引用到对话','extRef',r.key,'link')+'<a href="'+esc(r.url)+'" target="_blank" rel="noopener">官方详情 ↗</a></div>'
  ])));
}
function externalSearchPage(){
  const s=extState,rows=s.rows.filter(r=>s.filter==='全部'||r.source===s.filter);
  return '<section class="rw-panel ext-search"><h2>综合检索</h2><form data-ext-form class="rw-filters"><input name="query" type="search" required maxlength="240" aria-label="公共数据库关键词" placeholder="输入基因名、蛋白质编号或官方链接" value="'+esc(s.query)+'"><button class="rw-btn primary">搜索</button></form>'+
    btn('试搜：人血红蛋白 α 链','extExample','','link')+'</section>'+
    (s.pending?hint('正在查询公共数据库…'):s.notes.length?'<section class="rw-panel ext-results"><div class="dataset-sections" role="group" aria-label="按数据库来源筛选">'+['全部','UniProtKB','NCBI Gene'].map(k=>'<button aria-pressed="'+(k===s.filter)+'" data-rw="extFilter" data-id="'+k+'">'+k+'</button>').join('')+'</div>'+hint(s.notes.join('　｜　'))+(rows.length?extRows(rows):hint('暂无匹配结果，可更换来源、关键词或编号。'))+'</section>':'');
}
async function runExternalSearch(query){
  const serial=++extState.serial;
  Object.assign(extState,{query,pending:true,filter:'全部'});render();
  const results=await extSearch(query);if(serial!==extState.serial)return;
  Object.assign(extState,results,{pending:false});if(S.route==='data')render();
}
document.addEventListener('submit',e=>{if(e.target.matches('[data-ext-form]')){e.preventDefault();runExternalSearch(e.target.elements.query.value.trim());}});
actions.extExample=()=>runExternalSearch('人血红蛋白 α 链');
actions.extFilter=k=>{extState.filter=k;render();};
actions.extKeep=key=>{
  const r=extCache.get(key),id='ext:'+key;
  if(runState.collection[id]){DBT.tab='mine';DBT.section='favorites';go('data');return;}
  runState.collection[id]={name:r.name,kind:'公共条目链接',summary:r.source+' · '+r.id,source:r.url,versions:[{file:r.id+'.url',body:r.url}]};save();render();toast('已加入个人收藏');
};
actions.extDownload=async key=>{
  const r=extCache.get(key),id='ext:'+key;
  if(runState.imports?.some(f=>f.id===id)){DBT.tab='mine';DBT.section='imports';go('data');return;}
  if(extDownloads.has(key))return;
  extDownloads.add(key);render();
  try{
    let body,name;
    if(r.source==='UniProtKB'){
      body=r.id==='P69905'?'>sp|P69905|HBA_HUMAN Hemoglobin subunit alpha OS=Homo sapiens\n'+proteinSnapshot+'\n':await extFetch('https://rest.uniprot.org/uniprotkb/'+encodeURIComponent(r.id)+'.fasta',false);
      if(!body.startsWith('>'))throw Error('FASTA');
      name=r.id+'.fasta';
    }else{body=JSON.stringify(r,null,2);name=r.id+'.json';}
    (runState.imports||=[]).push({id,name,body,externalSource:r.source,sourceUrl:r.url,accession:r.id,at:Date.now()});save();toast('已保存到文件导入');
  }catch{toast('文件获取失败，请重试');}finally{extDownloads.delete(key);render();}
};
actions.extRef=key=>{const r=extCache.get(key);addRef({id:'link:'+key,name:r.source+' · '+r.id,version:'来源链接',body:r.url});};
actions.extPage=()=>{DBT.tab='external';go('data');};
const extDetail=V.tooldetail;
V.tooldetail=()=>currentDetailTool==='externaldb'?extDetail().replace('</nav>',btn('打开综合检索','extPage','','link')+btn('查看示例对话','thread','example-external-database','link')+'</nav>'):extDetail();
CARD.externalResults=c=>hint(c.notes.join('　｜　'))+(c.rows.length?extRows(c.rows):c.notes.includes('检索中…')?'':hint('暂无匹配记录'));
const extHistory='example-external-database';
if(!runState.externalExample||!CONV[extHistory]?.length){
  if(!SESSIONS.some(s=>s.id===extHistory))SESSIONS.unshift({id:extHistory,title:'查找人血红蛋白 α 链',at:nowStamp(),example:true});
  if(!CONV[extHistory]?.length)CONV[extHistory]=[{role:'me',text:externalPrompt},{role:'ai',text:'找到相关蛋白质与基因记录。',usedTools:[externalName],cards:[{t:'externalResults',id:uid('card'),rows:extExamples,notes:['历史演示 · 公开条目快照']}]}];
  let group=chatGroups.find(g=>g.name==='通用工具');
  if(!group){group={id:uid('group'),name:'通用工具',members:[],folded:false};chatGroups.unshift(group);}
  if(!group.members.includes(extHistory))group.members.unshift(extHistory);LS.set('chat_groups',chatGroups);
  runState.externalExample=true;save();keepNow();
}
const beforeExtSend=agentSend;
agentSend=function(){
  const raw=(document.querySelector('#ask')?.value||S.ask||'').trim();
  if(!raw||!(S.useTools?.includes(externalName)||/综合检索|外部数据库/.test(raw)))return beforeExtSend();
  ensureThread('外部数据库检索');const session=sid(),card={t:'externalResults',id:uid('card'),rows:[],notes:['检索中…']};
  acceptMessage(raw);push({role:'ai',text:'外部数据库检索结果',usedTools:[externalName],cards:[card]});render();
  extSearch(raw).then(results=>{Object.assign(card,results);save();keepNow();if(S.route==='chat'&&sid()===session)render();});
};
