/* 端砚 MVP · 数据层（2026-12-03）

   MVP 要验的是三件事，别的都不要：
     1 agent 打包成工具，能自动调用，也能 @ 调用
     2 对话按方向分类，不要课题项目、不要工作台
     3 五个方向各有一个专家，在输入框左下选

   完整版（课题 / 规格书 / 候选库 / 对账改判 / 成稿）留在 full-v3 那个标签上，
   这里一行都不抄过来——MVP 测的是「研究员愿不愿意对着数据在这儿干活」，
   不测「愿不愿意管课题」。

   规矩和完整版一样：没有的能力照实说，没有的数不编。 */

/* ── 五个专家 ──────────────────────────────────────────────
   专家就是用户看到的那一层。「方向 / 模式」这个词不出现在界面上。

   eats   这个专家吃什么形状的数据——它决定了入口问什么
   from   端砚现在真能从哪儿把这种数据拿进来；空数组表示还接不进来
   asks   研究员真会打出来的短句，一句一件事
   tools  这个专家手上有哪些 agent 工具
   gaps   这个方向还做不了的，照实列 */
const EXPERTS=[
 {k:'protein', n:'蛋白质设计', who:'改残基、从头设计结合蛋白',
  cues:['蛋白','序列','突变','残基','结构','折叠','Tm','ΔΔG','结合','亲和','改造','抗体','酶'],
  eats:'序列、突变与实测分数、结构',
  from:[['cand','一批突变与实测分数','csv / 粘贴'],
        ['seq','序列','FASTA'],
        ['struct','结构','PDB / mmCIF']],
  asks:[{q:'这 11 条实测里能不能找出组合突变',d:'把这批实测按位点和组合拆开，挑出一起出现才变好的那几对',s:'grid'},
        {q:'把 B-2409 的结果导进来，重新排个序',d:'把外部结果并进候选库，按同一个指标重排',s:'table'},
        {q:'这一轮和上一轮比，ΔTm 的中位数动了多少',d:'两轮的分布画在一起，给出中位数和移动量',s:'curve'},
        {q:'结合界面上哪几个残基最保守',d:'沿序列标出保守度，圈出界面上那几个位点',s:'seq'},
        {q:'从 R5 选 24 条测 ΔTm',d:'按当前打分取前 24 条，给出送检清单',s:'list'},
        {q:'R59 这个位点还有没有空间',d:'列出这个位点已试过的替换和还没试的',s:'site'}],
  pickAt:4,
  tools:['序列解读','结构预测','ΔΔG 预测','逆折叠设计','自洽回折校验','同源检索','文献检索'],
  gaps:[]},

 {k:'darkvirome', n:'暗病毒', who:'从宏转录组里挖新病毒，说清楚新到什么程度',
  cues:['病毒','vOTU','宏转录组','RdRp','噬菌体','新颖度','科级','ICTV'],
  eats:'组装结果、vOTU 表、丰度矩阵',
  from:[],
  asks:[{q:'这批 vOTU 里哪些是科级新',d:'按 ICTV 参考比对，分出种/属/科级新',s:'tree'},
        {q:'召回率比最强基线高多少',d:'和最强基线并排给出召回率和差值',s:'curve'},
        {q:'按 90% aa identity 聚类，定到种级',d:'按 90% aa identity 聚类，给出每簇代表序列',s:'grid'},
        {q:'RdRp 结构比对能补出多少条发散序列',d:'用结构比对补序列筛漏掉的发散序列',s:'struct'},
        {q:'新颖度分层和 ICTV 参考对一遍',d:'把分层结果和参考逐条对一遍，列出不一致的',s:'table'},
        {q:'挑 200 条做 RT-PCR 验证',d:'按新颖度和丰度挑一批，给出引物设计清单',s:'list'}],
  pickAt:5,
  tools:['文献检索'],
  gaps:['宏转录组组装与分箱','RdRp 识别（序列筛 + 结构比对补发散序列）',
        '90% aa identity 聚类定种级，按 ICTV 参考比新颖度']},

 {k:'vcell', n:'虚拟细胞', who:'预测扰动下细胞怎么变，并证明比简单基线强',
  cues:['单细胞','扰动','表达矩阵','基线','细胞系','留出集','转录组','baseline'],
  eats:'单细胞表达矩阵、扰动清单、基线',
  from:[],
  asks:[{q:'这个扰动的预测和 mean baseline 比怎么样',d:'和 mean baseline 并排，给出每个指标的差值',s:'curve'},
        {q:'哪些扰动模型预测得最不准',d:'按误差排序，列出预测最差的那些扰动',s:'table'},
        {q:'留出集是按扰动划的还是按细胞划的',d:'说清当前划分方式，并指出会不会泄漏',s:'grid'},
        {q:'把 K562 和 HepG2 的结果分开看',d:'按细胞系拆开，各自给一份结果',s:'table'},
        {q:'差异表达基因里有几个在已知通路上',d:'把差异基因映射到通路上，给出命中数',s:'tree'},
        {q:'换成 linear baseline 再跑一遍',d:'换一个基线重跑，并和上一次对比',s:'curve'}],
  pickAt:5,
  tools:['文献检索'],
  gaps:['单细胞图谱取数与细胞系／批次锁定','按扰动划留出集（按细胞划会泄漏）',
        'mean / linear 基线要能在产品里跑出来']},

 {k:'resist', n:'抗病基因簇', who:'从种质里找能识别效应子的抗病基因',
  cues:['抗病','NLR','NB-LRR','效应子','种质','基因簇','HR','表型','抗性'],
  eats:'基因组区间、NLR 注释、表型记载表',
  from:[],
  asks:[{q:'这个区间里有几个完整的 NB-LRR',d:'在这个区间里找出完整结构域并给出位置',s:'seq'},
        {q:'没出 HR 的那些，是不识别还是没表达',d:'把表达量和表型并排，分出不识别还是没表达',s:'table'},
        {q:'比现有注释多找到几个',d:'和现有注释逐条比对，列出新增的那些',s:'table'},
        {q:'把这 12 份种质的共线性对一下',d:'把多份种质对齐，给出共线性区块',s:'grid'},
        {q:'效应子谱和抗性表型能不能对上',d:'把效应子谱和抗性表型对上，给出配对',s:'grid'},
        {q:'挑 8 个位点做瞬时表达验证',d:'按证据强度排序，给出验证清单',s:'list'}],
  pickAt:5,
  tools:['文献检索'],
  gaps:['基因组区间与共线性分析','NLR 位点预测与人工策展',
        '表型记载与分级的回传格式']},

 {k:'sleep', n:'睡眠状态', who:'自动分期或事件检测，并证明达到人类水平',
  cues:['睡眠','分期','PSG','N1','N2','REM','脑电','评分者','一致率','epoch'],
  eats:'PSG 记录、分期标注、评分者信息',
  from:[],
  asks:[{q:'N1 的一致率为什么这么低',d:'拉出这一期的混淆矩阵，指出错在哪一类',s:'grid'},
        {q:'跟评分者间一致性比差多少',d:'和评分者间一致性并排，给出差值',s:'curve'},
        {q:'把五分期混淆矩阵拉出来',d:'按五分期给出完整混淆矩阵',s:'grid'},
        {q:'哪些受试者的记录整夜都对不齐',d:'按受试者汇总一致率，列出整夜偏低的',s:'table'},
        {q:'挑分歧最大的 20 段给人工复核',d:'挑出分歧最大的片段，给出复核清单',s:'list'},
        {q:'换一个中心的数据再测一遍',d:'换一个中心的数据重测，并和本次对比',s:'curve'}],
  pickAt:4,
  tools:['文献检索'],
  gaps:['多中心 PSG 与可穿戴取数','逐 epoch 分期与五分期混淆矩阵',
        '人工评分队列']}
];
const EXPERT_DEF=EXPERTS[0];
/* 可以不选专家。不选时 expertBy 给 null，界面走通用那一路。 */
function expertBy(k){return k?(EXPERTS.find(x=>x.k===k)||null):null}
function expertName(k){const e=expertBy(k);return e?e.n:'通用'}

/* 不选专家时，按关键词猜这句话属于哪个方向。
   这是数词，不是意图模型——所以界面上写「按关键词猜」，让人知道它的成色。 */
function guessExpert(text){
 const t=String(text||'');if(!t)return null;
 let best=null,hi=0;
 EXPERTS.forEach(e=>{
  const n=(e.cues||[]).filter(w=>t.indexOf(w)>=0).length;
  if(n>hi){hi=n;best=e}
 });
 return hi?best:null;
}

/* ── agent 工具 ────────────────────────────────────────────
   「agent 打包成工具」这件事，落下来就是：每个 agent 有名字、吃什么、吐什么、
   什么时候会被自动叫起来。auto 是自动触发的词，用户 @ 它也能直接叫。

   who 标明它是不是一个 agent（多步推理 + 自己调别的工具），
   还是一个单步工具——这两种在界面上要分得开，因为等待时间差一个量级。 */
const AGENTS=[
 {k:'engineer', n:'蛋白改造', kind:'agent', expert:'protein',
  eats:'野生型 + 想提升的方向（可带候选 / 锚点 / 实测分数）',
  outs:'一批突变体，排好序',
  auto:['改造','突变','提升','组合','定向进化','优化'],
  slow:true, wired:false,
  note:'多步推理，自己会调下面那些工具'},
 {k:'parse', n:'序列解读', kind:'tool', expert:'protein',
  eats:'一条序列', outs:'功能解读与保守性',
  auto:['这条序列','什么功能','解读','保守'], wired:false},
 {k:'fold', n:'结构预测', kind:'tool', expert:'protein',
  eats:'序列 / 复合物定义', outs:'结构 + 置信度',
  auto:['结构','折叠','ipTM','复合物'], slow:true, wired:false},
 {k:'ddg', n:'ΔΔG 预测', kind:'tool', expert:'protein',
  eats:'结构 + 突变', outs:'ΔΔG',
  auto:['稳定性','ΔΔG','Tm','热'], wired:false},
 {k:'design', n:'逆折叠设计', kind:'tool', expert:'protein',
  eats:'结构', outs:'序列',
  auto:['从头设计','生成序列','逆折叠'], wired:false},
 {k:'recheck', n:'自洽回折校验', kind:'tool', expert:'protein',
  eats:'设计序列', outs:'自洽 RMSD',
  auto:['回折','自洽','幻觉'], wired:false},
 {k:'homo', n:'同源检索', kind:'tool', expert:'protein',
  eats:'序列', outs:'同源序列与比对',
  auto:['同源','进化','MSA'], wired:false},
 /* 这两个不认研究对象，哪个专家都能用 */
 {k:'lit', n:'文献检索', kind:'tool', expert:'*',
  eats:'一个问题', outs:'带出处的证据',
  auto:['文献','有没有人做过','发表','综述'], wired:false},

];
/* 没选专家时只剩那两个不认研究对象的工具 */
function mvAgentsFor(k){return AGENTS.filter(a=>(k&&a.expert===k)||a.expert==='*')}
function agentBy(k){return AGENTS.find(a=>a.k===k)}

/* 哪些工具会被这句话自动叫起来。
   只按词命中——MVP 里没有真的意图模型，所以**不假装有**：
   界面上写明「按关键词判断」，让人知道这是个什么成色的判断。 */
function agentsAuto(text,expertK){
  const t=String(text||'');
  const k=expertK||(guessExpert(t)||{}).k||null;
  return mvAgentsFor(k).filter(a=>(a.auto||[]).some(w=>t.indexOf(w)>=0));
}

/* ── 示例对话 ──────────────────────────────────────────────
   按方向分组。内容是示例，界面上标着「示例」，不冒充真实记录。 */
const MVP_SESSIONS=[
 {id:'s1',k:'protein',title:'barnase 界面热稳定性改造',at:'今天 09:40',n:12},
 {id:'s2',k:'protein',title:'R59 位点还能不能再推',at:'昨天 16:22',n:7},
 {id:'s3',k:'protein',title:'这 11 条实测找组合突变',at:'昨天 10:05',n:4},
 {id:'s4',k:'darkvirome',title:'水稻根际 vOTU 新颖度分层',at:'12-01 14:30',n:9},
 {id:'s5',k:'vcell',title:'K562 扰动预测和基线比',at:'11-28 11:12',n:5},
 {id:'s7',k:'resist',title:'这个区间里有几个完整的 NB-LRR',at:'11-27 09:18',n:3},
 {id:'s6',k:'sleep',title:'N1 一致率为什么低',at:'11-26 20:40',n:6}
];
