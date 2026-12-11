const detailImages={"p1.jpg": {"author": "Rohit Sharma", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:Lysozyme_Protein_Crystal_in_Hanging-Drop_Crystallization.jpg", "title": "Lysozyme Protein Crystal in Hanging-Drop Crystallization.jpg"}, "d1.jpg": {"author": "National Institute of Allergy and Infectious Diseases (NIAID", "license": "CC BY 2.0", "page": "https://commons.wikimedia.org/wiki/File:Colorized_transmission_electron_micrograph_of_monkeypox_virus_particles_(green).jpg", "title": "Colorized transmission electron micrograph of monkeypox virus particles (green).jpg"}, "v2.jpg": {"author": "DrBib", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:DAPI-stained_nuclei_of_HeLa_cells.jpg", "title": "DAPI-stained nuclei of HeLa cells.jpg"}, "s3.jpg": {"author": "Laurens R. Krol", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:Brain-computer_interface_experiment.jpg", "title": "Brain-computer interface experiment.jpg"}, "r1.jpg": {"author": "Dietmar Rabich", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_Kirchspiel,_Dernekamp,_Getreide_bei_Sonnenaufgang_--_2021_--_8812.jpg", "title": "Dülmen, Kirchspiel, Dernekamp, Getreide bei Sonnenaufgang -- 2021 -- 8812.jpg"}};
const toolDetailContent={
  protein:{
    photo:'p1.jpg',alt:'悬滴结晶中的溶菌酶晶体',
    overview:'从编号或序列解读蛋白质功能，按需求设计候选，或以已有蛋白为起点比较定向改造方案。',
  },
  resist:{
    photo:'r1.jpg',alt:'田间作物材料',
    overview:'基因序列分析支持续写、特征提取、序列评分和变异评分。批量处理材料时，可按文件查看分项得分及汇总排名。',
  },
  darkvirome:{
    photo:'d1.jpg',alt:'病毒颗粒的着色透射电镜图',
    overview:'用于阅读和复核已有样本报告。围绕一条候选记录，可以查看报告列出的注释、证据来源和不确定项，也可以比较不同批次的记录。',
  },
  vcell:{
    photo:'v2.jpg',alt:'荧光染色的细胞核',
    overview:'预测细胞群体的扰动响应，使用固定测试划分评测预测模型，或获取用于语言模型评测的多证据问答数据集。',
  },
  sleep:{
    photo:'s3.jpg',alt:'脑机接口实验场景',
    overview:'围绕脑区、神经活动和行为之间的关系，整理实验记录，按时间或分组比较信号，并将统计结果关联到原始片段。',
  },
  lit:{
    graphic:['文献主题','细胞扰动','预测模型','评测方法'],
    overview:'从研究问题出发定位论文，按研究对象、数据来源和方法整理结果，再通过引用查看原文。',
  },
  database:{
    graphic:['数据目录','个人收藏','文件导入','任务结果'],
    overview:'按名称、编号或主题查找已有数据。找到目标记录后可核对版本、预览内容，并引用到当前对话。',
  }
};
// The scene index, input/output table and conversation selector share these records.
function detailScene(name,input,output,turns){return {name,input,output,turns};}
function researcher(text,source=''){return {role:'me',text,source};}
function agentReply(text,headers=[],rows=[]){return {role:'ai',text,headers,rows};}
const detailScenarios={
  protein:[
    detailScene('功能理解','蛋白质编号或氨基酸序列','功能解读与序列依据',[
      researcher('这条是人血红蛋白 α 链。我想在组会上解释它为什么能参与运氧。能把单条 α 链的作用和整个血红蛋白的作用分开讲吗？','UniProt · P69905'),
      agentReply('一条 α 链参与形成一个容纳血红素的口袋。氧分子结合在血红素中心的铁上。成人主要的血红蛋白由两条 α 链和两条 β 链组成，四个亚基各带一个血红素，所以一个四聚体最多可以结合四个氧分子。\n讲协同结合时，可以把镜头从口袋拉回整个四聚体。一个亚基结合氧以后，亚基间的构象变化会影响其他位点的亲和力。'),
      researcher('条目写的是 142 aa，我手里的成熟链却只有 141 aa。是我漏了一个位点吗？'),
      agentReply('两个长度对应不同的序列边界。条目保留了翻译起始的甲硫氨酸，成熟 α 链去掉了这个残基。你的示意图可以标成「成熟链 141 aa」；如果沿用条目的位点编号，再注明编号依据。')
    ]),
    detailScene('候选设计','用途、长度与组成约束','候选序列与 FASTA',[
      researcher('给课堂上的双结构域模型配一段连接肽。两个结构域之间只留了 12 个残基的位置，想让学生直接从序列看出甘氨酸和丝氨酸的重复。给一条就够了。'),
      agentReply('我选了一段可以按 5 + 5 + 2 拆读的序列。前两段都是 GGGGS，末尾再接 GS，便于学生边读边核对长度。',['候选','氨基酸序列','长度'],[['LNK-01','GGGGSGGGGSGS','12 aa']]),
      researcher('课件里我想写“这段连接肽让两个结构域保持活性”，现在有依据吗？'),
      agentReply('目前能核对的是组成：9 个 G、3 个 S，符合你给的长度和重复模式。两个结构域连接后的活性还没有测量。课件可以写「为展示富含 G/S 的连接区而设计」，序列页用 LNK-01.fasta 与课件编号对应。')
    ]),
    detailScene('定向改造','父候选、目标和须保留的约束','候选排名、变化位点与父序列对照',[
      researcher('沿用刚才的 LNK-01，长度固定 12 aa。我想增加丝氨酸，同时保留原候选作对照。给我两个改法，标出哪几位变了。','LNK-01 · v1'),
      agentReply('我保留了原来的三个 S，在原为 G 的位置增加 S。位点从 1 开始计数，按 S 的数量排列。',['候选','序列','相对父序列','S 数'],[['改造 A','GGSGSGGSGSGS','第 3、8 位 G→S','5/12'],['改造 B','GGGSSGGGGSGS','第 4 位 G→S','4/12'],['父候选','GGGGSGGGGSGS','原序列','3/12']]),
      researcher('如果这节课只演示一次替换的影响，该留哪一个？'),
      agentReply('留改造 B 和父候选。两条等长，只有第 4 位不同，学生可以直接算出 S 占比从 25% 变为约 33%。这个排序依据是序列组成，构象和功能还需要独立测量。')
    ]),
    detailScene('批量解读','含多条记录的 FASTA','逐条结果与输入问题清单',[
      researcher('这份课件里有三条候选。能读的先统计组成，有问题的保留编号，我晚点回头改。','linkers.fasta · 3 条记录'),
      agentReply('LNK-A 和 LNK-B 都是 12 aa。LNK-C 的第 3 位是问号，无法判断是哪一种残基。我先把这一行列出来，避免把它当成 G 计数。'),
      researcher('可以，先给前两条的结果。'),
      agentReply('两条有效记录已经按输入编号对齐。等你确认 LNK-C 的原始字符后，可以单独补这一条。',['输入','G 个数','S 个数','结果'],[['LNK-A','9','3','完成'],['LNK-B','7','5','完成'],['LNK-C','—','—','第 3 位待核对']])
    ])
  ],
  resist:[
    detailScene('序列续写','起始 DNA 与期望新增长度','续写边界、完整或新增段 FASTA',[
      researcher('这是教学用的串联重复片段，前 100 bp 已经给你了。按这个模式续写后 100 bp，导出的文件里只放新增段，我还要用原片段做练习。','教学重复片段 · 100 bp'),
      agentReply('输入可以完整拆成五个 20 bp 的重复单元。按同一周期延伸五次，新增 100 bp。拼接预览里的第 101 位是续写起点，下载的 DNA_continuation_100bp.fasta 只包含新增段。'),
      researcher('我还有三个 12 bp 的窗口，每个只想补 8 bp。合并导出后怎么找回每条的边界？'),
      agentReply('按 WIN-A、WIN-B、WIN-C 保留三条 FASTA 记录。完整版本每条 20 bp，第 13 位起是新增段；仅新增段的版本每条 8 bp，编号相同。两份文件都可以按编号和原始窗口对齐。')
    ]),
    detailScene('候选序列评分','候选窗口、统一评分设置','逐条似然、有效长度和失败记录',[
      researcher('这三个作物窗口都是 12 bp。我要在同一模型下比较，请把真正参与打分的长度也写出来，避免误读总分。','candidate_windows.tsv · 3 条'),
      agentReply('按同一设置取每个被评分碱基的平均对数似然。没有加入起始标记，每个窗口有 11 个位置参与评分。前两条已完成，WIN-C 首次执行超时。'),
      researcher('只重试 C，前两条分数保留。把最终顺序给我。'),
      agentReply('补齐后顺序是 A、B、C。这个顺序描述模型在相同设置下对序列的偏好，抗病表型要另查同一材料的观测记录。',['窗口','参与评分','平均对数似然'],[['WIN-A','11 bp','−1.18'],['WIN-B','11 bp','−1.26'],['WIN-C','11 bp','−1.37']])
    ]),
    detailScene('变异效应与注释复核','参考窗口、变异位置、注释与表型记录','参考分、变异分、差值和证据缺口',[
      researcher('沿用上轮 WIN-A。我怀疑第 5 位的替换影响了分数。请只比较 T 改为 A 这一处，顺便看手头证据能不能支持抗病性变化。','WIN-A · 12 bp · v1'),
      agentReply('按窗口内从 1 开始的编号，第 5 位与输入的参考碱基 T 一致。其余位置和评分设置保持相同。',['参考分','变异分','差值（变异减参考）'],[['−1.18','−1.26','−0.08']]),
      researcher('报告里可以写“这个替换降低抗病性”吗？'),
      agentReply('这次能写的是「第 5 位替换后，窗口的平均对数似然下降 0.08」。你引用的是局部窗口，还缺染色体坐标、参考组装版本和可关联的表型记录。证据表里可以先保留这个候选，把基因注释和抗病表型两栏标为待补。')
    ]),
    detailScene('材料分项评分','三份作物材料 FASTA 与评分细则','各维度得分、权重及加权总分',[
      researcher('这三份材料上次只给了总分。我想在组会上解释 B 为什么排在 A 前面，能把各项成绩和权重一起列出来吗？','作物材料_A.fasta、作物材料_B.fasta、作物材料_C.fasta'),
      agentReply('按这批任务保存的模拟细则，B 得 91 分，A 得 82 分。下面按总分排序。',['材料','表型匹配 40%','证据支持 30%','预测一致 20%','输入质量 10%','总分'],[['B','95','90','88','84','91'],['A','85','80','75','90','82'],['C','70','78','80','86','76']]),
      researcher('B 的输入质量还低了 6 分，这一项抵消了多少？'),
      agentReply('输入质量让 B 少了 0.6 个加权分。其余三项分别多出 4、3 和 2.6 分，合起来正好多 9 分。汇报时把这张表标为「模拟材料评分」，保留各项权重，便于和窗口的序列似然区分。')
    ]),
    detailScene('特征提取','已选窗口与模型层','逐位置特征数组与编号索引',[
      researcher('我想自己画这三个教学窗口的特征图。刚才的评分 CSV 每条只有一个数，能给我逐位置的表示吗？','WIN-A、WIN-B、WIN-C · v1'),
      agentReply('可以另取同一模型层的特征，保留窗口 ID、输入方向和 token 到碱基位置的映射。你希望按位置对齐，还是把每个窗口汇总成一个向量？'),
      researcher('按位置对齐。我想先看第 5 位，别先求平均。'),
      agentReply('特征预览按「窗口 → 位置 → 特征维度」组织。NPZ 保存数组，索引表把三个窗口的第 5 位分别映射到对应行，特殊标记单列。在同一层上比较这些行即可；如果改用别的层，记得在图注中保留层号。')
    ])
  ],
  darkvirome:[
    detailScene('样本报告导入与校验','已授权的 JSON 报告和样本清单','导入摘要、重复项和缺失字段',[
      researcher('这是上一批的脱敏报告，我手里的交接清单上有两个样本。先帮我核对哪份能入库，免得周会报错数。','批次 B07 · 样本清单、两份 JSON'),
      agentReply('清单里有 S01 和 S02。第一份报告标记为 S01，里面有两个相同的记录编号；第二份的样本字段为空，文件名虽含 S02，还缺少能确认归属的字段。'),
      researcher('先登记能确认的部分，第二份等交付方确认。那两行重复记录保留原始位置。'),
      agentReply('S01 已登记为一份报告，重复编号只计一次。两处原始行号都保留在校验摘要里，后续可以回查。',['报告','处理结果','复核入口'],[['S01 · v2','已登记，1 组重复','记录 R03 · 第 4、7 行'],['未标识 · v2','待确认样本','报告头 · sample_id 为空']])
    ]),
    detailScene('注释溯源与版本复核','样本、记录编号及报告版本','带出处的注释对照与复核备注',[
      researcher('上周报告里 R17 写的是“待判定”，新版汇总表却有分类标签。请对照两版，找出这个标签的出处，我要决定能不能写进结果段。','S01 · R17 · 报告 v1 / v2'),
      agentReply('两份报告指向同一条记录。v1 的分类栏为「待判定」。v2 增加了一条模型预测标签，参考注释字段仍为空。变化发生在报告的预测注释栏。',['版本','原报告位置','记载'],[['v1','R17 / 分类','待判定'],['v2','R17 / 预测注释','有标签，来源标为模型预测'],['v2','R17 / 参考注释','未提供']]),
      researcher('请把这个差别留给下一位复核人，导出时也要能查回旧版。'),
      agentReply('复核摘要写为「v2 新增模型预测标签，参考注释尚缺，分类待复核」。条目同时保留 S01、R17 和两个版本的原报告位置。这样即使再次更新报告，也能追溯本轮判断。')
    ])
  ],
  vcell:[
    detailScene('扰动响应预测','对照 H5AD 与药物条件','预测 H5AD、表达矩阵和分析摘要',[
      researcher('用数据库里这份未处理的 T 细胞预测药物 A1 扰动后的表达。我要把结果接到下游分析里，请保留基因名和细胞亚型，先告诉我 CD4 记忆 T 细胞有什么变化。','T_cells_control.h5ad · 数据库 · v1'),
      agentReply('预测任务已经完成。T_cells_drug_A1_predicted.h5ad 里有 256 份预测表达谱、8 个基因和 3 个细胞亚型。按 CD4 记忆 T 细胞筛选，IL7R 对照平均表达为 1.5，预测均值为 2.7，差值为 +1.2。'),
      researcher('我下载后要继续按亚型做图。这个文件里哪一层适合画表达图？能把每一行都对应回一个处理前的细胞吗？'),
      agentReply('画预测表达时读取 X 里的归一化表达值，用 obs 中的细胞亚型分组，用 var 中的基因标识找列。256 行是模型生成的预测表达谱。这次对照和预测按群体比较，无法用行号推断某个原始细胞处理前后的变化。')
    ]),
    detailScene('表达分布对比','同尺度的两份 H5AD、亚型与基因','分箱占比、组内细胞数与差值',[
      researcher('刚才看到 IL7R 的均值从 1.5 到 2.7。我想知道是少数细胞特别高，还是整个分布都变了。用 CD4 记忆 T 细胞举例，两份文件的细胞数不一样。','T_cells_control.h5ad、T_cells_drug_A1_predicted.h5ad'),
      agentReply('我会在两份文件中分别筛选这个亚型，取相同尺度的 IL7R 表达列。对照有 100 个细胞，预测有 80 份表达谱。用相同分箱算各自组内占比，就能比较分布，也无需逐个配对。'),
      researcher('把零表达单列，再按 2 和 4 分开。每个区间的数量也给我，我想核对分母。'),
      agentReply('两组按相同的归一化尺度分别统计。表达值大于 2 的占比从 25% 升到 50%，中、高两个区间的占比都增加了。两组样本量不同，下面每一列都用本组总数作分母。',['IL7R 表达区间','实测对照 · 100 个','扰动预测 · 80 份'],[['等于 0','40%（40）','20%（16）'],['大于 0 至 2','35%（35）','30%（24）'],['大于 2 至 4','20%（20）','35%（28）'],['大于 4','5%（5）','15%（12）']])
    ]),
    detailScene('扰动模型标准评测','模型版本、固定测试划分与基线','分项成绩、同版排名与基线对照',[
      researcher('我们把模型升到了 v0.4。之前整体表达误差很好看，但遇到新药时总预测得接近对照。请在固定的未见扰动划分上跟均值基线比一次，特别看真正变化的基因。','待评模型 v0.4 · 固定测试划分'),
      agentReply('这轮使用同一组留出条件、同一套基因和预处理。示例成绩中，模型的整体误差略低，在变化基因上的差距更明显。',['指标','模型 v0.4','均值基线'],[['表达均方误差 ↓','0.19','0.20'],['前 50 个差异基因重叠 ↑','18/50','9/50'],['上述 18 个重叠基因方向一致','14/18','—']]),
      researcher('那我能把它排到旧榜单第二名之前吗？旧榜单留出的是供体。'),
      agentReply('两张榜检验的是不同问题。这轮示例在「未见扰动」同版 4 个提交中排第 2。旧榜检验换供体后的表现，需让 v0.4 在那套固定划分上再跑一次，才能和旧榜第二名比较。')
    ]),
    detailScene('获取多证据问答评测集','研究问题与评测集版本','配对样题、证据、答案和评分说明',[
      researcher('我想测语言模型会不会用新增的生物证据修正答案。有没有那种题干不变、只改变给模型看的材料的题？最好能做两两对照。'),
      agentReply('可以用公共数据集里的「药物敏感性比较」。同一化合物下比较两个细胞模型，保留相同案例编号、题干和选项，改变可见证据。目录还提供「基因依赖性判断」和「细胞因子轴识别」两类问题。'),
      researcher('给我看同一道题的两个版本。我想知道新增证据具体落在哪，不要把标准答案放进模型输入。'),
      agentReply('以目录中的演示题 D1 为例，两个版本都问「哪个细胞模型更敏感」。配对时按案例编号取两条记录，把参考答案留在评分端。',['条件','模型可见的材料'],[['仅转录响应','模型 A 的转录变化幅度大于 B。'],['增加匹配参考历史','保留前述材料，并补充开发集参考化合物中 B 的敏感反应更常见。']])
    ])
  ],
  sleep:[
    detailScene('小鼠视觉决策与试次历史','试次表、动物编号与刺激条件','按动物汇总的选择概率和分析说明',[
      researcher('这是视觉决策实验的试次表。上一轮选了左边，小鼠下一轮是不是更容易再选左？刺激本身也会影响选择，请帮我把这两个因素分开。','visual_trials.csv · 6 只小鼠'),
      agentReply('我会在当前刺激相同的试次内，按上一轮选左或选右分组，先算每只小鼠本轮选左的概率，再按动物汇总。每次会话的首个试次没有可用的上一轮。你希望纳入漏答后的试次吗？'),
      researcher('上一轮漏答就排除，先看低对比度条件。别把几千个试次当成几千只小鼠。'),
      agentReply('按这个范围，6 只小鼠的等权平均选左概率分别为 57%（上轮选左）和 49%（上轮选右），相差 8 个百分点。其中 4 只差值为正。报告可以写「在这批低对比度试次中观察到重复选择倾向」，并附每只小鼠的差值，让读者看到个体差异。')
    ]),
    detailScene('斑马鱼神经活动与行为对齐','全脑活动、游动事件与共同时间基准','事件对齐曲线、样本范围及校验记录',[
      researcher('这段斑马鱼记录里，游动前后有一片区域明显变亮。帮我看信号究竟在游动前就开始升高，还是行为和成像时间戳没对上。','fish_03.nwb · 成像、游动事件'),
      agentReply('两个时间轴的起点不同。我先用共同同步标记校正，再把每次游动开始设为 0 秒。32 个事件里有 4 个靠近记录边界，缺少完整的事件前窗口。'),
      researcher('那就用剩下 28 个。把事件前后同样长的一段列出来，先别解释成脑区在驱动行为。'),
      agentReply('在该个体的 28 个完整事件中，所选区域在游动后窗口的平均荧光变化更高。报告附上了共同时间轴和排除的事件编号，便于回看原始片段。',['相对游动开始','平均 ΔF/F'],[['−1 至 0 秒','0.02'],['0 至 1 秒','0.08']])
    ]),
    detailScene('睡眠阶段比较','信号、睡眠分期及个体编号','分期统计与有效记录时长',[
      researcher('两晚记录中，第二晚的非快速眼动睡眠更长。请比较该阶段的慢波功率，别让记录时间长的那晚把平均值拉偏。','两晚脑电记录 · 分期标签'),
      agentReply('我会切成等长的有效片段，剔除有伪迹的区间，先算每只动物每晚的阶段均值。同一只动物两晚都有合格片段才进入配对比较。'),
      researcher('先把纳入范围给我，只有一晚有效的也要能找回来。'),
      agentReply('6 只动物中有 5 只两晚都有有效片段。配对样本按个体等权汇总，慢波功率从第一晚的 31 增到第二晚的 35 μV²。第 6 只第二晚的有效片段为零，已在排除表保留编号；图里每条连线对应同一只动物。')
    ])
  ],
  lit:[
    detailScene('围绕问题检索文献','研究对象、问题和纳入条件','论文、出处与入选理由',[
      researcher('我在写虚拟细胞的立项背景。只想找两类论文：一类从未处理细胞预测处理后表达，另一类专门检验模型换条件后还能不能用。先从项目资料里找。'),
      agentReply('项目资料里有两篇直接对应。做预测的工作适合放在方法段，专门评测的工作适合用来说明为什么需要留出条件。',['资料','可回查的出处','与问题的关系'],[['SCALE','arXiv:2603.17380 · 方法部分','从对照细胞群体预测扰动后分布'],['VCBench','arXiv:2604.27646 · 图 1','按细胞背景、扰动或数据集构造留出评测']]),
      researcher('目录里还有一篇多证据问答研究，需要一起放在这里吗？'),
      agentReply('如果这段聚焦表达矩阵预测，前两篇就够了。第三篇（arXiv:2610.16346）研究给语言模型不同证据时，它如何回答固定问题。可以把它放在「语言模型如何使用生物证据」一节，读者能区分两种评测对象。')
    ]),
    detailScene('方法比较与出处核对','候选论文及关心的指标','按问题组织的方法对照与引用位置',[
      researcher('同事想用一个“平均表达预测得准”的例子来证明模型能识别不同扰动。我觉得这两件事不一样。帮我从这两篇资料里梳理可以引用什么。','扰动预测论文、标准评测论文'),
      agentReply('预测论文的方法部分解释了为什么比较群体表达分布。标准评测论文的评测设计进一步区分了整体误差、变化基因以及能否匹配正确扰动。只报整体误差，无法回答第三个问题。'),
      researcher('帮我写成评审会上能直接读的一段，两处依据分别留出来。'),
      agentReply('「我们先检验预测群体与实测群体的表达是否接近，再检验同一模型能否区分不同扰动。前者用整体误差描述；后者还需要在留出条件下检查变化基因的方向和扰动匹配结果，并和简单基线比较。」第一句的群体设定可回查预测论文的方法部分，第二句的指标拆分可回查评测论文图 1 及指标说明。')
    ])
  ],
  database:[
    detailScene('公共编号与快照核对','外部编号、条目链接或已收藏的引用','来源条目、文件状态与可复用版本',[
      researcher('我在收藏里放过 P69905 的网页。现在要在项目里重复做序列解读，直接引用这个收藏能固定住当时的序列吗？','P69905 · 收藏的公共链接'),
      agentReply('这条收藏目前指向公共条目，记录的是链接。要固定输入，可以从来源获取一次 FASTA，把取得的序列保存为项目快照，后续分析引用这份快照的版本。'),
      researcher('同名的解读报告也在结果里。怎么核对我引用的是序列本身？'),
      agentReply('先查外部编号，再看文件格式和来源。序列快照可以预览 FASTA 标题及氨基酸；解读报告来自分析任务，里面是功能说明。',['记录','预览时核对','用途'],[['P69905.url','来源网页地址','回查公共条目'],['P69905.fasta','所保存的序列与版本','作为分析输入'],['功能解读报告','正文与来源引用','复核已有结论']])
    ]),
    detailScene('公共评测集检索','研究问题或系列名称','匹配的评测集、样题和获取入口',[
      researcher('我想用刺激后的转录响应，让模型从四个选项里判断细胞因子轴。公共目录里有好几个细胞相关的评测集，帮我找对那一个。'),
      agentReply('匹配的是「细胞因子轴识别」。目录列出 110 个案例、440 个证据条件实例，每题在 4 条候选轴中选择。参考答案来自实验刺激记录对应的配体–受体轴。'),
      researcher('为什么 110 个案例有 440 个实例？做样例预览时我该看哪两行？'),
      agentReply('同一案例会在不同证据条件下出现。先在抽样预览里找相同 case_id 的两行，例如 C1：一行给出匿名转录响应，另一行还提供过程注释。并排核对证据字段，就能看到题干和选项相同、模型拿到的材料有何变化。')
    ]),
    detailScene('个人文件与历史产物检索','样本、文件格式、任务或来源对话','输入与结果的版本、来源及引用位置',[
      researcher('我记得做过一次 T 细胞药物 A1 的预测。现在搜到两个 h5ad，怎么判断哪个是没处理过的输入，哪个是可以交给同事的预测结果？'),
      agentReply('按来源对话「T 细胞药物扰动预测」核对，任务引用的是对照文件，另一个文件登记在任务结果里。',['文件','在任务中的角色'],[['T_cells_control.h5ad','数据库引用的对照输入 · v1'],['T_cells_drug_A1_predicted.h5ad','药物 A1 扰动后的预测表达矩阵']]),
      researcher('我要在新对话里重新预测另一个条件。这次应该引用哪个？'),
      agentReply('引用 T_cells_control.h5ad 的 v1。先在预览里核对 obs 的分组和细胞类型，再看 X 的表达尺度。T_cells_drug_A1_predicted.h5ad 是上一轮结果，适合用于比较两个条件的预测分布。')
    ])
  ]
};
let currentDetailTool=sessionStorage.getItem('tool-detail-key')||'protein';
let detailSceneIndex=0;
actions.toolDetail=key=>{currentDetailTool=key;detailSceneIndex=0;sessionStorage.setItem('tool-detail-key',key);go('tooldetail');};
actions.toolShelfBack=()=>go('shelf');
function detailVisual(d){
  if(d.graphic)return '<figure class="td-catalog-fig" aria-label="'+d.graphic.join('、')+'"><b>'+d.graphic[0]+'</b>'+d.graphic.slice(1).map(s=>'<span>'+s+'</span>').join('')+'</figure>';
  const photo=detailImages[d.photo];
  return '<figure class="td-photo"><img src="'+(location.pathname.includes('/mvp/')?'../':'')+'assets/cases/'+d.photo+'" alt="'+esc(d.alt)+'"><figcaption><a target="_blank" rel="noopener" href="'+esc(photo.page)+'" title="'+esc(photo.author+' · '+photo.license)+'">'+esc(photo.author.replace('&amp;','&'))+' · '+esc(photo.license)+'</a></figcaption></figure>';
}
function detailTranscript(scene){
  return scene.turns.map((m,index)=>{
    if(m.role==='me')return '<div class="turn turn-me" aria-label="用户"><div class="turn-b">'+
      (m.source?'<span class="td-chat-source">'+esc(m.source)+'</span>':'')+esc(m.text)+'</div></div>';
    return '<div class="turn turn-ai" aria-label="端砚回复"><div class="turn-b"><span class="td-speaker">端砚</span>'+
      '<details class="cot" open><summary class="cot-t">执行过程 <span class="t-xs mut2">3 步</span></summary><div class="cot-b">'+
      cotRow({k:'ctx',n:'核对输入',d:scene.turns[index-1]?.source||scene.input})+
      cotRow({k:'exec',n:scene.name,d:scene.turns[index-1]?.text})+
      cotRow({k:'out',n:'整理结果',d:m.headers.length?'按'+m.headers.join('、')+'整理 '+m.rows.length+' 条记录。':scene.output})+'</div></details>'+
      m.text.split('\n').map(line=>'<p class="turn-p">'+esc(line)+'</p>').join('')+
      (m.headers.length?table(m.headers.map(esc),m.rows.map(row=>tr(row.map(esc)))):'')+window.replyToolLabels({usedTools:[currentDetailTool]})+'</div></div>';
  }).join('');
}
actions.detailExample=(id,button)=>{
  const panel=document.getElementById('td-transcript'),index=Number(id);
  const scene=detailScenarios[panel?.dataset.tool]?.[index];
  if(!scene)return;
  detailSceneIndex=index;
  panel.innerHTML=detailTranscript(scene);
  panel.setAttribute('aria-label',scene.name+'示例对话');
  for(const item of document.querySelectorAll('.td-scene-switch button'))item.setAttribute('aria-pressed',String(item.dataset.id===id));
  if(!button.closest('.td-scene-switch')){
    document.querySelector('.td-scene-switch button[aria-pressed="true"]').focus({preventScroll:true});
    document.querySelector('.td-examples').scrollIntoView({block:'start'});
  }
};
V.tooldetail=()=>{
  const t=sceneTools.find(tool=>tool.key===currentDetailTool)||sceneTools[0],d=toolDetailContent[t.key];
  const scenes=detailScenarios[t.key],scene=scenes[detailSceneIndex]||scenes[0];
  return page('<article class="td-sheet"><nav>'+btn('‹ 返回专家工具','toolShelfBack','','back')+btn('添加到对话','chooseTool',t.key,'primary')+'</nav>'+
    '<header class="td-hero"><div class="td-id"><span class="td-icon">'+toolIcon(t.key)+'</span><div><h1>'+esc(t.zh)+'</h1><p>'+esc(t.en)+'</p><small>'+esc(toolTaxonomy[t.key]?.group||'通用工具')+'</small></div></div>'+detailVisual(d)+'</header>'+
    '<section><h2>概述</h2><p>'+esc(d.overview)+'</p></section><section><h2>使用场景与输入输出</h2>'+table(['使用场景','输入','输出'],scenes.map((s,i)=>tr([btn(s.name,'detailExample',String(i),'link'),esc(s.input),esc(s.output)])))+'</section>'+
    '<section class="td-examples"><header><h2>场景示例对话</h2><small>模拟对话与结果</small></header>'+
    '<div class="td-scene-switch" role="group" aria-label="选择场景示例">'+scenes.map((s,i)=>'<button type="button" data-rw="detailExample" data-id="'+i+'" aria-controls="td-transcript" aria-pressed="'+(s===scene)+'">'+esc(s.name)+'</button>').join('')+'</div>'+
    '<div class="chat-flow td-chat" id="td-transcript" role="region" aria-label="'+esc(scene.name)+'示例对话" data-tool="'+t.key+'">'+detailTranscript(scene)+'</div></section></article>');
};
NAV_PARENT.tooldetail='shelf';NAVNAME.tooldetail='工具详情';NAV_ROUTE.tooldetail=1;
