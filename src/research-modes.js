/* 研究方向（模式）与候选类型。2026-12-01 ── 期三 + 期四

   为什么要这一层：五个方向（抗病基因簇 / 暗病毒 / 虚拟细胞 / 蛋白质设计 / 睡眠状态）
   的流程是同构的——立题、取数、生成候选、排序挑选、送验证、回传对账、成稿——
   但变的有四件事：规格书模板、候选类型、验证通道、对照来源。
   所以模式不是五套产品，是这四件事的一张表。

   模式挂在课题上，不挂全局：一个人同时跟两个方向的课题是常态，
   全局开关会让他每切一次课题就要再切一次模式。
   侧栏也不按模式改——流程相同，换导航只会让人重新找路。

   三条红线：
   1. 这个产品还没有的能力，写明没有（miss），不编一个工具名填上去。
   2. 对照值都带出处。没出处的数不写进对照。
   3. 别的方向没有候选数据，就让界面照实说「还没有数据」，不拿蛋白那条线的数去顶。 */

/* ── 候选类型（期三）────────────────────────────────────────────
   候选过去写死成「分子变体」：ID 是 V-001，认它靠 mut/muts，详情页画的是突变。
   但暗病毒那条线的候选是 vOTU，虚拟细胞是扰动条件，睡眠是一段记录——
   它们都不是分子。这张表定三件事：叫什么、ID 怎么编、除了 ID 还靠什么认出它。 */
const CANDKIND={
 variant:{n:'变体',    unit:'条', pre:'V',    mk:'突变',
   /* 谱系会把突变集合并成 muts，单点的时候 mut 和 muts 一样 */
   of:c=>((c.muts&&c.muts.length?c.muts.join('/'):c.mut)||'—')},
 cluster:{n:'基因簇',   unit:'个', pre:'BGC', mk:'座位',     of:c=>c.locus||'—'},
 votu:   {n:'vOTU',    unit:'个', pre:'vOTU', mk:'分类归属', of:c=>c.taxon||'—'},
 perturb:{n:'扰动条件', unit:'个', pre:'PTB', mk:'扰动',     of:c=>c.pert||'—'},
 segment:{n:'记录段',  unit:'段', pre:'SEG', mk:'受试者-夜', of:c=>c.subj||'—'}
};

/* ── 五个方向（期四）────────────────────────────────────────────
   fields   规格书模板用哪些字段（都在 FIELD 里登记过，带单位和方向）
   bl       对照来源：这个方向的「达标」跟谁比，以及那个数的出处
   verify   送验证连到哪
   tools    这个方向用得上的工具名；null = 全站工具都算（只有蛋白是 null）
   miss     这个产品为这个方向还缺的能力。它会直接摆在工具页签上。 */
const MODES=[
 {k:'protein',n:'蛋白质设计',cand:'variant',ready:1,
  what:'在已知骨架上改残基，或从头设计结合蛋白',
  fields:['dTm','kd','dev','cys'],
  bl:'跟上一轮比，或跟一个录入的绝对阈值比',
  verify:{n:'湿实验送检',act:'送测',to:'lab',how:'生成委托单 → 服务商合成与表征 → 回传测定值'},
  tools:null, src:null, miss:[]},

 {k:'darkvirome',n:'暗病毒',cand:'votu',ready:0,
  what:'从宏转录组里挖新病毒，并说清楚新到什么程度',
  fields:['ct','novel','rdrp'],
  bl:'跟最强基线的召回率比（病毒暗物质挖掘（NexoMiner）材料：59.4%）',
  verify:{n:'RT-PCR / qPCR 确认',act:'送 RT-PCR 确认',to:null,
    how:'挑代表性基因组设计引物 → RT-PCR / qPCR → 回传 Ct 值；阴性的要复核改判'},
  tools:['文献检索','案例库'],
  /* 注册表里按模态对得上的数据源。暗病毒要的是宏转录组文库，
     注册表里一个都没有——写空数组，不拿一个蛋白库来凑。 */
  src:[],
  miss:['宏转录组组装与分箱','RdRp 识别（序列筛 + 结构比对补发散序列）',
        '90% aa identity 聚类定种级，以及按 ICTV 参考比新颖度',
        '几万条量级的候选列表（现在的列表是按几十条设计的）']},

 {k:'vcell',n:'虚拟细胞',cand:'perturb',ready:0,
  what:'预测某个扰动下细胞会怎么变，并证明模型比简单基线强',
  fields:['pear','deovl','unc'],
  bl:'跟 mean / linear baseline 比（文献里简单基线常能打赢基础模型）',
  verify:{n:'扰动实验',act:'送扰动实验',to:null,
    how:'挑一批扰动做 Perturb-seq → 实测表达谱 → 和预测、和基线三方并排'},
  tools:['文献检索','案例库'],
  src:['CZ-CELLXGENE'],   // 模态「细胞 · 基因」，正是这个方向要的图谱
  miss:['单细胞图谱取数与细胞系／批次锁定','按扰动划留出集（按细胞划会泄漏）',
        'mean / linear 基线本身要能在产品里跑出来，否则没有可比的对照',
        '「共享响应」与「扰动特异响应」的分层']},

 {k:'resist',n:'抗病基因簇',cand:'cluster',ready:0,
  what:'从种质里找出能识别某个效应子的抗病基因，最后要能转进作物',
  fields:['hr','expr','nbl'],
  bl:'跟现有注释比：要多找到多少（油菜 RenSeq 把 345 推到 715）',
  verify:{n:'瞬时共表达看 HR',act:'送共表达看 HR',to:null,
    how:'克隆候选 → 在低背景宿主里与效应子共表达 → 记 HR 分级；同时读表达对照'},
  tools:['文献检索','案例库'],
  src:['MAIZE-AMES'],     // 模态「基因」，作物多样性面板，和这个方向同类
  miss:['基因组区间与共线性分析','NLR 位点预测，以及预测结果的人工策展',
        '群体关联（GWAS / 连锁）','表型记载与分级的回传格式',
        '异常桶要换一套：这个方向最常见的异常是转化效率不够，不是测定不合格']},

 {k:'sleep',n:'睡眠状态',cand:'segment',ready:0,
  what:'自动分期或事件检测，并证明达到人类水平',
  fields:['agree','kappa','mconf'],
  bl:'跟人类评分者间一致性比（AASM 评分者间信度：一致率 82.6%、κ 0.76）',
  verify:{n:'多名评分者独立评分',act:'送人工评分',to:null,
    how:'挑分歧最大的段落 → 多名评分者各自评 → 回传分阶段一致率与 κ'},
  tools:['文献检索','案例库'],
  src:[],                 // 生理信号的库注册表里一个都没有
  miss:['多中心 PSG 与可穿戴取数，以及跨设备不可比的标注',
        '逐 epoch 分期与五分期混淆矩阵',
        '人工评分队列（现在的「送验证」只连得上湿实验服务商）',
        '分阶段报：总一致率会掩盖 N1 63.0% 和 N3 67.4%']}
];

const MODE_DEF=MODES[0];
function modeByKey(k){return MODES.find(m=>m.k===k)||MODE_DEF}
/* 课题没写 mode 的，按蛋白算：现存的三个课题都是蛋白质设计，
   而且只有这一包的数据是全的。不写默认值会让老课题整页空掉。 */
function modeOf(pr){
 const p=(typeof pr==='string')
   ?(typeof DB!=='undefined'&&DB.projects.find(x=>x.id===pr))
   :(pr||(typeof PRJ==='function'?PRJ():null));
 return modeByKey(p&&p.mode);
}
function candKind(pr){const m=modeOf(pr);return CANDKIND[m.cand]||CANDKIND.variant}
/* 一条候选除了编号还靠什么认出来。对账弹窗、导出、详情都用它，
   免得每处各写一遍 c.mut||c.muts.join() —— 那样换了方向就全是「—」。 */
function candMark(c,pr){const k=candKind(pr);try{return k.of(c)||'—'}catch(e){return '—'}}
/* 量词。「312 条候选」在 vOTU 那条线上要说「312 个 vOTU」。 */
function candUnit(pr){return candKind(pr).unit}
/* 新候选的编号。前缀跟着候选类型走，不再一律 V-。 */
function candIdNext(pid){
 const pre=candKind(pid).pre;
 const mine=(typeof DB!=='undefined'?DB.cands:[]).filter(c=>c.pid===pid);
 const re=new RegExp('^'+pre.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'-(\\d+)$');
 let max=0;for(const c of mine){const m=re.exec(String(c.id||''));
  if(m)max=Math.max(max,parseInt(m[1],10))}
 return pre+'-'+String(max+1).padStart(3,'0');
}

/* ── 工具按方向过滤 ────────────────────────────────────────────
   判据不是猜的，是按工具自己声明的东西分的：
   cap 为空的三个（文献检索、案例库、证据链检索）不认研究对象，任何方向都用得上；
   其余 11 个工具和 14 个模型，输入输出写的全是序列 / 结构 / 突变 / 变体清单——
   它们是蛋白这一条线的。所以别的方向在这个产品里确实只有那三个通用工具。
   这不是过滤得太狠，这就是现状；缺的那些摆在 miss 里，比摆一堆点不动的工具诚实。 */
function modeToolOK(t,pr){
 const m=modeOf(pr);
 if(!m.tools)return true;
 return m.tools.indexOf(t&&t.n)>=0;
}
function modeTools(pr){
 if(typeof ALL_TOOLS!=='function')return [];
 return ALL_TOOLS().filter((t,i,a)=>a.findIndex(x=>x.n===t.n)===i)
   .filter(t=>modeToolOK(t,pr));
}

/* ── 对照来源 ──────────────────────────────────────────────────
   每个方向的对照清单。第一条是这个方向的默认。
   出处写在 src 里，界面上要露出来——一个来历不明的基线比没有基线更糟。 */
const MODE_BASELINES={
 protein:[{kind:'round',n:'上一轮'},
          {kind:'fixed',n:'绝对阈值',need:'要录一个值'}],
 darkvirome:[{kind:'fixed',n:'最强基线召回率',v:0.594,src:'病毒暗物质挖掘（NexoMiner）材料'}],
 vcell:[{kind:'fixed',n:'mean / linear baseline',need:'要先在本产品里跑出基线'}],
 resist:[{kind:'fixed',n:'现有注释数',need:'要录注释版本与条数'}],
 sleep:[{kind:'fixed',n:'人类评分者间一致率',v:0.826,src:'AASM 评分者间信度项目'}]
};

/* 新建课题时按方向生成规格书骨架。
   只填字段和对照来源，阈值留空——阈值是研究员立题时定的，产品不替他定。 */
function modeSpecTemplate(mk){
 const m=modeByKey(mk), fs=(m.fields||[]).filter(k=>typeof FIELD!=='undefined'&&FIELD[k]);
 if(!fs.length)return null;
 const bl=(MODE_BASELINES[m.k]||[])[0]||null;
 const cmpOf=k=>((FIELD[k]||{}).better==='low')?'<=':'>=';
 return {baseline:bl?Object.assign({},bl):null,
   primary:{k:fs[0],cmp:cmpOf(fs[0]),v:null},
   constraints:fs.slice(1).map(k=>({k,cmp:cmpOf(k),v:null,n:FIELD[k].n}))};
}

/* ── 方向胶囊 ──────────────────────────────────────────────────
   课题页头和课题卡上都要露出方向名。没准备好的方向标出来，
   免得有人以为切过去就能跑完整条流程。 */
function modeChip(pr){
 const m=modeOf(pr);
 return '<span class="mdchip'+(m.ready?' is-ready':'')+'" title="'+esc(m.what)+'">'
  +esc(m.n)+(m.ready?'':'<em>能力待补</em>')+'</span>';
}

/* 这个方向在数据源注册表里对得上的那几个。
   判据是注册表自己声明的模态（UniProt 写的是「蛋白质」，CZ-CELLXGENE 写的是「细胞 · 基因」），
   不是另编一套归类。对不上就返回空，界面照实说没有。 */
function modeSrcOK(d,pr){
 const m=modeOf(pr);
 if(!m.src)return true;
 return m.src.indexOf(d&&d.ab)>=0;
}
function modeSrcs(pr){
 if(typeof DATASRC==='undefined')return [];
 return DATASRC.filter(d=>modeSrcOK(d,pr));
}
/* 候选的量词加名字。中文和拉丁字母之间要空一格：「0 个 vOTU」，
   但「0 条变体」里不能多出那一格。 */
function candNU(pr){const k=candKind(pr);return k.unit+zhGap(k.n)+k.n}
/* 中文后面接拉丁字母或数字要空一格：「候选是 vOTU」「0 个 vOTU」，
   但「候选是变体」里不能多出那一格。 */
function zhGap(t){return /^[A-Za-z0-9]/.test(String(t||''))?' ':''}
