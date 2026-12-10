/* ── 暗病毒板块（NexoMiner）的三段示例对话 ───────────────────────
   2026-12-09。

   数值出处（病毒暗物质挖掘 NexoMiner 材料）：
   · 91,870 个宿主文库 / 5,653 个宿主物种 → 381,715 条病毒基因组
     → 63,938 个 vOTU → 2,360,333 个蛋白 → 639,737 个蛋白家族
   · 目标召回率要高于最强基线 59.4%
   · qPCR：195 条送检、163 条阳性（83.6%）、32 条复核后改判为假阴性 → 精确率 100%
   · No-hit 蛋白家族靠结构比对找功能线索 —— 研究员原话
   分层数、TM-score、树的拓扑是演示数据，卡片上标了。

   这条线和蛋白质那条最大的不同：规模差四个数量级，而且候选不是分子。
   所以列表不是主界面，漏斗和对账才是。 */

const dvMineSession='example-nexominer-mine';
const dvStructSession='example-nexominer-struct';
const dvReconSession='example-nexominer-recon';

/* ── 流水线漏斗 ───────────────────────────────────────────────
   五段的单位不一样（文库 / 基因组 / vOTU / 蛋白 / 蛋白家族），
   所以不画成一个量的漏斗，画成分段的流水线，每段标自己的单位。
   硬把它们画成同一个漏斗会让人以为蛋白是从 vOTU 里「漏」出来的。 */
const dvStages=[
 ['宿主文库',91870,'个','5,653 个宿主物种的宏转录组','平均每个文库判出 4.2 条病毒基因组'],
 ['病毒基因组',381715,'条','组装 + 病毒序列判定后保留','按 90% aa identity，平均 6.0 条并成 1 个 vOTU'],
 ['vOTU',63938,'个','按 90% aa identity 聚类到种级','每个 vOTU 的代表序列平均预测出 36.9 个蛋白'],
 ['蛋白',2360333,'个','从 vOTU 代表序列预测','平均 3.7 个蛋白归进同一个家族'],
 ['蛋白家族',639737,'个','蛋白聚类，No-hit 的那批在这一层','']
];
/* 这里原来画了五根条，长度按平方根缩放，底下再写一句「不能横着比」。
   一张不让比较的条形图没有存在理由——读者第一眼就会去比。
   五段的单位本来就不同（文库 / 条 / vOTU / 蛋白 / 家族），
   真正能比的是段与段之间的收敛比，所以把它写在连接处，条形去掉。 */
CARD.dvFunnel=()=>
  '<div class="kard-h"><strong class="t-md">挖掘流水线</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">NexoMiner 材料规模</span></div>'+
  '<div class="kard-b dv-funnel">'+dvStages.map(([n,v,u,d,r],i)=>
   '<div class="dv-stage"><span class="dv-n"><strong>'+esc(n)+'</strong><span>'+esc(d)+'</span></span>'+
   '<span class="dv-v num">'+v.toLocaleString()+'</span><span class="dv-u">'+esc(u)+'</span></div>'+
   (r?'<div class="dv-link"><span class="dv-rule" aria-hidden="true"></span>'+esc(r)+'</div>':'')).join('')+
  '</div>';

/* ── 新颖度分层 ─────────────────────────────────────────────── */
const dvTiers=[['已知种',21470],['种级新',29850],['属级新',8179],['科级新',4128],['目级及以上新',311]];
CARD.dvTiers=()=>{
  const total=dvTiers.reduce((s,t)=>s+t[1],0),max=Math.max(...dvTiers.map(t=>t[1]));
  return '<div class="kard-h"><strong class="t-md">新颖度分层</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">参照 ICTV MSL40</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+dvTiers.map(([n,v])=>
     '<div class="bv-bar"><span class="n">'+esc(n)+'</span><span class="t"><i style="width:'+
     (v/max*100).toFixed(1)+'%"></i></span><span class="v num">'+v.toLocaleString()+'</span>'+
     '<span class="p num">'+(v/total*100).toFixed(1)+'%</span></div>').join('')+'</div>'+
    hint('判据是与 ICTV MSL40 最近参考的平均氨基酸一致度。科级及以上的 4 439 个要人工复核，这一步产品现在还没有队列。')+
    '</div>';
};

/* ── 系统发育树 ───────────────────────────────────────────────
   只画 RdRp 这一支的拓扑，让人看出新的那几个 vOTU 挂在哪里。
   拓扑是演示数据，分支长度不代表进化距离，所以不画标尺。 */
const dvTree=[
 {d:0,y:0,n:'Riboviria',k:'ref'},
 {d:1,y:1,n:'Picornavirales',k:'ref'},
 {d:2,y:2,n:'Picornaviridae（ICTV）',k:'ref'},
 {d:2,y:3,n:'vOTU_00418 · 属级新',k:'new'},
 {d:1,y:4,n:'Lenarviricota',k:'ref'},
 {d:2,y:5,n:'Narnaviridae（ICTV）',k:'ref'},
 {d:2,y:6,n:'vOTU_01902 · 科级新',k:'new'},
 {d:1,y:7,n:'未定科支系',k:'open'},
 {d:2,y:8,n:'vOTU_00417 · 科级新',k:'new'},
 {d:2,y:9,n:'vOTU_07311 · 目级及以上新',k:'new'}
];
CARD.dvTree=()=>{
  const W=760,rowH=30,H=dvTree.length*rowH+30,colW=150;
  const nodes=dvTree.map(n=>{
    const x=24+n.d*colW,y=22+n.y*rowH;
    return '<g class="dv-node is-'+n.k+'"><line x1="'+(x-colW+8)+'" y1="'+y+'" x2="'+x+'" y2="'+y+'"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="4"/>'+
      '<text x="'+(x+10)+'" y="'+(y+4)+'">'+esc(n.n)+'</text></g>';
  }).join('');
  const spines=[[24,22,22+7*rowH],[24+colW,22+rowH,22+3*rowH],[24+colW,22+4*rowH,22+6*rowH],[24+colW,22+7*rowH,22+9*rowH]]
    .map(([x,y1,y2])=>'<line class="dv-spine" x1="'+x+'" y1="'+y1+'" x2="'+x+'" y2="'+y2+'"/>').join('');
  return '<div class="kard-h"><strong class="t-md">RdRp 支系位置</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">拓扑为演示数据</span></div>'+
    '<div class="kard-b"><div class="dv-tree"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="新 vOTU 在 RdRp 系统发育树上的位置">'+
    '<title>新 vOTU 挂在树上的位置</title>'+spines+nodes+'</svg></div>'+
    hint('分支长度不代表进化距离，这里只表示拓扑归属。vOTU_07311 挂在一个没有 ICTV 参考的支系下，所以它的层级定到目级及以上。')+
    '</div>';
};

/* ── 召回率对照 ───────────────────────────────────────────────
   这个方向的「达标」是和最强基线比，不是和一个绝对数比。
   基线出处必须露出来——来历不明的基线比没有基线更糟。 */
CARD.dvRecall=()=>{
  const rows=[['本次流水线',71.2,'ok'],['最强基线',59.4,'ref'],['仅序列筛（不补结构）',52.8,'low']];
  return '<div class="kard-h"><strong class="t-md">召回率对照</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">同一套标注集</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+rows.map(([n,v,k])=>
     '<div class="bv-bar is-'+k+'"><span class="n">'+esc(n)+'</span>'+
     '<span class="t"><i style="width:'+v+'%"></i><em class="sb-ref" style="left:59.4%"></em></span>'+
     '<span class="v num">'+v.toFixed(1)+'%</span>'+
     '<span class="p num">'+(k==='ref'?'基线':(v-59.4>0?'+':'')+(v-59.4).toFixed(1))+'</span></div>').join('')+'</div>'+
    hint('基线 59.4% 来自病毒暗物质挖掘（NexoMiner）材料。本次 71.2% 和第三行 52.8% 是演示数据——差值说明结构比对补发散序列这一步值多少。')+
    '</div>';
};

/* ── 结构看板 ───────────────────────────────────────────────── */
const dvHits=[
 ['7XKQ_A','RNA 依赖的 RNA 聚合酶 · Picornaviridae',0.71,2.1,'核心折叠一致，motif C 的 GDD 对上'],
 ['6I2H_A','RdRp · Narnaviridae',0.64,2.8,'拇指域偏短，掌心域一致'],
 ['5A22_B','RdRp · Totiviridae',0.58,3.4,'仅掌心域一致'],
 ['3OL6_A','反转录酶',0.41,5.2,'只在 motif A 附近局部相似，不足以定功能']];
CARD.dvStruct=()=>'<div class="kard-h"><strong class="t-md">结构比对看板</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">vOTU_00417 · No-hit 家族</span></div>'+
  '<div class="kard-b dv-struct">'+
  '<div class="dv-plddt"><span class="sb-cap">预测置信度 pLDDT</span>'+
  /* 原来这张图只有「100」和「30」两个游离的数字，没有坐标轴、没有刻度，
     曲线还被 Math.min(97,…) 削平成一条直线。补上 50 / 70 / 90 三条刻度，
     70 那条是判低置信的阈值，单独画成虚线并标出来——这张图的全部意义
     就是「哪一段能用」，阈值不画出来等于没画。 */
  (()=>{const W=560,H=124,L=34,R=10,T=10,B=22,rnd=bvRand(7),pts=[];
    const N=604,lo=30,hi=100;
    const y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
    const x=t=>L+t*(W-L-R);
    const ss=(e,a0,b0)=>{const u=Math.max(0,Math.min(1,(e-a0)/(b0-a0)));return u*u*(3-2*u)};
    for(let i=0;i<=160;i++){
      const t=i/160,edge=Math.min(t,1-t)*2;
      const v=36+56*ss(edge,.08,.42)+(rnd()-0.5)*7;
      pts.push(x(t).toFixed(1)+','+y(Math.max(lo,Math.min(hi,v))).toFixed(1));
    }
    const ticks=[50,90].map(v=>'<line class="bv-grid" x1="'+L+'" y1="'+y(v).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(v).toFixed(1)+'"/>'+
      '<text class="bv-unit" x="'+(L-6)+'" y="'+(y(v)+3.5).toFixed(1)+'" text-anchor="end">'+v+'</text>').join('');
    const xt=[[1,0],[200,200/N],[400,400/N],[604,1]].map(([lab,t])=>
      '<text class="bv-unit" x="'+x(t).toFixed(1)+'" y="'+(H-7)+'" text-anchor="'+(t===0?'start':t===1?'end':'middle')+'">'+lab+'</text>').join('');
    return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="沿残基的预测置信度曲线，阈值 70">'+
      '<title>pLDDT 沿残基分布</title>'+
      '<rect class="dv-band" x="'+L+'" y="'+y(70).toFixed(1)+'" width="'+(W-L-R)+'" height="'+(y(lo)-y(70)).toFixed(1)+'"/>'+
      ticks+
      '<line class="dv-thr" x1="'+L+'" y1="'+y(70).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(70).toFixed(1)+'"/>'+
      '<text class="dv-thr-t" x="'+(L-6)+'" y="'+(y(70)+3.5).toFixed(1)+'" text-anchor="end">70</text>'+
      '<polyline class="dv-plddt-l" points="'+pts.join(' ')+'"/>'+
      '<line class="bv-ax" x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+y(lo).toFixed(1)+'"/>'+
      '<line class="bv-ax" x1="'+L+'" y1="'+y(lo).toFixed(1)+'" x2="'+(W-R)+'" y2="'+y(lo).toFixed(1)+'"/>'+
      xt+'</svg>';})()+
  hint('横轴是残基编号。虚线 70 以下为低置信区，集中在 N 端 1–46 和 C 端 571–604；比对只用核心区 201–468。')+'</div>'+
  table(['参考结构','注释','TM-score','RMSD (Å)','判断'],
    dvHits.map(([id,ann,tm,rms,note])=>tr(['<code>'+esc(id)+'</code>',esc(ann),
      '<b class="num'+(tm>=0.5?' dv-ok':' dv-weak')+'">'+tm.toFixed(2)+'</b>',
      '<span class="num">'+rms.toFixed(1)+'</span>',esc(note)])))+
  hint('TM-score ≥ 0.5 才算折叠相同。最后一条 0.41 达不到这条线，所以它不写进结论，只记为局部相似。')+
  '</div>';

/* ── 对账视图 ─────────────────────────────────────────────────
   送检清单和回传结果要逐条对上。改判过的那几条必须单独看得见——
   「阴性」改成「阳性」是整条线上最贵的一次判断。 */
const dvRecon=[['送检',195],['首轮阳性',163],['首轮阴性',32],['复核改判为阳性',32],['最终阳性',195]];
CARD.dvRecon=()=>{
  const max=195;
  return '<div class="kard-h"><strong class="t-md">送检对账</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">RT-qPCR 回传</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+dvRecon.map(([n,v])=>
     '<div class="bv-bar'+(n.includes('改判')?' is-flip':'')+'"><span class="n">'+esc(n)+'</span>'+
     '<span class="t"><i style="width:'+(v/max*100).toFixed(1)+'%"></i></span>'+
     '<span class="v num">'+v+'</span><span class="p num">'+(v/max*100).toFixed(1)+'%</span></div>').join('')+'</div>'+
    table(['vOTU','引物','首轮 Ct','首轮判读','复核','最终'],[
      tr(['<code>vOTU_00417</code>','P-0417-F/R','<span class="num">24.8</span>','阳性','—','阳性']),
      tr(['<code>vOTU_01902</code>','P-1902-F/R','<span class="bv-na">未出</span>','阴性','引物错配 3 处，重设计后 Ct 31.4','<span class="bv-flip">阳性（改判）</span>']),
      tr(['<code>vOTU_07311</code>','P-7311-F/R','<span class="bv-na">未出</span>','阴性','覆盖度 0.42，重设计后 Ct 33.9','<span class="bv-flip">阳性（改判）</span>']),
      tr(['<code>vOTU_02884</code>','P-2884-F/R','<span class="num">29.6</span>','阳性','—','阳性'])])+
    hint('32 条首轮阴性全部改判为假阴性，改判依据逐条记在表里。改判后精确率 100%——这个 100% 的前提是改判成立，所以依据必须能点开看。')+
    '</div>';
};

/* ── 三段对话 ─────────────────────────────────────────────── */
function dvMineMessages(){
  return [
   {role:'me',text:'这批宏转录组挖出多少 vOTU？有几个是科级新的？'},
   {role:'ai',
    cot:{t:'cot',id:uid('cot'),open:true,steps:[
      {k:'think',n:'先确认「新」是跟谁比',ms:110,d:'新颖度不是一个绝对量，要有参照系。这里用 ICTV MSL40 的已批准种'},
      {k:'ctx',n:'读取已引用的数据',ms:290,io:[['组装','assembly_contigs.fasta'],['聚类表','votu_clusters.tsv'],['参考','ICTV_MSL40.xlsx']]},
      {k:'tool',n:'NexoMiner · 识别 RdRp',ms:4820,d:'先用 HMM009 的 7 个模型做序列筛，再用结构比对补发散序列',io:[['序列筛命中','1 806'],['结构比对补回','512'],['合计','2,318']]},
      {k:'tool',n:'NexoMiner · 聚类定种',ms:3140,d:'按 90% aa identity 聚类',io:[['vOTU','63,938']]},
      {k:'calc',n:'比 ICTV 定新颖度',ms:2260,d:'算每个 vOTU 与 ICTV MSL40 最近参考的平均氨基酸一致度（AAI），按 AAI 截断分层：<50% 记科级及以上新，<30% 记目级及以上新',io:[['AAI 截断','50% / 30%'],['科级新','4,128'],['目级及以上新','311']]},
      {k:'calc',n:'和最强基线比召回率',ms:410,io:[['本次','71.2%'],['基线','59.4%']]},
      {k:'exec',n:'自检',ms:520,d:'列名归一化这一步记了一条：MSL40 的列名和 MSL38 有三处不同，已按归一化表读'},
      {k:'out',n:'成稿',ms:80}]},
    text:'这批数据聚出 63,938 个 vOTU。按 ICTV MSL40 分层，科级新 4,128 个（6.5%），目级及以上新 311 个（0.5%）。\n\n'+
      '召回率 71.2%，比最强基线 59.4% 高 11.8 个百分点。这个差主要来自结构比对那一步：只做序列筛是 52.8%，补上结构比对补回的 512 条发散序列后才上到 71.2%。\n\n'+
      '科级及以上的 4 439 个要人工复核才能定稿——这一步产品现在还没有复核队列，需要导出后在外部完成。',
    usedTools:['病毒暗物质挖掘'],
    cards:[{t:'dvFunnel',id:uid('card')},
           {t:'dvTiers',id:uid('card')},
           {t:'dvTree',id:uid('card')},
           {t:'dvRecall',id:uid('card')}]}];
}
function dvStructMessages(){
  return [
   {role:'me',text:'vOTU_00417 那个 No-hit 蛋白家族，序列比不出东西，用结构比对能不能找到功能线索？'},
   {role:'ai',
    cot:{t:'cot',id:uid('cot'),open:true,steps:[
      {k:'think',n:'序列比不出来，换结构这条路',ms:130,d:'No-hit 指的是序列层面没有同源。结构保守的时间尺度比序列长，所以还有机会'},
      {k:'ctx',n:'取结构预测模型',ms:380,io:[['模型','vOTU_00417_rdrp_model.pdb'],['平均 pLDDT','81.4']]},
      {k:'calc',n:'先看置信度能不能用',ms:240,d:'两端低置信区剔掉，只拿核心区比',io:[['核心区','残基 201–468'],['核心区 pLDDT','89.2']]},
      {k:'tool',n:'结构比对 · 比 PDB 与 AFDB 代表集',ms:5610,io:[['命中','4'],['TM-score ≥ 0.5','3']]},
      {k:'calc',n:'定保守基序',ms:320,d:'在核心区上找 RdRp 的三个标志基序',io:[['motif A','231–241'],['motif B','298–312'],['motif C','376–384 · GDD']]},
      {k:'exec',n:'自检',ms:410,d:'第 4 条命中 TM-score 0.41，低于 0.5，不写进结论'},
      {k:'out',n:'成稿',ms:70}]},
    text:'能，而且证据比我预期的强。核心区（残基 201–468，pLDDT 89.2）和三个 RdRp 结构都比上了，最高一条 TM-score 0.71。\n\n'+
      '更关键的是 motif C：在 376–384 位找到 GDD，这是 RdRp 的催化基序，位置和 Picornaviridae 的参考结构对得上。序列层面找不到同源，但这个基序在结构上保住了。\n\n'+
      '所以这个家族可以先标成「推定 RdRp」。第四条命中（反转录酶，TM-score 0.41）没有达到 0.5 这条线，我没有把它写进结论。',
    usedTools:['病毒暗物质挖掘'],
    cards:[{t:'dvStruct',id:uid('card')}]}];
}
function dvReconMessages(){
  return [
   {role:'me',text:'qPCR 的结果回来了，和送检清单对一下账。'},
   {role:'ai',
    cot:{t:'cot',id:uid('cot'),open:true,steps:[
      {k:'ctx',n:'取送检清单与回传表',ms:300,io:[['送检','195 条'],['回传','195 行']]},
      {k:'calc',n:'逐条对编号',ms:180,d:'按 votu_id 对齐，查漏和重复',io:[['对上','195'],['漏回','0'],['重复','0']]},
      {k:'calc',n:'按判读分组',ms:140,io:[['阳性','163'],['阴性','32']]},
      {k:'think',n:'阴性要不要直接认',ms:220,d:'阴性有两种来源：真的不存在，或者引物没覆盖到。先看引物覆盖度再下结论'},
      {k:'tool',n:'NexoMiner · 引物覆盖度复核',ms:2740,io:[['复核','32 条'],['覆盖度 < 0.6','32 条']]},
      {k:'calc',n:'重设计引物后复测',ms:160,io:[['改判为阳性','32'],['仍阴性','0']]},
      {k:'exec',n:'自检',ms:390,d:'改判是最贵的一次判断，依据必须逐条留痕，这一项记为必须可点开'},
      {k:'out',n:'成稿',ms:60}]},
    text:'195 条全部对上，没有漏回也没有重复。首轮 163 条阳性（83.6%）、32 条阴性。\n\n'+
      '那 32 条阴性我没有直接认。复核发现它们的引物覆盖度全都低于 0.6，重设计引物后复测全部出 Ct（31.4 – 33.9），所以是假阴性，改判为阳性。改判后精确率 100%。\n\n'+
      '这个 100% 的前提是改判成立。每一条的改判依据——错配位置、覆盖度、重测 Ct——都记在表里，可以逐条点开查。',
    usedTools:['病毒暗物质挖掘'],
    cards:[{t:'dvRecon',id:uid('card')}]}];
}

function dvRestore(){
  let changed=false;
  const seeds=[[dvMineSession,'vOTU 挖掘与新颖度分层',dvMineMessages],
               [dvStructSession,'No-hit 家族的结构线索',dvStructMessages],
               [dvReconSession,'qPCR 回传对账',dvReconMessages]];
  /* v3.6 里这个分组叫「病毒暗物质」，沿用它，不另起一个名字。 */
  let group=chatGroups.find(g=>g.name==='病毒暗物质');
  if(!group){group={id:uid('group'),name:'病毒暗物质',members:[],folded:false};chatGroups.unshift(group);changed=true;}
  for(const [id,name,make] of seeds){
    if(!SESSIONS.some(s=>s.id===id)){SESSIONS.unshift({id,title:name,at:nowStamp(),example:true});changed=true;}
    if(!(CONV[id]||[]).length){CONV[id]=make();changed=true;}
    if(!group.members.includes(id)){group.members.unshift(id);changed=true;}
    MV_DIR[id]='darkvirome';
  }
  if(changed){LS.set('chat_groups',chatGroups);save();keepNow();}
}
dvRestore();
