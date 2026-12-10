/* ── 脑机理板块（SeekBrain）的两段示例对话 ───────────────────────
   2026-12-09。这个方向在 v3.6 里只有一个工具名，点进去没有任何内容。
   这一层补两段完整对话，各自走完「问 → 想 → 调工具 → 出图 → 自检 → 沉淀」。

   数值出处：
   · 自检四项、最多 3 轮重试、菜谱值 12.6 分（BrainArena 75.8 → 63.2，
     Wilcoxon P<0.0001）、75.8 / 64.1 / 58.1 三方成绩 —— SeekBrain 论文与框架拆解
   · AASM 评分者间信度：总体一致率 82.6%、κ 0.76；
     分阶段 REM 90.5% / N2 85.2% / W 84.1% / N3 67.4% / N1 63.0% —— AASM 信度项目
   · 幼鱼转向那一段的具体数字是演示数据，卡片上标了「演示数据」。

   菜谱结构照搬用户给的那份拆解，一个字段都没改。 */

const sbTurnSession='example-seekbrain-turn';
const sbPsgSession='example-seekbrain-psg';

/* ── 任务树 ───────────────────────────────────────────────────
   SeekBrain 把一次分析拆成立题、执行、自检、成稿，自检不过就退回重做，
   最多 3 轮。界面上要能看出现在停在哪一环、退回过几次。 */
const sbPlanSteps=[
 {n:'立题与计划',d:'把「转向偏好差多少」写成可检验的对照：处理组 vs 对照组，主指标为左转比例',st:'done'},
 {n:'取数',d:'从 NWB 读 60 尾幼鱼、每尾 30 个试次的行为轨迹，按 trial_events.csv 分组',st:'done'},
 {n:'分析执行',d:'逐试次算转向方向，两组比左转比例，做非参数检验',st:'done'},
 {n:'出结论前自检',d:'四项检查全部通过，本次没有退回重做',st:'done'},
 {n:'成稿',d:'结论、图、统计量和代码一起输出',st:'done'},
 {n:'方法沉淀',d:'这条流程已存成菜谱，下次同类问题可直接调用',st:'open'}
];
CARD.sbPlan=c=>'<div class="kard-h"><strong>'+esc(c.title||'这次怎么跑')+'</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">'+esc(c.note||'')+'</span></div>'+
  '<div class="kard-b sb-plan">'+sbPlanSteps.map((s,i)=>
   '<div class="sb-step is-'+s.st+'"><span class="sb-i">'+String(i+1).padStart(2,'0')+'</span>'+
   '<span class="sb-c"><strong>'+esc(s.n)+'</strong><span>'+esc(s.d)+'</span></span>'+
   /* 六步里五步都是「已完成」，全一样就不该说——只标例外那一个。 */
   '<span class="sb-s">'+(s.st==='done'?'':'可沉淀')+'</span></div>').join('')+
  '<p class="rw-hint">自检不通过会退回「分析执行」重做，最多 3 轮；3 轮之后仍不通过，就带着局限继续，并把局限写进结论。</p></div>';

/* ── 行为轨迹对照 ─────────────────────────────────────────────
   两组各画一条代表轨迹，右边是转向角分布。
   轨迹是演示数据，所以不标绝对坐标，只标视场框。 */
function sbTrackSvg(seed,bias){
  const rnd=bvRand(seed),W=300,H=228,pts=[];
  let x=150,y=106,a=0;
  for(let i=0;i<220;i++){
    a+=(rnd()-0.5+bias)*0.8;x+=Math.cos(a)*2.9;y+=Math.sin(a)*2.9;
    if(x<16||x>W-16){a=Math.PI-a;x=Math.max(16,Math.min(W-16,x))}
    if(y<16||y>H-32){a=-a;y=Math.max(16,Math.min(H-32,y))}
    pts.push(x.toFixed(1)+','+y.toFixed(1));
  }
  /* 比例尺：场地按 60 mm 培养皿算，画面上 284 单位 = 60 mm，
     所以 10 mm 是 47.3 单位。没有比例尺的轨迹图只能看个形状，
     看不出鱼游了多远——这是行为学图最常被挑的一条。 */
  const last=pts[pts.length-1].split(',');
  const sb=(W-16-8)/6;
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="一尾鱼的游动轨迹，场地 60 mm">'+
    '<rect class="bv-field" x="8" y="8" width="'+(W-16)+'" height="'+(H-40)+'"/>'+
    '<polyline class="bv-path" points="'+pts.join(' ')+'"/>'+
    '<circle class="bv-start" cx="150" cy="106" r="3.5"><title>起点</title></circle>'+
    '<circle class="bv-end" cx="'+last[0]+'" cy="'+last[1]+'" r="3"><title>终点</title></circle>'+
    '<g class="bv-scale"><line x1="'+(W-8-sb)+'" y1="'+(H-18)+'" x2="'+(W-8)+'" y2="'+(H-18)+'"/>'+
    '<text x="'+(W-8-sb/2)+'" y="'+(H-6)+'" text-anchor="middle">10 mm</text></g>'+
    '<text class="bv-unit" x="8" y="'+(H-6)+'">起点 ○　终点 ●</text></svg>';
}
function sbHistSvg(){
  const bins=[['\u2039-90',4,9],['-90~-45',7,14],['-45~0',12,21],['0~45',26,19],['45~90',31,16],['\u203a90',20,21]];
  const W=320,H=212,pad=30,base=H-44,top=18,bw=(W-pad-12)/bins.length,max=35;
  const y=v=>base-v/max*(base-top);
  /* 原来只有一条底线，柱子悬在空中，读不出 26 和 31 差多少。
     补上 10 / 20 / 30 三条浅网格和刻度数字——直方图的刻度不是装饰。 */
  const grid=[10,20,30].map(v=>'<line class="bv-grid" x1="'+pad+'" y1="'+y(v).toFixed(1)+
    '" x2="'+(W-12)+'" y2="'+y(v).toFixed(1)+'"/>'+
    '<text class="bv-unit" x="'+(pad-6)+'" y="'+(y(v)+3.5).toFixed(1)+'" text-anchor="end">'+v+'</text>').join('');
  const bars=bins.map(([lab,t,c],i)=>{
    const x=pad+i*bw;
    return '<g><rect class="sb-b1" x="'+(x+3).toFixed(1)+'" y="'+y(t).toFixed(1)+
      '" width="'+(bw/2-4).toFixed(1)+'" height="'+(base-y(t)).toFixed(1)+'"><title>处理组 '+t+'%</title></rect>'+
      '<rect class="sb-b2" x="'+(x+bw/2+1).toFixed(1)+'" y="'+y(c).toFixed(1)+
      '" width="'+(bw/2-4).toFixed(1)+'" height="'+(base-y(c)).toFixed(1)+'"><title>对照组 '+c+'%</title></rect>'+
      '<text class="bv-unit" x="'+(x+bw/2).toFixed(1)+'" y="'+(base+14)+'" text-anchor="middle">'+esc(lab)+'</text></g>';
  }).join('');
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="两组转向角分布直方图">'+
    '<title>转向角分布（度）</title>'+grid+bars+
    '<line class="bv-ax" x1="'+pad+'" y1="'+base+'" x2="'+(W-12)+'" y2="'+base+'"/>'+
    '<text class="bv-unit" x="'+(pad-6)+'" y="'+(top-4)+'" text-anchor="end">%</text>'+
    '<text class="bv-unit" x="'+((pad+W-12)/2)+'" y="'+(H-4)+'" text-anchor="middle">转向角（度）</text></svg>';
}
CARD.sbTrack=()=>'<div class="kard-h"><strong class="t-md">行为轨迹与转向角分布</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">演示数据</span></div>'+
  '<div class="kard-b sb-track">'+
  '<div><span class="sb-cap">处理组 · 代表个体</span>'+sbTrackSvg(21,0.07)+'</div>'+
  '<div><span class="sb-cap">对照组 · 代表个体</span>'+sbTrackSvg(42,-0.005)+'</div>'+
  '<div><span class="sb-cap">转向角分布　<i class="sb-k1"></i>处理　<i class="sb-k2"></i>对照</span>'+sbHistSvg()+'</div>'+
  '</div>';

/* ── 代码 + 图 + 统计三联 ─────────────────────────────────────
   研究员要的不是一句结论，是能复算的三件套。所以代码、图、统计量同屏。 */
CARD.sbStats=()=>'<div class="kard-h"><strong class="t-md">统计结果</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">左转比例 · 两组对照</span></div>'+
  '<div class="kard-b sb-tri">'+
  '<div class="sb-code"><span class="sb-cap">分析代码</span><pre>'+esc(
   "import numpy as np\nfrom scipy.stats import mannwhitneyu, levene\n\n"+
   "turns = events.query(\"response == 'turn'\")\n"+
   "left = turns.groupby(['group','subject'])['turn_dir']\\\n"+
   "            .apply(lambda s: (s == 'left').mean())\n\n"+
   "a, b = left['treated'], left['control']\n"+
   "u, p = mannwhitneyu(a, b, alternative='two-sided')\n"+
   "delta = cliffs_delta(a, b)")+'</pre></div>'+
  '<div class="sb-nums">'+table(['指标','处理组','对照组','差值'],[
    tr(['左转比例','<b class="num">0.62</b>','<span class="num">0.49</span>','<b class="num">+0.13</b>']),
    tr(['个体数 n','<span class="num">30</span>','<span class="num">30</span>','—']),
    tr(['有效试次','<span class="num">852</span>','<span class="num">877</span>','—'])])+
   table(['检验','统计量','P','效应量'],[
    tr(['Mann-Whitney U','<span class="num">U = 231</span>','<b class="num">0.004</b>',"<span class=\"num\">Cliff's δ = 0.41</span>"]),
    tr(['方差齐性 Levene','<span class="num">W = 1.06</span>','<span class="num">0.31</span>','—'])])+
   hint('单侧还是双侧在代码里写死为双侧。P 值未做多重校正——这次只有一个主假设，自检里记了这一条。')+
  '</div></div>';

/* ── 自检四项 ─────────────────────────────────────────────────
   SeekBrain 在出结论前跑四项检查，不过就退回重做，最多三轮。 */
const sbChecks=[
 ['数据完整性','60 尾幼鱼的 1,800 个试次全部能对上行为轨迹，无缺帧','通过'],
 ['统计前提','两组方差齐性 Levene P = 0.31，满足非参数检验的使用条件','通过'],
 ['多重比较','本次只有一个主假设，未做多重校正；若后续加指标需改用 Holm 校正','通过（已记）'],
 ['可复现','固定随机种子重跑两次，左转比例差值均为 +0.13','通过']
];
CARD.sbCheck=()=>'<div class="kard-h"><strong class="t-md">出结论前的自检</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">4 项 · 本次 0 轮退回</span></div>'+
  '<div class="kard-b sb-check">'+sbChecks.map(([n,d,s])=>
   '<div class="sb-ck"><span class="sb-dot"></span><span class="sb-c"><strong>'+esc(n)+'</strong>'+
   '<span>'+esc(d)+'</span></span><span class="sb-s">'+esc(s)+'</span></div>').join('')+
  '<p class="rw-hint">四项里任意一项不通过，就退回「分析执行」重做，最多 3 轮；3 轮后仍不通过，结论会带着局限发出来，并在成稿里写明是哪一项没过。</p></div>';

/* ── 菜谱卡 ───────────────────────────────────────────────────
   结构照用户那份框架拆解写，字段一个没改。 */
CARD.sbRecipe=()=>'<div class="kard-h"><strong class="t-md">沉淀成菜谱</strong>'+
  '<span class="grow"></span><span class="t-xs mut2">zebrafish-turn-bias</span></div>'+
  '<div class="kard-b sb-recipe">'+
  '<pre>'+esc(
   "recipe/\n"+
   "├─ SKILL.md            何时用 / 前提 / 输入输出 / 步骤 / 关键参数 / 常见坑\n"+
   "├─ recipe-card.json    检索卡片：做什么、接受什么物种和数据、何时别用\n"+
   "├─ references/         data_contract.md、method_details.md\n"+
   "└─ scripts/            reference_implementation.py")+'</pre>'+
  table(['字段','这次填了什么'],[
    tr(['何时用','幼鱼自由游动记录，比较两组的转向偏好']),
    tr(['前提','行为采样 ≥ 50 Hz；每组个体数 ≥ 20；试次表与信号同一时钟']),
    tr(['输入 / 输出','NWB + events.csv　→　左转比例、检验统计量、分布图']),
    tr(['何时别用','有强流场或个体被遮挡超过 10% 帧时，转向方向判不准']),
    tr(['常见坑','用试次数而不是个体数当 n，会把伪重复算进去'])])+
  hint('菜谱在 SeekBrain 的评测里值 12.6 分：关掉菜谱后 BrainArena 从 75.8 掉到 63.2（Wilcoxon P<0.0001）。这是论文里的数，不是本产品实测。')+
  /* 这里原本有一颗「存入方法库」。端砚现在没有方法库，所以那颗键点了只能弹个提示——
     按这个产品自己的规矩（没有的能力照实说，不编一个入口填上去），它不该存在。
     缺口写成一句话，比一颗假按钮诚实。 */
  hint('端砚现在还没有方法库，这份菜谱只存在这段对话里。要沉淀下来，得先有一个能检索、能版本化的地方放它。')+'</div>';

/* ── 混淆矩阵 ─────────────────────────────────────────────────
   总体一致率会盖住 N1。所以分期这一问，矩阵比一个总数有用。 */
const sbStages=['W','N1','N2','N3','REM'];
const sbMatrix=[ /* 行 = 人工分期，列 = 模型分期，单位 % */
 [84, 9, 5, 0, 2],
 [11,63,21, 1, 4],
 [ 1, 6,85, 6, 2],
 [ 1, 1,31,67, 0],
 [ 1, 3, 5, 0,91]];
CARD.sbConfusion=()=>{
  const head='<tr><th></th>'+sbStages.map(s=>'<th>'+s+'</th>').join('')+'</tr>';
  const body=sbMatrix.map((row,i)=>'<tr><th>'+sbStages[i]+'</th>'+row.map((v,j)=>
    '<td class="sb-cell'+(i===j?' is-diag':'')+'" style="--w:'+(v/100).toFixed(2)+'">'+
    '<span>'+v+'</span></td>').join('')+'</tr>').join('');
  return '<div class="kard-h"><strong class="t-md">五分期混淆矩阵</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">行＝人工　列＝模型　单位 %</span></div>'+
    '<div class="kard-b"><div class="sb-mx"><table>'+head+body+'</table></div>'+
    hint('对角线是判对的比例。N1 这一行只有 63 落在对角线上，21 被判成 N2、11 被判成 W——错得不均匀，所以不能只报总体一致率。')+
    hint('矩阵里的格子是按上面那组分阶段一致率构造的演示数据；有来源的是边缘的分期一致率，不是逐格的混淆去向。')+
    '</div>';
};
CARD.sbStage=()=>{
  const rows=[['REM',90.5],['N2',85.2],['W',84.1],['N3',67.4],['N1',63.0]];
  return '<div class="kard-h"><strong class="t-md">分阶段一致率</strong>'+
    '<span class="grow"></span><span class="t-xs mut2">对照：AASM 评分者间信度</span></div>'+
    '<div class="kard-b"><div class="bv-bars">'+rows.map(([n,v])=>
     '<div class="bv-bar"><span class="n">'+n+'</span><span class="t"><i style="width:'+v+'%"></i>'+
     '<em class="sb-ref" style="left:82.6%"></em></span><span class="v num">'+v.toFixed(1)+'%</span>'+
     '<span class="p">'+(v>=82.6?'达线':'低于总体线')+'</span></div>').join('')+'</div>'+
    hint('竖线是总体一致率 82.6%（κ 0.76）。N1 和 N3 明显在它下面——把五期平均成一个数，正好把这两期盖掉。')+
    '</div>';
};
CARD.sbLimit=()=>'<div class="kard-h"><strong class="t-md">结论与局限</strong></div>'+
  '<div class="kard-b sb-limit"><ul>'+
  ['N1 一致率 63.0%，低于总体 82.6%；主要混淆方向是 N1 → N2（21%）和 N1 → W（11%）。',
   'N1 本身就是人类评分者分歧最大的一期，所以「低」要和人类基线比，不能和 100% 比。',
   '本次只有一夜、一个中心的记录，换中心能不能重现没有测过。',
   '两名评分者的分歧段落已挑出 20 段，可送第三人复核——这一步产品现在还连不上人工评分队列。'
  ].map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>';
/* 同样的道理：原本这里有一颗「挑分歧最大的 20 段」。人工评分队列没接，
   挑出来也没地方送，所以不摆这颗键——最后一条局限已经把这件事说清楚了。 */

/* ── 两段对话 ─────────────────────────────────────────────── */
function sbTurnMessages(){
  return [
   {role:'me',text:'这批幼鱼行为记录里，药物处理组的转向偏好和对照差多少？我要能复算的结果。'},
   {role:'ai',
    cot:{t:'cot',id:uid('cot'),open:true,steps:[
      {k:'think',n:'先把问题写成可检验的对照',ms:120,d:'「转向偏好」要落成一个能算的量：按试次判左右转，取每尾鱼的左转比例，比两组的分布'},
      {k:'ctx',n:'读取已引用的数据',ms:340,io:[['行为记录','zebrafish_larvae_behavior.nwb'],['分组表','trial_events.csv']]},
      {k:'tool',n:'SeekBrain · 取数',ms:1180,d:'从 /acquisition 读 60 尾幼鱼、每尾 30 个试次的轨迹，按 trial_events 的 group 列分组',io:[['个体','60（30 / 30）'],['总试次','1,800'],['有效试次','1,729']]},
      {k:'calc',n:'逐试次判转向方向',ms:860,d:'用朝向角在刺激后 2 s 内的净变化定左右。±15° 是这次定的判定线，不是通用标准——换这个值结论会变，所以它写进了菜谱的关键参数',io:[['判转向阈值','±15°（本次设定）'],['判为转向','1,729'],['无反应','71']]},
      {k:'calc',n:'两组比左转比例',ms:210,io:[['处理组','0.62'],['对照组','0.49']]},
      {k:'calc',n:'非参数检验',ms:150,d:'个体数 30/30，不假设正态',io:[['Mann-Whitney U','231'],['P','0.004']]},
      {k:'exec',n:'自检四项',ms:420,d:'数据完整性、统计前提、多重比较、可复现——四项全过，没有退回'},
      {k:'out',n:'成稿',ms:90,d:'结论、图、统计量、代码一起给出'}]},
    text:'处理组的左转比例是 0.62，对照组 0.49，高出 0.13（Mann-Whitney U = 231，P = 0.004，Cliff\'s δ = 0.41）。\n\n'+
      '这个差来自转向角分布整体右移，不是少数几尾鱼拉上去的：处理组在 0°–90° 两个区间上都比对照高，而 −45° 以下的区间都比对照低。\n\n'+
      'n 取的是个体数 30/30，不是试次数——按试次算会把同一尾鱼的多次转向当成独立样本。四项自检都过了，这次没有退回重做。',
    usedTools:['脑机理分析'],
    cards:[{t:'sbPlan',id:uid('card'),note:'SeekBrain · 本次 0 轮退回'},
           {t:'sbTrack',id:uid('card')},
           {t:'sbStats',id:uid('card')},
           {t:'sbCheck',id:uid('card')},
           {t:'sbRecipe',id:uid('card')}]}];
}
function sbPsgMessages(){
  return [
   {role:'me',text:'这一夜的 PSG 自动分期，N1 的一致率为什么这么低？把混淆矩阵拉出来。'},
   {role:'ai',
    cot:{t:'cot',id:uid('cot'),open:true,steps:[
      {k:'think',n:'先确认跟谁比',ms:95,d:'「低」要有参照。分期任务的参照是人类评分者之间的一致性，不是 100%'},
      {k:'ctx',n:'读取记录与人工分期',ms:410,d:'AASM 标准 30 s 一个 epoch，两名评分者各自独立分期',io:[['记录','psg_night_01.edf'],['epoch','985（30 s/epoch）'],['评分者','2 名 · AASM'],['两人一致的 epoch','912']]},
      {k:'tool',n:'SeekBrain · 逐 epoch 比对',ms:1520,d:'参照取两名评分者一致的那 912 个 epoch；两人本就分歧的 73 个单独留出，不算进一致率',io:[['比对 epoch','912'],['总体一致率','82.6%'],['Cohen κ','0.76']]},
      {k:'calc',n:'按分期拆开算',ms:260,d:'五期各自算一致率，再做行归一化的混淆矩阵',io:[['最低','N1 63.0%'],['最高','REM 90.5%']]},
      {k:'calc',n:'看 N1 错到哪儿去了',ms:180,io:[['N1 → N2','21%'],['N1 → W','11%']]},
      {k:'exec',n:'自检四项',ms:380,d:'第 3 项记了一条：只有一夜、一个中心，外推范围要写进局限'},
      {k:'out',n:'成稿',ms:70}]},
    text:'N1 的一致率是 63.0%，确实是五期里最低的，但它低得不意外——N1 本来就是人类评分者之间分歧最大的一期。\n\n'+
      '把矩阵拉开看，N1 的错不是散的：21% 被判成 N2，11% 被判成 W，合起来占了错的九成。这是 N1 的定义本身造成的——它是清醒到浅睡之间的过渡段，两头都挨着。\n\n'+
      '总体一致率 82.6%、κ 0.76，和 AASM 评分者间信度持平。但把五期平均成一个数，正好把 N1（63.0%）和 N3（67.4%）盖掉了，所以分期任务要分阶段报。',
    usedTools:['脑机理分析'],
    cards:[{t:'sbConfusion',id:uid('card')},
           {t:'sbStage',id:uid('card')},
           {t:'sbLimit',id:uid('card')}]}];
}

/* 把两段对话放进历史，并归到「脑机理」分组下。
   和虚拟细胞那条线一样：只在缺的时候补，不覆盖用户自己的改动。 */
function sbRestore(){
  let changed=false;
  const seeds=[[sbTurnSession,'幼鱼转向偏好对照',sbTurnMessages],
               [sbPsgSession,'PSG 分期一致率诊断',sbPsgMessages]];
  let group=chatGroups.find(g=>g.name==='脑机理');
  if(!group){group={id:uid('group'),name:'脑机理',members:[],folded:false};chatGroups.unshift(group);changed=true;}
  for(const [id,name,make] of seeds){
    if(!SESSIONS.some(s=>s.id===id)){SESSIONS.unshift({id,title:name,at:nowStamp(),example:true});changed=true;}
    if(!(CONV[id]||[]).length){CONV[id]=make();changed=true;}
    if(!group.members.includes(id)){group.members.unshift(id);changed=true;}
    MV_DIR[id]='sleep';
  }
  if(changed){LS.set('chat_groups',chatGroups);save();keepNow();}
}
sbRestore();
