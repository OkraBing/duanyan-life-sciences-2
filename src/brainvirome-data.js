/* ── 脑机理（SeekBrain）与暗病毒（NexoMiner）的数据层 ─────────────
   2026-12-09。v3.6 的数据库里只有 FASTA 和 H5AD 两种格式，够蛋白质和虚拟细胞
   那两条线用，另外两个方向一份数据都没有，所以板块点进去是空的。

   这一层补两件事：
     1 两个方向真实会用到的文件格式，各自带一个能打开的预览页
     2 预览页里是这个格式自己的东西（信号道、定宽列、聚类层级、Ct 值），
       不是把所有文件都渲染成一张通用表

   数值来源写在每份数据的 from 字段上，界面底部会露出来。
   编造的部分一律标「演示数据」——这是原型，但不假装数是测出来的。

   不改已有文件本体，只在它们之后覆盖 databaseReferenceRows / datasetRows。 */

/* 稳定的伪随机：同一个种子每次出同一条波形，截图才比得了。 */
function bvRand(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}

const BV_DATASETS=[
 /* ── 脑机理 ────────────────────────────────────────────────── */
 {id:'bv-nwb-zebrafish',name:'zebrafish_larvae_behavior.nwb',fmt:'NWB',scene:'sleep',
  kind:'signal',scale:'12 尾 × 30 min · 行为轨迹 + 全脑钙成像',
  sum:'幼斑马鱼自由游动记录，同步采集行为轨迹与全脑钙成像。',
  from:'SeekBrain 论文用的两类数据之一（幼鱼行为）。本文件为演示数据。',
  meta:[['NWB 版本','2.6.0'],['受试个体','12 尾 · 5 dpf'],['采样率','行为 100 Hz · 钙成像 2 Hz'],
        ['时长','每尾 30 min'],['刺激','光梯度（5 min 周期）'],['文件大小','1.4 GB（演示占位 3 KB）']],
  tree:[['/acquisition',''],['  BehavioralTimeSeries','位置 x/y、朝向角、瞬时速度'],
        ['  CalciumImagingSeries','80 000 体素 × 3 600 帧'],
        ['/processing',''],['  behavior/turn_events','转向事件 1 842 次'],
        ['  ophys/roi_response','ROI 2 311 条'],
        ['/intervals',''],['  trials','试次 60 次（处理组 30 / 对照 30）'],
        ['/general/subject','Danio rerio · 5 dpf · 野生型 AB 系']],
  chans:[['行为 · x 位置','mm',3],['行为 · y 位置','mm',7],['行为 · 朝向角','deg',11],
         ['钙 · ROI_0142','ΔF/F',17],['钙 · ROI_0877','ΔF/F',23]],
  marks:[[18,'光梯度开'],[46,'转向'],[62,'转向'],[80,'光梯度关']],
  body:'# NWB 2.6.0 （演示占位，真实文件为二进制 HDF5）\n'+
    '# /acquisition/BehavioralTimeSeries  rate=100Hz  unit=mm\n'+
    '# /acquisition/CalciumImagingSeries  rate=2Hz    unit=dF/F\n'+
    '# /intervals/trials  n=60  groups=[treated,control]\n'},

 {id:'bv-nwb-mouse',name:'mouse_decision_ephys.nwb',fmt:'NWB',scene:'sleep',
  kind:'signal',scale:'6 只 × 384 通道 · 决策任务电生理',
  sum:'小鼠二选一决策任务，Neuropixels 记录前额叶与纹状体放电。',
  from:'SeekBrain 论文用的两类数据之一（小鼠决策）。本文件为演示数据。',
  meta:[['NWB 版本','2.6.0'],['受试个体','6 只 · C57BL/6J'],['探针','Neuropixels 1.0 · 384 通道'],
        ['采样率','30 kHz（原始）/ 1 kHz（LFP）'],['单元','已分选 412 个单元'],
        ['试次','每只 480 次 · 正确率 0.78']],
  tree:[['/acquisition',''],['  ElectricalSeries','384 通道 × 30 kHz'],
        ['/processing',''],['  ecephys/LFP','384 通道 × 1 kHz'],
        ['  ecephys/units','412 个单元 · 含波形模板'],
        ['/intervals',''],['  trials','480 次 · 含刺激、选择、奖励时刻'],
        ['/general/devices','Neuropixels 1.0']],
  chans:[['LFP · ch012','µV',31],['LFP · ch128','µV',37],['单元 · u0042 发放率','Hz',41],
         ['单元 · u0211 发放率','Hz',43],['行为 · 舔舐','0/1',47]],
  marks:[[12,'刺激开'],[30,'选择'],[34,'奖励'],[72,'刺激开'],[88,'选择']],
  body:'# NWB 2.6.0 （演示占位，真实文件为二进制 HDF5）\n'+
    '# /acquisition/ElectricalSeries  384ch  30000Hz\n'+
    '# /processing/ecephys/units  n=412\n'+
    '# /intervals/trials  n=480  accuracy=0.78\n'},

 {id:'bv-edf-psg',name:'psg_night_01.edf',fmt:'EDF+',scene:'sleep',
  kind:'psg',scale:'8 导联 × 8.2 h · 含人工分期',
  sum:'整夜多导睡眠记录，附两名评分者的逐 epoch 分期。',
  from:'分期一致率对照用 AASM 评分者间信度（一致率 82.6%、κ 0.76）。记录本身为演示数据。',
  meta:[['格式','EDF+ (European Data Format)'],['导联','EEG×4、EOG×2、EMG×1、ECG×1'],
        ['采样率','EEG 256 Hz · EMG 512 Hz'],['时长','8 h 12 min · 985 个 epoch'],
        ['分期','两名评分者独立评分 · AASM 标准'],['总体一致率','82.6% · κ 0.76']],
  stages:['W','W','N1','N2','N2','N3','N3','N2','REM','N2','N2','N3','N1','N2','REM','REM','N2','N1','W','W'],
  chans:[['EEG C3-M2','µV',53],['EEG O1-M2','µV',59],['EOG 左','µV',61],['EMG 颏肌','µV',67]],
  marks:[[25,'觉醒'],[58,'周期性肢动'],[77,'REM 起始']],
  body:'EDF+ header（演示占位）\nversion 0\npatient DEMO-01\nrecording 2026-11-18 22:41\n'+
    'signals 8  duration 29520 s  epochs 985\n'},

 {id:'bv-dlc-pose',name:'pose_tracking_dlc.csv',fmt:'CSV（DeepLabCut）',scene:'sleep',
  kind:'pose',scale:'9 个关键点 × 18 000 帧',
  sum:'行为视频的姿态估计结果，每帧给出关键点坐标与置信度。',
  from:'DeepLabCut 默认导出列式。坐标为演示数据。',
  meta:[['来源模型','DeepLabCut 2.3 · ResNet-50'],['关键点','吻端、左眼、右眼、鳔、尾基、尾中、尾尖、左鳍、右鳍'],
        ['帧率','100 fps · 180 s'],['置信度阈值','0.60'],['低置信帧','1 204 帧（6.7%）已标记'],
        ['坐标系','像素 · 原点在视场左上']],
  cols:['frame','snout_x','snout_y','snout_p','tailbase_x','tailbase_y','tailbase_p'],
  body:'scorer,DLC_resnet50_demo\nbodyparts,snout,snout,snout,tailbase,tailbase,tailbase\n'+
    'coords,x,y,likelihood,x,y,likelihood\n0,412.3,208.1,0.99,398.7,241.5,0.98\n'+
    '1,413.0,207.4,0.99,399.1,241.9,0.98\n2,414.2,206.2,0.98,399.8,242.4,0.97\n'},

 {id:'bv-trials',name:'trial_events.csv',fmt:'CSV',scene:'sleep',
  kind:'events',scale:'60 试次 × 9 列',
  sum:'试次事件表：分组、刺激、反应、时刻，是统计分析直接吃的那张表。',
  from:'演示数据。列名按 BIDS events.tsv 的习惯命名。',
  meta:[['行数','60'],['分组','处理组 30 / 对照组 30'],['时间基准','与 NWB 文件同一时钟'],
        ['缺失','无'],['单位','onset / duration 为秒']],
  cols:['trial','group','onset','duration','stim','response','rt','turn_dir','correct'],
  rows:[[1,'treated',12.40,5.0,'光梯度','转向',0.82,'左',1],
        [2,'control',22.40,5.0,'光梯度','转向',1.14,'右',1],
        [3,'treated',32.40,5.0,'光梯度','无反应',null,'—',0],
        [4,'control',42.40,5.0,'光梯度','转向',1.07,'左',1],
        [5,'treated',52.40,5.0,'光梯度','转向',0.76,'左',1],
        [6,'control',62.40,5.0,'光梯度','转向',1.21,'右',0]],
  body:'trial,group,onset,duration,stim,response,rt,turn_dir,correct\n'+
    '1,treated,12.40,5.0,gradient,turn,0.82,left,1\n2,control,22.40,5.0,gradient,turn,1.14,right,1\n'+
    '3,treated,32.40,5.0,gradient,none,,NA,0\n'},

 /* ── 暗病毒 ────────────────────────────────────────────────── */
 {id:'bv-fastq',name:'metatranscriptome_SRR_demo.fastq.gz',fmt:'FASTQ（gzip）',scene:'darkvirome',
  kind:'fastq',scale:'2 × 150 bp 双端 · 4 820 万条 reads',
  sum:'宏转录组测序原始数据，挖掘流水线的入口。',
  from:'NexoMiner 材料：91 870 个宿主文库、5 653 个宿主物种。本文件为其中一个文库的演示切片。',
  meta:[['测序平台','Illumina NovaSeq 6000'],['读长','2 × 150 bp'],['reads 数','48 200 000'],
        ['Q30','93.4%'],['文件大小','11.8 GB（演示占位 2 KB）'],['所属批次','91 870 个宿主文库之一']],
  reads:[['@SRR_demo.1 1/1','GCTAGCTTAGCGGATCCAAGGTCAGTTACGCGATCGATCGTAGCTAGCATCGATCG','IIIIIIIIIIIIIIIIIIIIIIIIIIIIIFFFFFFFFFF:::::::::,,,,,,,'],
         ['@SRR_demo.2 1/1','ATCGGATCCTTAACGCGCTAGGCTTAACCGGTTAACGGCCTTAAGGCCTTAAGGC','IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIFFFFFFFFFFF::::::::,,'],
         ['@SRR_demo.3 1/1','TTGACCGGTTAACCGGTTAAGGCCAATTGGCCAATTGGCCAATTGGCCAATTGGC','IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIFFFFFFFF::::::,,,']],
  body:'@SRR_demo.1 1/1\nGCTAGCTTAGCGGATCCAAGGTCAGTTACGCGATCGATCGTAGCTAGCATCGATCG\n+\n'+
    'IIIIIIIIIIIIIIIIIIIIIIIIIIIIIFFFFFFFFFF:::::::::,,,,,,,\n'},

 {id:'bv-contigs',name:'assembly_contigs.fasta',fmt:'FASTA',scene:'darkvirome',
  kind:'contigs',scale:'18 442 条 contig · N50 3 128 bp',
  sum:'宏转录组组装结果，vOTU 聚类和 RdRp 识别都从这里开始。',
  from:'NexoMiner 材料：381 715 条病毒基因组由同类流程产出。本文件为演示切片。',
  meta:[['contig 数','18 442'],['N50','3 128 bp'],['最长','41 207 bp'],
        ['组装器','MEGAHIT v1.2.9'],['长度筛','≥ 500 bp'],['下游','RdRp HMM 筛 + 结构比对补发散序列']],
  body:'>contig_00001 len=4182 cov=38.4\n'+
    'ATGGCTAGCAAGGTTCGAGACCTTAAGGGCTTTAGCGATCTTAAGCGCGCTAGCAAGGTT\n'+
    'CGAGACCTTAAGGGCTTTAGCGATCTTAAGCGCGCTAGCAAGGTTCGAGACCTTAAGGGC\n'+
    '>contig_00002 len=3907 cov=21.7\n'+
    'TTGACCGGTTAACCGGTTAAGGCCAATTGGCCAATTGGCCAATTGGCCAATTGGCCAATT\n'},

 {id:'bv-domtbl',name:'rdrp_hits.domtblout',fmt:'HMMER domtblout（定宽文本）',scene:'darkvirome',
  kind:'domtbl',scale:'2 318 行 · 7 个 RdRp 模型',
  sum:'RdRp 结构域搜索结果。注意它是空格对齐的定宽文本，不是 TSV。',
  from:'hmmsearch --domtblout 的标准输出格式。命中内容为演示数据。',
  meta:[['产生命令','hmmsearch --domtblout rdrp_hits.domtblout HMM009.hmm proteins.faa'],
        ['参考库','HMM009 · 7 个 RdRp 隐马模型'],['行数','2 318（含 3 行注释头）'],
        ['分隔','空格对齐定宽，列内允许空格 → 不能按 \\t 切'],
        ['E 值阈','1e-5'],['去重','同一 target 只保留最佳 domain']],
  cols:['target name','accession','tlen','query name','E-value','score','bias','hmm from','hmm to','ali from','ali to'],
  rows:[['contig_00001_1','-',1393,'RdRp_1','2.1e-48',163.2,0.4,12,268,341,604],
        ['contig_00002_3','-',1302,'RdRp_1','7.4e-41',138.8,0.9,15,266,288,541],
        ['contig_00117_1','-',986,'RdRp_4','3.3e-22',76.4,2.1,21,249,104,338],
        ['contig_00884_2','-',1521,'RdRp_2','9.8e-19',65.1,0.2,8,254,712,961],
        ['contig_01902_1','-',742,'RdRp_7','4.6e-07',26.9,1.6,33,201,88,259]],
  body:'#                                                               --- full sequence --- -------------- this domain -------------\n'+
    '# target name  accession  tlen query name  accession  qlen   E-value  score  bias   #  of  c-Evalue  i-Evalue  score  bias\n'+
    'contig_00001_1 -          1393 RdRp_1      PF00680.21  271  2.1e-48  163.2   0.4   1   1   8.0e-52   2.1e-48  163.2   0.4\n'+
    'contig_00002_3 -          1302 RdRp_1      PF00680.21  271  7.4e-41  138.8   0.9   1   1   2.9e-44   7.4e-41  138.8   0.9\n'},

 {id:'bv-votu',name:'votu_clusters.tsv',fmt:'TSV',scene:'darkvirome',
  kind:'votu',scale:'63 938 个 vOTU · 按 90% aa identity 聚类',
  sum:'vOTU 聚类表：代表序列、成员数、新颖度层级、ICTV 最近参考。',
  from:'NexoMiner 材料：63 938 个 vOTU、639 737 个蛋白家族。层级判据按 ICTV MSL40。',
  meta:[['vOTU 数','63 938'],['聚类阈','90% aa identity（种级）'],['新颖度参考','ICTV MSL40'],
        ['科级新','4 128 个（6.5%）'],['目级及以上新','311 个（0.5%）'],
        ['已知种','21 470 个（33.6%）']],
  cols:['votu_id','representative','members','rdrp_model','ictv_nearest','aai','novelty'],
  rows:[['vOTU_00417','contig_00001_1',284,'RdRp_1','Riboviria sp. (MSL40)',0.41,'科级新'],
        ['vOTU_00418','contig_00002_3',162,'RdRp_1','Picornavirales sp.',0.58,'属级新'],
        ['vOTU_01902','contig_00117_1',97,'RdRp_4','Narnaviridae sp.',0.33,'科级新'],
        ['vOTU_02884','contig_00884_2',41,'RdRp_2','Totiviridae sp.',0.72,'种级新'],
        ['vOTU_07311','contig_01902_1',12,'RdRp_7','—',0.19,'目级及以上新'],
        ['vOTU_09044','contig_02233_1',8,'RdRp_1','Mitoviridae sp.',0.88,'已知种']],
  tiers:[['已知种',21470],['种级新',29850],['属级新',8179],['科级新',4128],['目级及以上新',311]],
  body:'votu_id\trepresentative\tmembers\trdrp_model\tictv_nearest\taai\tnovelty\n'+
    'vOTU_00417\tcontig_00001_1\t284\tRdRp_1\tRiboviria sp.\t0.41\tfamily_novel\n'},

 {id:'bv-msl',name:'ICTV_MSL40.xlsx',fmt:'XLSX（ICTV 分类参考）',scene:'darkvirome',
  kind:'msl',scale:'MSL40 · 14 690 个已批准种',
  sum:'ICTV 病毒分类主名单，新颖度判定的参照系。官方只发 xlsx。',
  from:'ICTV Master Species List 发布形式为 .xlsx，列名逐版本会变，接入时要先做一次列名归一化。',
  meta:[['版本','MSL40'],['已批准种','14 690'],['科','298'],['目','77'],
        ['发布格式','.xlsx（唯一官方格式）'],['接入注意','列名逐版本变动，需列名归一化步骤']],
  cols:['Realm','Kingdom','Phylum','Class','Order','Family','Genus','Species'],
  rows:[['Riboviria','Orthornavirae','Pisuviricota','Pisoniviricetes','Picornavirales','Picornaviridae','Enterovirus','Enterovirus A'],
        ['Riboviria','Orthornavirae','Lenarviricota','Amabiliviricetes','Wolframvirales','Narnaviridae','Narnavirus','Narnavirus SV'],
        ['Riboviria','Orthornavirae','Duplornaviricota','Chrymotiviricetes','Ghabrivirales','Totiviridae','Totivirus','Totivirus SCV1'],
        ['—','—','—','—','—','Mitoviridae','Mitovirus','Mitovirus CMV']],
  body:'（.xlsx 二进制，演示占位）\nRealm\tKingdom\tPhylum\tClass\tOrder\tFamily\tGenus\tSpecies\n'},

 {id:'bv-pdb',name:'vOTU_00417_rdrp_model.pdb',fmt:'PDB',scene:'darkvirome',
  kind:'struct',scale:'1 条链 · 604 残基 · pLDDT 81.4',
  sum:'No-hit 蛋白家族的结构预测模型，用来给序列找不到同源的那一批补功能线索。',
  from:'研究员原话：No-hit 家族要靠结构比对找功能线索。结构与打分为演示数据。',
  meta:[['来源','结构预测 · 单序列模式'],['链','A · 604 残基'],['平均 pLDDT','81.4'],
        ['核心区 pLDDT','89.2（残基 201–468）'],['低置信区','N 端 1–46、C 端 571–604'],
        ['检索库','PDB + AFDB 代表集']],
  hits:[['7XKQ_A','RNA 依赖的 RNA 聚合酶 · Picornaviridae',0.71,2.1,'核心折叠一致，motif C 的 GDD 对上'],
        ['6I2H_A','RdRp · Narnaviridae',0.64,2.8,'拇指域偏短，掌心域一致'],
        ['5A22_B','RdRp · Totiviridae',0.58,3.4,'仅掌心域一致'],
        ['3OL6_A','反转录酶',0.41,5.2,'只在 motif A 附近局部相似，不足以定功能']],
  motifs:[['motif A','DX(4,5)D',231,241],['motif B','QG',298,312],['motif C','GDD',376,384]],
  body:'HEADER    PREDICTED MODEL                         09-DEC-26   DEMO\n'+
    'REMARK   pLDDT mean 81.4\nATOM      1  N   MET A   1      12.104  18.221  -4.330  1.00 42.10           N\n'+
    'ATOM      2  CA  MET A   1      12.884  17.012  -4.120  1.00 42.10           C\n'},

 {id:'bv-qpcr',name:'qpcr_ct_results.csv',fmt:'CSV（湿实验回传）',scene:'darkvirome',
  kind:'qpcr',scale:'195 条送检 · 163 条阳性',
  sum:'RT-qPCR 验证回传表，产品里要拿它和送检清单对账。',
  from:'NexoMiner 材料：195 条送检、163 条阳性（83.6%）、32 条复核后改判为假阴性 → 精确率 100%。',
  meta:[['送检','195 条'],['首轮阳性','163 条（83.6%）'],['首轮阴性','32 条'],
        ['复核改判','32 条全部改判为假阴性'],['改判后精确率','100%'],
        ['改判依据','引物覆盖度复核 + 重设计引物复测']],
  cols:['votu_id','primer','ct','call','recheck','final'],
  rows:[['vOTU_00417','P-0417-F/R',24.8,'阳性','—','阳性'],
        ['vOTU_00418','P-0418-F/R',27.1,'阳性','—','阳性'],
        ['vOTU_01902','P-1902-F/R',null,'阴性','引物错配 3 处，重设计后 Ct 31.4','阳性（改判）'],
        ['vOTU_02884','P-2884-F/R',29.6,'阳性','—','阳性'],
        ['vOTU_07311','P-7311-F/R',null,'阴性','覆盖度 0.42，重设计后 Ct 33.9','阳性（改判）']],
  recon:[['送检',195],['首轮阳性',163],['首轮阴性',32],['复核改判为阳性',32],['最终阳性',195]],
  body:'votu_id,primer,ct,call,recheck,final\n'+
    'vOTU_00417,P-0417-F/R,24.8,positive,,positive\n'+
    'vOTU_01902,P-1902-F/R,,negative,primer mismatch x3; redesign Ct 31.4,positive_reclassified\n'}
];

function bvById(id){return BV_DATASETS.find(d=>d.id===id)}

/* 挂进数据库。原函数是一整块，从中间改容易误删，所以在它之后包一层。 */
const bvPrevRefRows=databaseReferenceRows;
databaseReferenceRows=function(){
  const rows=bvPrevRefRows();
  for(const d of BV_DATASETS)
    rows.push({category:'文件导入',detail:d.fmt+' · '+d.scale,
      ref:{id:d.id,name:d.name,version:'v1',body:d.body}});
  return rows;
};
const bvPrevDatasetRows=datasetRows;
datasetRows=function(key){
  const rows=bvPrevDatasetRows(key);
  if(key!=='imports')return rows;
  for(const r of rows){
    const d=bvById(r.id);if(!d)continue;
    r.cells[1]=esc(d.fmt);
    r.cells[3]='内置示例 · '+esc(d.scene==='sleep'?'脑机理':'暗病毒');
    r.cells[4]='已导入 · 演示数据';
    r.tools=btn('预览','bvOpen',d.id,'link');
  }
  return rows;
};

/* ── 预览页 ───────────────────────────────────────────────────
   每种格式画它自己的东西。全渲染成一张通用表的话，
   研究员看不出这份文件和上一份有什么不一样。 */
let bvFile=null,bvWin=0;
actions.bvOpen=id=>{const d=bvById(id);if(!d)return toast('找不到这份数据');bvFile=d;bvWin=0;go('bvfile')};
actions.bvWinPrev=()=>{bvWin=Math.max(0,bvWin-1);render()};
actions.bvWinNext=()=>{bvWin+=1;render()};
/* 预览页上的引用和下载不走 datasetRows——那张表跟着「我的数据集」当前的页签走，
   从预览页点过去时页签未必是文件导入，会取不到这一行。 */
actions.bvRef=id=>{
  const d=bvById(id);if(!d)return;
  const refs=runState.refs[sid()]||=[];
  if(!refs.some(r=>r.id===d.id))refs.push({id:d.id,name:d.name,version:'v1',body:d.body});
  ensureThread(d.scene==='sleep'?'脑机理数据分析':'暗病毒数据分析');
  save();go('chat');document.querySelector('#ask')?.focus();
};
actions.bvDownload=id=>{
  const d=bvById(id);if(!d)return;
  downloadDatasetBlob(new Blob([d.body],{type:'text/plain'}),d.name.replace(/\.gz$|\.xlsx$/,'')+'.txt');
  toast('演示文件以文本形式下载');
};

function bvMeta(d){
  return '<section class="rw-panel bv-meta"><h2>文件信息</h2><dl>'+
    d.meta.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(String(v))+'</dd></div>').join('')+
    '</dl></section>';
}
function bvFrom(d){return '<p class="bv-from"><b>来源</b>'+esc(d.from)+'</p>'}

/* 时序信号浏览器：多道波形 + 事件标记 + 可翻的 30 s 窗口。
   波形由种子生成，不是真实记录——所以纵轴不标绝对刻度，只标道名和单位。 */
function bvSignal(d){
  const W=840,rowH=64,pad=86;
  const rows=d.chans.map(([n,u,seed],i)=>{
    const rnd=bvRand(seed+bvWin*97),pts=[];
    let v=0;
    for(let x=0;x<=160;x++){
      v=v*0.72+(rnd()-0.5)*(u==='0/1'?0.2:1);
      const spike=(u==='Hz'&&rnd()>0.94)?1.8:0;
      const y=i*rowH+34-(v+spike)*(u==='0/1'?6:11);
      pts.push((pad+x*(W-pad-16)/160).toFixed(1)+','+Math.max(i*rowH+8,Math.min(i*rowH+58,y)).toFixed(1));
    }
    return '<g><text x="6" y="'+(i*rowH+32)+'" class="bv-ch">'+esc(n)+'</text>'+
      '<text x="6" y="'+(i*rowH+46)+'" class="bv-unit">'+esc(u)+'</text>'+
      '<polyline points="'+pts.join(' ')+'"/></g>';
  }).join('');
  const H=d.chans.length*rowH+34;
  const marks=(d.marks||[]).map(([pct,label])=>{
    const x=pad+(pct/100)*(W-pad-16);
    return '<g class="bv-mark"><line x1="'+x.toFixed(1)+'" y1="4" x2="'+x.toFixed(1)+'" y2="'+(H-28)+'"/>'+
      '<text x="'+(x+4).toFixed(1)+'" y="'+(H-16)+'">'+esc(label)+'</text></g>';
  }).join('');
  const t0=bvWin*30;
  return '<section class="rw-panel bv-sig"><header><h2>时序信号</h2>'+
    '<span class="bv-win">'+t0+' – '+(t0+30)+' s　窗口 30 s</span>'+
    btn('上一段','bvWinPrev','','link')+btn('下一段','bvWinNext','','link')+'</header>'+
    '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(d.chans.length+' 个通道的时序波形')+'">'+
    '<title>'+esc(d.name)+' 的时序信号</title>'+rows+marks+
    '<line class="bv-ax" x1="'+pad+'" y1="'+(H-26)+'" x2="'+(W-16)+'" y2="'+(H-26)+'"/>'+
    '<text x="'+pad+'" y="'+(H-10)+'" class="bv-unit">'+t0+' s</text>'+
    '<text x="'+(W-60)+'" y="'+(H-10)+'" class="bv-unit">'+(t0+30)+' s</text></svg>'+
    hint('波形为演示数据，纵轴不标绝对刻度。事件标记来自 /intervals。')+'</section>';
}
function bvTree(d){
  return '<section class="rw-panel"><h2>文件结构</h2><div class="bv-tree">'+
    d.tree.map(([p,note])=>'<div'+(note?'':' class="is-grp"')+'><code>'+esc(p)+'</code>'+
      (note?'<span>'+esc(note)+'</span>':'')+'</div>').join('')+'</div></section>';
}
/* 分期带：整夜 985 个 epoch 压成一条带，每段按分期上色深浅。 */
function bvHypnogram(d){
  const order=['W','REM','N1','N2','N3'],W=840,H=132,pad=46;
  const n=d.stages.length,cw=(W-pad-10)/n;
  const bars=d.stages.map((s,i)=>{
    const y=18+order.indexOf(s)*22;
    return '<rect class="bv-st s'+s.toLowerCase()+'" x="'+(pad+i*cw).toFixed(1)+'" y="'+y+'" width="'+(cw-1.2).toFixed(1)+'" height="16"><title>'+esc('第 '+(i+1)+' 段 · '+s)+'</title></rect>';
  }).join('');
  const labels=order.map((s,i)=>'<text x="8" y="'+(18+i*22+12)+'" class="bv-ch">'+s+'</text>').join('');
  return '<section class="rw-panel"><h2>整夜分期</h2>'+
    '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="整夜睡眠分期带">'+
    '<title>整夜分期（演示抽样 20 段）</title>'+labels+bars+'</svg>'+
    hint('为了看得清，整夜 985 个 epoch 在这里抽样成 20 段。悬停看每段分期。')+'</section>';
}
function bvPose(d){
  const rnd=bvRand(5),W=420,H=300,pts=[];
  let x=200,y=150,a=0;
  for(let i=0;i<260;i++){
    a+=(rnd()-0.5)*0.9;x+=Math.cos(a)*3.1;y+=Math.sin(a)*3.1;
    if(x<20||x>W-20){a=Math.PI-a;x=Math.max(20,Math.min(W-20,x))}
    if(y<20||y>H-20){a=-a;y=Math.max(20,Math.min(H-20,y))}
    pts.push(x.toFixed(1)+','+y.toFixed(1));
  }
  return '<section class="rw-panel bv-pose"><h2>关键点轨迹</h2>'+
    '<div class="bv-pose-row"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="吻端关键点在视场内的运动轨迹">'+
    '<title>吻端轨迹（180 s）</title><rect class="bv-field" x="10" y="10" width="'+(W-20)+'" height="'+(H-20)+'"/>'+
    '<polyline class="bv-path" points="'+pts.join(' ')+'"/>'+
    '<circle class="bv-start" cx="200" cy="150" r="4"><title>起点</title></circle>'+
    '<circle class="bv-end" cx="'+pts.at(-1).split(',')[0]+'" cy="'+pts.at(-1).split(',')[1]+'" r="4"><title>终点</title></circle></svg>'+
    '<div class="bv-pose-side">'+
    table(['列名','含义','量程'],[
      tr(['<code>snout_x / snout_y</code>','吻端坐标','0 – 420 px']),
      tr(['<code>snout_p</code>','吻端置信度','0 – 1']),
      tr(['<code>tailbase_x / _y</code>','尾基坐标','0 – 300 px']),
      tr(['<code>likelihood</code>','该点可信度','阈值 0.60'])])+
    hint('轨迹为演示数据。置信度低于 0.60 的 1 204 帧在分析前要先剔除。')+
    '</div></div></section>';
}
function bvEvents(d){
  return '<section class="rw-panel"><h2>事件表</h2>'+
    table(d.cols.map(c=>'<code>'+esc(c)+'</code>'),
      d.rows.map(r=>tr(r.map(v=>v===null?'<span class="bv-na">缺失</span>':esc(String(v))))))+
    hint('表中为前 6 行，共 60 行。rt 为空表示该试次无反应，不是缺测。')+'</section>';
}
function bvFastq(d){
  return '<section class="rw-panel"><h2>reads 预览</h2><div class="bv-fastq">'+
    d.reads.map(([h,s,q])=>'<div class="bv-read"><code class="h">'+esc(h)+'</code>'+
      '<code class="s">'+esc(s)+'</code><code class="p">+</code>'+
      '<code class="q">'+esc(q)+'</code></div>').join('')+'</div>'+
    hint('每条 reads 四行：标识、序列、分隔、质量。质量行用 Phred+33 编码，I 最高、, 较低。')+
    '</section>';
}
function bvContigs(d){
  const recs=parseSequenceRecords(d.body);
  return '<section class="rw-panel"><h2>组装结果</h2>'+
    table(['contig','长度','覆盖度','序列开头'],recs.map(r=>{
      const m=/len=(\d+)\s+cov=([\d.]+)/.exec(r.name)||[];
      return tr([esc(r.name.split(/\s/)[0]),esc((m[1]||'—')+' bp'),esc(m[2]||'—'),
        '<code>'+esc(r.seq.slice(0,42))+'…</code>']);
    }))+
    hint('这里是前 2 条，共 18 442 条。完整文件用 FASTA 预览逐条翻。')+'</section>';
}
/* domtblout 的坑：它是空格对齐的，不是 TSV。按 \t 切会得到一整行。
   所以这一页既给解析后的表，也给原文，让人看得见原文长什么样。 */
function bvDomtbl(d){
  return '<section class="rw-panel"><h2>命中列表</h2>'+
    table(d.cols.map(c=>'<code>'+esc(c)+'</code>'),
      d.rows.map(r=>tr(r.map((v,i)=>i===0?'<code>'+esc(String(v))+'</code>':esc(String(v))))))+
    hint('共 2 318 行，这里是按 score 排序的前 5 行。')+'</section>'+
    '<section class="rw-panel"><h2>原文（定宽）</h2>'+
    '<pre class="bv-raw">'+esc(d.body)+'</pre>'+
    hint('列与列之间是空格对齐，列内也允许空格。按制表符切分会把整行当成一列——接入时要按列宽或连续空格切。')+
    '</section>';
}
function bvVotu(d){
  const max=Math.max(...d.tiers.map(t=>t[1])),total=d.tiers.reduce((s,t)=>s+t[1],0);
  const bars=d.tiers.map(([n,v])=>'<div class="bv-bar"><span class="n">'+esc(n)+'</span>'+
    '<span class="t"><i style="width:'+(v/max*100).toFixed(1)+'%"></i></span>'+
    '<span class="v num">'+v.toLocaleString()+'</span>'+
    '<span class="p num">'+(v/total*100).toFixed(1)+'%</span></div>').join('');
  return '<section class="rw-panel"><h2>新颖度分层</h2><div class="bv-bars">'+bars+'</div>'+
    hint('判据是和 ICTV MSL40 的最近参考比平均氨基酸一致度（AAI）。层级越高，越需要人工复核。')+'</section>'+
    '<section class="rw-panel"><h2>聚类表</h2>'+
    table(d.cols.map(c=>'<code>'+esc(c)+'</code>'),
      d.rows.map(r=>tr(r.map((v,i)=>i===0?'<code>'+esc(String(v))+'</code>':
        i===6?'<span class="bv-tier">'+esc(String(v))+'</span>':esc(String(v))))))+
    hint('共 63 938 行，这里是 6 行示例。aai 为与最近参考的平均氨基酸一致度。')+'</section>';
}
function bvMsl(d){
  return '<section class="rw-panel"><h2>分类层级</h2>'+
    '<div class="bv-table-scroll">'+table(d.cols,d.rows.map(r=>tr(r.map(v=>esc(String(v))))))+'</div>'+
    hint('ICTV 只发布 .xlsx，而且列名逐版本会变（MSL38 到 MSL40 改过三处）。接入时要先做一次列名归一化，不能按固定列序读。')+
    '</section>';
}
/* 结构看板：研究员提过，序列比不上的 No-hit 家族要靠结构找线索。
   所以这一页的主角是比对结果，结构图只是让人知道在看哪一段。 */
function bvStruct(d){
  const W=640,H=180;
  const rnd=bvRand(11),pts=[];
  for(let i=0;i<=120;i++){
    const t=i/120;
    const x=40+t*(W-80);
    const y=H/2+Math.sin(t*11)*34*(0.4+rnd()*0.3)+Math.cos(t*4)*18;
    pts.push(x.toFixed(1)+','+y.toFixed(1));
  }
  const motifs=d.motifs.map(([n,pat,a,b])=>{
    const x1=40+(a/604)*(W-80),x2=40+(b/604)*(W-80);
    return '<g class="bv-motif"><rect x="'+x1.toFixed(1)+'" y="'+(H-34)+'" width="'+(x2-x1).toFixed(1)+'" height="12"><title>'+esc(n+' '+pat+' · 残基 '+a+'–'+b)+'</title></rect>'+
      '<text x="'+((x1+x2)/2).toFixed(1)+'" y="'+(H-38)+'">'+esc(n)+'</text></g>';
  }).join('');
  return '<section class="rw-panel bv-struct"><h2>结构与保守基序</h2>'+
    '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="预测结构主链走向与三个保守基序的位置">'+
    '<title>'+esc(d.name)+' 的主链走向示意</title>'+
    '<polyline class="bv-chain" points="'+pts.join(' ')+'"/>'+
    '<line class="bv-ax" x1="40" y1="'+(H-20)+'" x2="'+(W-40)+'" y2="'+(H-20)+'"/>'+
    '<text x="40" y="'+(H-6)+'" class="bv-unit">残基 1</text>'+
    '<text x="'+(W-80)+'" y="'+(H-6)+'" class="bv-unit">604</text>'+motifs+'</svg>'+
    hint('主链走向为示意图，不是可下载的坐标渲染。平均 pLDDT 81.4，两端低置信区已在文件信息里标出。')+
    '</section>'+
    '<section class="rw-panel"><h2>结构比对命中</h2>'+
    table(['参考结构','注释','TM-score','RMSD (Å)','判断'],
      d.hits.map(([id,ann,tm,rms,note])=>tr(['<code>'+esc(id)+'</code>',esc(ann),
        '<b class="num">'+tm.toFixed(2)+'</b>','<span class="num">'+rms.toFixed(1)+'</span>',esc(note)])))+
    hint('TM-score ≥ 0.5 通常认为折叠相同。最后一条 0.41 达不到这条线，所以它只记为局部相似，不写进结论。')+
    '</section>';
}
function bvQpcr(d){
  const max=Math.max(...d.recon.map(r=>r[1]));
  return '<section class="rw-panel"><h2>送检对账</h2><div class="bv-bars">'+
    d.recon.map(([n,v])=>'<div class="bv-bar"><span class="n">'+esc(n)+'</span>'+
      '<span class="t"><i style="width:'+(v/max*100).toFixed(1)+'%"></i></span>'+
      '<span class="v num">'+v+'</span><span class="p"></span></div>').join('')+'</div>'+
    hint('首轮 32 条阴性在复核后全部改判为假阴性，改判依据逐条记在表里。改判后精确率 100%。')+'</section>'+
    '<section class="rw-panel"><h2>回传明细</h2>'+
    table(d.cols.map(c=>'<code>'+esc(c)+'</code>'),
      d.rows.map(r=>tr(r.map((v,i)=>v===null?'<span class="bv-na">未出 Ct</span>':
        i===5&&String(v).includes('改判')?'<span class="bv-flip">'+esc(String(v))+'</span>':esc(String(v))))))+
    hint('共 195 行，这里是 5 行示例。final 列和 call 列不一致的，就是复核改判过的那些。')+'</section>';
}

const BV_VIEW={signal:d=>bvTree(d)+bvSignal(d),psg:d=>bvHypnogram(d)+bvSignal(d),
  pose:bvPose,events:bvEvents,fastq:bvFastq,contigs:bvContigs,domtbl:bvDomtbl,
  votu:bvVotu,msl:bvMsl,struct:bvStruct,qpcr:bvQpcr};

function bvFileView(){
  const back=btn('‹ 返回文件导入','tcellBack','','link');
  if(!bvFile)return page(back+hint('请从文件导入选择一份数据。'));
  const d=bvFile;
  return page(back+title(d.name,d.fmt+' · '+d.scale,
      btn('引用到对话','bvRef',d.id,'link')+btn('下载','bvDownload',d.id,'link'))+
    '<p class="bv-sum">'+esc(d.sum)+'</p>'+
    bvMeta(d)+(BV_VIEW[d.kind]?BV_VIEW[d.kind](d):'')+bvFrom(d));
}
V.bvfile=bvFileView;NAV_PARENT.bvfile='data';NAV_ROUTE.bvfile=1;NAVNAME.bvfile='数据预览';
