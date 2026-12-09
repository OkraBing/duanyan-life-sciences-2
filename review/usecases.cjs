/* 研究员用例测试。
   剧本来自 review/usecases-researcher-20261130.md：三条真实研究线。
   UC-1 蛋白质设计在原型里有完整数据，能真跑；
   UC-2 暗病毒、UC-3 抗病毒小分子在原型里没有数据，
   用来测「换一个方向，这套界面还成不成立」——它们查的是结构性有无，
   查出来的缺口是真缺口，不是这次改动造成的，报告里单独一节列出。

   用法：node review/usecases.cjs */
const {chromium}=require('playwright');
const path=require('path');
const FILE='file://'+path.join(__dirname,'..','index.html');

let pass=0,fail=0,gaps=[];
const ok=(t,m)=>{if(t){pass++;console.log('  PASS '+m)}else{fail++;console.log('  FAIL '+m)}};
const gap=(m,why)=>{gaps.push([m,why]);console.log('  缺口 '+m)};

(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:1440,height:960}});
const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,160)));
await p.goto(FILE,{waitUntil:'domcontentloaded',timeout:90000});
await p.waitForTimeout(1000);
const go=async r=>{await p.evaluate(r=>{try{go(r)}catch(e){}},r);await p.waitForTimeout(450)};
const ev=f=>p.evaluate(f);
const text=sel=>p.evaluate(s=>{const n=document.querySelector(s);return n?n.innerText.replace(/\s+/g,' ').trim():''},sel);

console.log('\n════ UC-1 蛋白质设计｜王研究员｜Barnase–Barstar 结合界面 ════');

console.log('\n— 早上 · 看哪儿卡住了 —');
await go('workbench');
const wbBadges=await ev(()=>[...document.querySelectorAll('.rh-project')].map(c=>({
  n:c.querySelector('h3')?.innerText.trim()||'',b:c.querySelector('.rh-badge')?.innerText.trim()||''})));
const bb=wbBadges.find(x=>x.n.includes('Barnase'));
ok(!!bb,'工作台上能找到 Barnase–Barstar 这条线');
ok(bb&&/\d+\s*\/\s*\d+/.test(bb.b),'卡上写的是达标数，不是待办数：'+(bb?bb.b:'—'));

/* 同一个数在两个页面必须一致——这是用例里点名要测的第一件事 */
const wbHit=bb?bb.b.match(/(\d+)\s*\/\s*(\d+)/):null;
await go('projects');
await ev(()=>{const c=[...document.querySelectorAll('[data-proj],[data-wb-project-id]')].find(x=>(x.innerText||'').includes('Barnase'));c&&c.click()});
await p.waitForTimeout(700);
const pjHead=await text('#view .pjsp')||await text('#view');
ok(/Barnase/.test(await text('#view h1')),'点进去是 Barnase–Barstar 的课题页');
const pjHit=pjHead.match(/(\d+)\s*\/\s*(\d+)/);
ok(!!pjHit,'课题页头有规格书达标数');
ok(wbHit&&pjHit&&wbHit[1]===pjHit[1]&&wbHit[2]===pjHit[2],
   '工作台和课题页说的是同一个数：工作台 '+(wbHit?wbHit[0]:'—')+'　课题页 '+(pjHit?pjHit[0]:'—'));

console.log('\n— 第一件事 · 把回来的数据并进去 —');
const todo=await ev(()=>[...document.querySelectorAll('.pjn-act')].map(b=>b.innerText.replace(/\s+/g,' ').trim()));
ok(todo.length>0,'右栏「待你处理」有具体的事：'+todo.length+' 条');
ok(todo.some(t=>/导入.*实测结果/.test(t)),'第一条是「导入 X 实测结果」这样的任务名，不是一句对话');
ok(!todo.some(t=>/把\s*B-\d+\s*的结果导进来/.test(t)),'卡面不再用对话腔');
ok(todo.some(t=>/未并入候选库/.test(t)),'说清了为什么是它：已回传但没并进去');

console.log('\n— 第二件事 · 挑下一批送测 —');
ok(todo.some(t=>/挑选\s*\d+\s*条送测/.test(t)),'有「从 R5 候选中挑选 24 条送测」这条');
const pickLine=todo.find(t=>/挑选/.test(t))||'';
ok(/\d+\s*条已测/.test(pickLine)&&/\d+\s*条未达标/.test(pickLine),
   '挑候选这条带了口径：'+pickLine.slice(0,46));
/* 用例里的原话是「优先挑 KD 已经达标的」——三个条件：轮次、条数、排序依据 */
/* 「优先挑 KD 已达标的」里有四个条件：轮次、条数、排序依据、筛选条件。
   2026-12-01 之前这句话只能往对话框里塞，四个里只表达得了条数。 */
await go('cands');
const bar=await ev(()=>({
  轮次:!!document.querySelector('[data-cdf="round"]'),
  条数:!!document.querySelector('#cdn'),
  排序:document.querySelectorAll('.cd-sort').length,
  条件:!!document.querySelector('[data-cdf="spec"]'),
  挑:!!document.querySelector('[data-cdpick]')}));
ok(bar.轮次&&bar.条数&&bar.排序>0&&bar.条件&&bar.挑,
   '挑候选四个条件都能表达：轮次、条数、'+bar.排序+' 个可排序列、达标筛选');
/* 真跑一遍那句话：R3 里按 KD 从小到大，只看已达标的，挑 2 条 */
const picked=await ev(()=>{
  S.sel.clear();
  CD.round=3;CD.spec='hit';CD.sort={k:'kd',dir:'asc'};CD.page=1;render();
  const n=document.querySelector('#cdn');if(n)n.value='2';
  document.querySelector('[data-cdpick]').click();
  return {选中:[...S.sel],说法:document.querySelector('.cd-sum').innerText.replace(/\s+/g,' ')};
});
ok(picked.选中.length>0&&picked.选中.length<=2,
   '「R3 里按 KD 排、只看已达标的、挑 2 条」真挑出来了：'+picked.选中.join('、'));
ok(await ev(()=>{const p1=DB.projects.find(x=>x.id==='p1');
   return [...S.sel].every(id=>{const c=DB.cands.find(y=>y.id===id);
     return c&&c.firstRound===3&&isHit(c,p1)})}),
   '挑出来的每一条都真的落在这组条件里（R3 且已达标）');
await ev(()=>{S.sel.clear();CD.round='all';CD.spec='all';CD.sort={k:'id',dir:'asc'};render()});

console.log('\n— 第三件事 · 判断打分器能不能信 —');
await go('mdl');
const rows=await ev(()=>[...document.querySelectorAll('#view tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ').trim()));
const withRho=rows.filter(r=>/0\.\d{3}/.test(r));
ok(withRho.length>=2,'模型库里有多于一个带 ρ 的模型：'+withRho.length+' 个');
ok(withRho.every(r=>/n\s*=\s*\d+/.test(r)),'每个 ρ 旁边都有留出集条数（n=），两个 ρ 才可比');
ok(await ev(()=>document.querySelector('#view h1').innerText.trim()==='模型库'),
   '这一页叫「模型库」，不再和数据集、新建打分器三页同名');

console.log('\n— 第四件事 · 异常批次 —');
await go('lab');
const exc=await ev(()=>[...document.querySelectorAll('.lv-exp')]
  .filter(e=>e.querySelector('.lv-state')?.innerText.trim()==='异常')
  .map(e=>({桶:e.querySelector('.lv-bucket')?.innerText.trim()||'',
            名:e.querySelector('.lv-exp-title')?.innerText.trim()||''})));
ok(exc.length>0,'实验管理里有异常批次：'+exc.length+' 条');
ok(exc.every(x=>x.桶),'每条异常都标了是哪一层坏的');
const buckets=[...new Set(exc.map(x=>x.桶))];
ok(buckets.length>=2,'异常不是一个标签，分出了多个桶：'+buckets.join('、'));
ok(!buckets.includes('真的不达标'),'「测出来没过」没有混进异常——它是正常结果');

console.log('\n— 收尾 · 这一轮能写进文章吗（2026-12-01 期五）—');
/* 用例里的原话是「把 R5 的结果整理成一张图」。
   真正要回答的是后半截：图出来之后挂在哪、底下的数变了怎么办。 */
await p.evaluate(()=>{S.pid='p1';S.pjtab='ms';go('project')});
await p.waitForTimeout(700);
ok(await ev(()=>!!document.querySelector('[data-ms-new]')),'课题下有「成稿」这个位置');
const msRec=await ev(()=>{const r=msMake('p1','strata');render();
  return r&&{id:r.id,ver:r.ver,行:r.body.rows.length,列:r.body.head.length,hash:!!r.hash}});
ok(msRec&&msRec.行>0,'生成的成稿件有真内容：'+(msRec?msRec.行+' 行 '+msRec.列+' 列':'没生成出来'));
ok(msRec&&msRec.hash,'内容在生成那一刻冻住并留了指纹');
await p.waitForTimeout(400);
ok(/依据没变/.test(await text('#view .pjx-side-b')),'刚生成的那一件说「依据没变」');
/* 把底下的数改掉——改判会同时动「测过的」和「复核改判」两项 */
await p.evaluate(()=>{const c=DB.cands.find(x=>x.pid==='p1'&&x.disposition==='failed');
  if(c)rejudge(c.id,'measured','用例测试：参考孔换过之后重新拟合');render()});
await p.waitForTimeout(600);
const staleTxt=await text('#view .pjx-side-b');
ok(/依据已经变了/.test(staleTxt),'数据一变，那一件自己说依据变了');
ok(/测过的从\s*\d+\s*条变成\s*\d+\s*条/.test(staleTxt),'说清变的是什么，不只说「过期了」：'
   +((staleTxt.match(/依据已经变了：[^。]{0,48}/)||['—'])[0]));
/* 重算不许盖掉旧的：三个月后要能回看当时按什么定的 */
await p.evaluate(()=>{const b=document.querySelector('[data-ms-redo]');b&&b.click()});
await p.waitForTimeout(700);
const vers=await ev(()=>MS('p1').map(x=>({id:x.id,ver:x.ver,sup:x.supBy||''})));
ok(vers.length===2&&vers[0].ver===2,'重算出了 v2：'+vers.map(v=>v.id+' v'+v.ver).join('、'));
ok(vers.some(v=>v.sup),'旧的那一版留着并标明被谁取代');
ok(/还作数/.test(await text('#view .pjx-side-b')),'重算之后新的那件又作数了');
/* 产品画不出来的，照实列，不假装能出 */
const msNeed=await ev(()=>[...document.querySelectorAll('.pjx-side-b .mdmiss li')].map(x=>x.innerText.trim()));
ok(msNeed.length>0,'这个方向还需要但产品画不出来的，列出来了：'+msNeed.join('、'));
/* 换一个没有数据的方向：不许出空表冒充结果 */
const empty=await ev(()=>{try{return MS_KINDS.strata.make(DB.projects.find(x=>x.id==='p4')).why||''}catch(e){return 'throw'}});
ok(/还没有|分不了层/.test(empty),'没有数据的方向照实说算不出来，不出空表：'+empty);

console.log('\n════ UC-2 暗病毒｜许研究员｜ViraAtlas ════');
console.log('（原型里没有这条线的数据，查的是结构性有无）');
/* 原先这里查的是 DB.cands[0] 上有没有 mut 字段——那是查错了：
   p1 的候选本来就是变体，它身上有 mut 完全正确。
   该查的是「候选类型能不能配置」：换一个不是分子的方向，
   产品认不认得出它的名字、量词和编号规则。2026-12-01 期三补的就是这个。 */
const ck=await ev(()=>{
  try{return {有表:typeof candKind==='function',
    暗病毒:candKind('p4').n, 编号:candIdNext('p4'),
    睡眠:candKind('p7').n, 蛋白:candKind('p1').n}}catch(e){return {有表:false,why:String(e)}}});
ok(ck.有表&&ck.暗病毒==='vOTU'&&ck.蛋白==='变体',
   '候选类型可配置：暗病毒的候选是「'+ck.暗病毒+'」、睡眠是「'+ck.睡眠+'」、蛋白是「'+ck.蛋白+'」');
ok(/^vOTU-\d+$/.test(ck.编号||''),'编号规则跟着候选类型走，不再一律 V-：'+ck.编号);
/* 原先查的是「DB.cands 有多少条」——那查的是示例数据的规模，不是列表撑不撑得住。
   该查的是：灌进这条线真实的 63,938 个 vOTU，这一页还走不走得动。 */
const big=await ev(()=>{
  for(let i=1;i<=63938;i++)DB.cands.push({pid:'p4',id:'vOTU-'+String(i).padStart(5,'0'),
    taxon:'T'+(i%4),firstRound:1,disposition:i%3===0?'measured':'untested',
    m:i%3===0?{ct:20+(i%18)}:{},novel:+(0.3+(i%70)/100).toFixed(2),rdrp:+(0.5+(i%50)/100).toFixed(2)});
  S.pid='p4';go('cands');
  const t0=performance.now();render();const ms=Math.round(performance.now()-t0);
  return {总数:CANDS('p4').length, 行数:document.querySelectorAll('.cd-tbl tbody tr').length,
    DOM:document.querySelectorAll('#view *').length, 渲染:ms,
    页数:(document.querySelector('.cd-pager')||{innerText:''}).innerText.replace(/\s+/g,' '),
    列:[...document.querySelectorAll('.cd-sort')].map(e=>e.innerText.trim().replace(/[↑↓]/g,'').trim())};
});
ok(big.总数===63938,'灌进 63,938 个 vOTU');
ok(big.行数<=50,'只渲染当前这一页，不把几万行塞进 DOM：'+big.行数+' 行、'+big.DOM+' 个节点');
ok(big.渲染<1500,'这个量级下重渲还走得动：'+big.渲染+'ms');
ok(/1279/.test(big.页数),'分页按真实条数算：'+big.页数.slice(0,40));
ok(big.列.includes('分类归属')&&!big.列.includes('突变'),
   '列跟着候选类型走，不是写死的「突变」：'+big.列.join('、'));
await ev(()=>{DB.cands=DB.cands.filter(c=>c.pid!=='p4');S.pid='p1';go('project')});
console.log('\n— 对照（2026-11-30 补上的）—');
await go('project');
const blTxt=await text('#view .pjsp');
ok(/对照/.test(blTxt),'规格书里有「对照」这一格');
ok(/比|持平|高 |低 /.test(blTxt),'对照说清了跟谁比、差多少：'+(blTxt.split('\n').filter(x=>/对照/.test(x))[0]||''));
const strata=await ev(()=>[...document.querySelectorAll('.pjn-st')].map(x=>x.innerText.replace(/\s+/g,' ')));
ok(strata.length>=2,'逐轮分层摊开了：'+strata.join(' · '));
ok(strata.some(x=>/达标/.test(x)),'哪一轮真出过东西一眼看得见');
const noBl=await ev(()=>{const p=DB.projects.find(x=>x.id==='p2');
  const l=DB.cands.filter(c=>c.pid==='p2');return baselineEval(l,p).why||''});
ok(/没有设对照/.test(noBl),'没设对照的课题照实说，不填数：'+noBl);
console.log('\n— 对账与改判（2026-11-30 补上的）—');
await p.evaluate(()=>{const t=[...document.querySelectorAll('.pjx-tab')].find(x=>x.innerText.includes('实验'));t&&t.click()});
await p.waitForTimeout(600);
const rcn=await text('#view .rcn');
ok(/送检/.test(rcn)&&/挂上号/.test(rcn),'实验页签里有对账');
ok(/对不上/.test(rcn),'对不上号的条数摆出来了');
const rcnRows=await ev(()=>[...document.querySelectorAll('.rcn-row')].length);
ok(rcnRows>0,'逐批对账：'+rcnRows+' 批');
ok(await ev(()=>!!document.querySelector('[data-rcn]')),'有「复核」入口');
const todo2=await ev(()=>[...document.querySelectorAll('.pjn-act')].map(b=>b.innerText.replace(/\s+/g,' ')));
ok(todo2.some(x=>/对账/.test(x)),'对账也出现在「待你处理」里，不用自己翻到实验页签');
/* 这张卡要真能点。「下一步」面板是 render 之后才塞进去的，
   index.html 里 q('[data-pjtab]') 在 render 当时扫 #view 绑的事件够不着它——
   2026-11-30 到 12-01 之间这张卡一直是个点不动的按钮。 */
await p.evaluate(()=>{S.pjtab='kb';render()});await p.waitForTimeout(500);
await p.evaluate(()=>{const b=document.querySelector('.pjn-act[data-pjtab="exp"]');b&&b.click()});
await p.waitForTimeout(500);
ok(await ev(()=>S.pjtab==='exp'),'点「对账」那张卡真的会跳到实验页签');
/* 改判必须填原因——这个动作会改变页头的达标数 */
await p.evaluate(()=>{const b=document.querySelector('[data-rcn]');b&&b.click()});
await p.waitForTimeout(500);
const dlgOpen=await ev(()=>!!document.querySelector('.rcn-sel'));
ok(dlgOpen,'复核弹窗能打开');
if(dlgOpen){
  await p.evaluate(()=>{const s=document.querySelector('.rcn-sel');if(s)s.value='measured'});
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#dlg button')].find(x=>x.value==='ok');b&&b.click()});
  await p.waitForTimeout(400);
  const err=await ev(()=>document.querySelector('#rcn-err')?.innerText||'');
  ok(/必须填原因/.test(err),'不填原因被拦住：'+err);
  await p.evaluate(()=>{const t=document.querySelector('#rcn-why');if(t)t.value='参考孔换过之后重新拟合，这条读数可用'});
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#dlg button')].find(x=>x.value==='ok');b&&b.click()});
  await p.waitForTimeout(800);
  const head=await text('#view .pjsp-hit');
  ok(/复核改判/.test(head),'改判之后页头标出来了：'+head.replace(/\n/g,' '));
  const log=await ev(()=>JSON.stringify((typeof REJUDGE!=='undefined'?REJUDGE:[]).slice(-1)));
  ok(/"why":"[^"]+"/.test(log)&&/"from":/.test(log),'留痕记了原来是什么、改成什么、为什么');
}

console.log('\n════ UC-3 抗病毒小分子｜白研究员｜ViraForge ════');
console.log('（原型里没有这条线的数据，查的是结构性有无）');
gap('漏斗只有一层','这条线是 3000 万 → 每靶点 1 万 → 复核重排 → 每靶点 50，三级各有自己的筛选条件和模型');
gap('没有基准对象','「我们的模型在 OpenBind EV-A71 2A 上比 Boltz-2 高多少？去泄漏了吗？」——没有基准就回答不了');

console.log('\n════ 模式切换｜五个方向｜2026-12-01 期三 + 期四 ════');

console.log('\n— 方向决定的四件事 —');
const four=await ev(()=>MODES.map(m=>({
  k:m.k,n:m.n,
  规格:(m.fields||[]).map(x=>FIELD[x]&&FIELD[x].n).join('、'),
  候选:CANDKIND[m.cand].n, 验证:m.verify.n, 对照:m.bl})));
ok(four.length===5,'五个方向都在：'+four.map(x=>x.n).join('、'));
ok(four.every(x=>x.规格&&x.候选&&x.验证&&x.对照),
   '每个方向都定了规格书字段、候选类型、验证通道、对照来源');
ok(new Set(four.map(x=>x.候选)).size===5,
   '五个方向的候选类型各不相同：'+four.map(x=>x.候选).join('、'));
ok(new Set(four.map(x=>x.验证)).size===5,
   '验证通道也各不相同：'+four.map(x=>x.验证).join('、'));

console.log('\n— 切到暗病毒，页面真的变了 —');
await p.evaluate(()=>{S.pid='p4';S.pjtab='tool';go('project')});
await p.waitForTimeout(800);
const h4=await text('#view .pjsp');
ok(/暗病毒/.test(h4),'页头标出方向');
ok(/Ct 值/.test(h4)&&!/ΔTm/.test(h4),'规格书换成这个方向的字段，不再是 ΔTm：'
   +(h4.match(/qPCR[^，]{0,40}/)||['—'])[0]);
ok(/最强基线召回率/.test(h4),'对照说清跟谁比，并带出处');
ok(/59\.4%/.test(h4),'对照值摆出来了');

console.log('\n— 没有数据就说没有，不拿蛋白的数去顶 —');
const n4=await ev(()=>({cands:CANDS('p4').length,
  dsets:(typeof DSETS==='function'?DSETS('p4').length:0),
  batches:(typeof BATCHES!=='undefined'?BATCHES.filter(b=>b.pid==='p4').length:0)}));
ok(n4.cands===0&&n4.dsets===0&&n4.batches===0,
   '暗病毒课题没有被铺上蛋白示例数据：候选 '+n4.cands+'、数据集 '+n4.dsets+'、批次 '+n4.batches);
ok(/还没有数据/.test(h4),'规格书每条照实说「还没有数据」');
const anyNum=await ev(()=>{const t=document.querySelector('#view .pjsp').innerText;
  return /\d+\s*条测过|全部达标/.test(t)});
ok(!anyNum,'没有凭空出现的「N 条测过」');

console.log('\n— 工具按方向过滤，缺什么写明白 —');
const tl=await ev(()=>({
  用得上:[...document.querySelectorAll('.pjx-f-n')].map(x=>x.innerText.trim()),
  缺:[...document.querySelectorAll('.mdmiss li')].map(x=>x.innerText.trim()),
  标题:(document.querySelector('.pjx-side-h .lbl')||{}).innerText||''}));
ok(/暗病毒用得上/.test(tl.标题),'工具栏标题点明是按方向筛的：'+tl.标题);
ok(!tl.用得上.some(x=>/ProteinMPNN|Protenix|ThermoMPNN|UniProt|PDB/.test(x)),
   '蛋白专用的工具和数据源没有摆在暗病毒课题里：'+(tl.用得上.join('、')||'（空）'));
ok(tl.缺.length>0,'这个方向缺什么逐条写出来了：'+tl.缺.length+' 条');

console.log('\n— 送验证连到这个方向的通道 —');
await p.evaluate(()=>{S.pjtab='exp';render()});await p.waitForTimeout(600);
const ex4=await text('#view .pjx-exps');
ok(/RT-PCR/.test(ex4),'实验页签的标题是这个方向的验证通道');
ok(/还没接进产品/.test(ex4),'通道没接进来的照实说，不给一个点进去只认蛋白的入口');
const hasAdd=await ev(()=>!!document.querySelector('.pjx-exps [data-act="labnew"]'));
ok(!hasAdd,'没接通的方向不给「发起新实验」按钮');

console.log('\n— 蛋白那条线一点没变 —');
await p.evaluate(()=>{S.pid='p1';S.pjtab='tool';go('project')});await p.waitForTimeout(800);
const t1=await ev(()=>({
  标题:(document.querySelector('.pjx-side-h .lbl')||{}).innerText||'',
  工具:[...document.querySelectorAll('.pjx-f-n')].map(x=>x.innerText.trim()),
  缺:[...document.querySelectorAll('.mdmiss li')].length}));
ok(/蛋白质设计用得上/.test(t1.标题),'蛋白课题的工具栏标题：'+t1.标题);
ok(t1.工具.some(x=>/ProteinMPNN/.test(x)),'蛋白的工具一个没少：'+t1.工具.length+' 个');
ok(t1.缺===0,'蛋白这条线没有「还缺」清单——它是全的');
await p.evaluate(()=>{S.pjtab='exp';render()});await p.waitForTimeout(500);
ok(await ev(()=>!!document.querySelector('.pjx-exps [data-act="labnew"]')),
   '蛋白课题仍然能发起新实验');

console.log('\n— 新建课题要先选方向 —');
await go('projects');
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')]
  .find(x=>/新建课题/.test(x.innerText));b&&b.click()});
await p.waitForTimeout(600);
const picks=await ev(()=>[...document.querySelectorAll('.mdpick-i input[name=pmode]')]
  .map(i=>i.value));
ok(picks.length===5,'新建课题里五个方向都能选：'+picks.join('、'));
await p.evaluate(()=>{const i=document.querySelector('input[name=pmode][value=sleep]');
  if(i)i.checked=true;
  const n=document.getElementById('pn');if(n)n.value='自动分期一致性复核（测试）'});
await p.evaluate(()=>{const b=[...document.querySelectorAll('#dlg button')]
  .find(x=>x.value==='ok');b&&b.click()});
await p.waitForTimeout(900);
const made=await ev(()=>{const q=DB.projects[DB.projects.length-1];
  return {mode:q.mode,fields:(q.fields||[]).join('、'),
    名:(q.fields||[]).map(x=>FIELD[x]&&FIELD[x].n).join('、'),
    bl:q.tcp&&q.tcp.baseline&&q.tcp.baseline.n,
    v:q.tcp&&q.tcp.primary&&q.tcp.primary.v, 候选:candKind(q).n}});
ok(made.mode==='sleep','选了睡眠就建成睡眠方向的课题');
ok(/一致率/.test(made.名),'规格书按这个方向的模板预填了字段：'+made.名);
ok(made.候选==='记录段','候选类型跟着方向走：'+made.候选);
ok(made.v==null,'阈值留空等研究员填——产品不替他定一个数');
ok(!!made.bl,'对照来源也预填了：'+made.bl);

console.log('\n════ 蛋白改造表单｜2026-12-02 ════');
/* 四种输入形态，区别只在「研究员手上已经有什么」；
   输出只有两种（排序 / 生成），而且是推导出来的，不是让用户选的。 */
await p.evaluate(()=>{S.pid='p1';go('penew')});await p.waitForTimeout(700);
ok(await ev(()=>S.route==='penew'),'蛋白改造有自己的一页');
const g0=await ev(()=>[...document.querySelectorAll('#pe-goal option')].map(o=>o.innerText.trim()));
ok(g0.some(x=>/提升 ΔTm/.test(x))&&g0.some(x=>/降低 KD/.test(x)),
   '方向来自规格书，升降由字段自己定：'+g0.filter(x=>/ΔTm|KD/.test(x)).join('、'));

console.log('\n— 输出形态是推导出来的 —');
const shape=async fn=>{await p.evaluate(fn);await p.waitForTimeout(350);
  return await text('.pe-out')};
ok(/直接生成/.test(await shape(()=>{PE.goal='dTm';PE.useList=false;PE.useAnchor=false;PE.useMeasured=false;render()})),
   '只有野生型 + 方向 → 直接生成');
ok(/排序/.test(await shape(()=>{PE.useList=true;PE.listText='R59Q\nE73M\nH102A';render()}))
   &&/不再生成/.test(await text('.pe-out')),
   '给了候选清单 → 只排序，不再生成新的');
ok(/组合突变/.test(await shape(()=>{PE.useList=false;PE.listText='';PE.useAnchor=true;PE.anchorMut='R59Q';render()})),
   '给了锚点突变 → 找含它的组合');
ok(/组合突变/.test(await shape(()=>{PE.useAnchor=false;PE.useMeasured=true;render()})),
   '给了一批实测单点 → 在这批基础上找组合');

console.log('\n— 从候选库直接取，不用导 CSV —');
const take=await ev(()=>{PE.useMeasured=true;PE.goal='dTm';PE.mRound='all';render();
  const rows=peMeasured(PRJ(),'dTm','all');
  return {n:rows.length, 全单点:rows.every(r=>!/\//.test(r.mut)),
    有分数:rows.every(r=>typeof r.score==='number'),
    文案:document.querySelector('.pe-take p').innerText.replace(/\s+/g,' ')}});
ok(take.n>0,'从本课题候选库取到了实测单点：'+take.n+' 条');
ok(take.全单点,'只取单点突变——组合突变混进来口径就乱了');
ok(take.有分数,'每条都带实测分数');
ok(/组合突变不是单点/.test(take.文案),'界面说清楚了为什么没取全部：'+take.文案.slice(0,34));

console.log('\n— 锚点突变要和野生型对得上 —');
const anc=async m=>{await p.evaluate(x=>{PE.useAnchor=true;PE.anchorMut=x;render()},m);
  await p.waitForTimeout(300);
  return await ev(()=>{const e=document.querySelector('.pe-sub-f .pe-err');return e?e.innerText:''})};
ok(/A-位置-B/.test(await anc('abc')),'乱写的突变被拦住');
ok(/超出了野生型的长度/.test(await anc('R999Q')),'位置超出序列长度被拦住');
const wtErr=await anc('W59Q');
ok(/野生型第 59 位是 R/.test(wtErr),'起始残基和野生型对不上时点破：'+wtErr);
ok((await anc(await ev(()=>PRJ_WT.p1[58])+'59Q'))==='','对得上就放行');

console.log('\n— 生成的请求：带改判、写明不送什么 —');
/* 改判必须跟着走：「测定失败」复核成「有结果」会改变结论，
   不带它，模型学到的是错标签。 */
await p.evaluate(()=>{const c=DB.cands.find(x=>x.pid==='p1'&&mutsOf(x).length===1&&x.disposition==='failed');
  if(c)rejudge(c.id,'measured','用例测试：参考孔换过之后重新拟合');
  S.pid='p1';go('penew');PE.goal='dTm';PE.useMeasured=true;PE.useAnchor=false;PE.useList=false;render()});
await p.waitForTimeout(600);
ok(/复核改判/.test(await text('.pe-take p')),'取数时就标出有几条是改判过的');
await p.evaluate(()=>document.querySelector('[data-pe-make]').click());
await p.waitForTimeout(500);
const dlg=await text('#dlg');
ok(/会送出去的/.test(dlg)&&/不会送出去的/.test(dlg),'送出去之前先把送什么、不送什么摆出来');
ok(/课题名称/.test(dlg)&&/研究员身份/.test(dlg),'明确写出不送课题名和研究员身份');
ok(/还没有接进来/.test(dlg),'通道没接通照实说，不假装跑');
await p.evaluate(()=>{const b=[...document.querySelectorAll('#dlg button')].find(x=>x.value==='ok');b&&b.click()});
await p.waitForTimeout(600);
const out=await ev(()=>JSON.parse(peJson(PEQ('p1')[0])));
ok(out.measured_singles.length>0,'导出里带着那批实测：'+out.measured_singles.length+' 条');
ok(out.rejudgements.length>0&&out.rejudgements[0].why,
   '改判记录跟着走，而且带原因：'+JSON.stringify(out.rejudgements[0]).slice(0,54));
ok(out.objective.direction==='maximize','方向翻成了模型侧认得的写法：'+out.objective.direction);
ok(out.not_included&&out.not_included.length>=4,'导出里也写明不送什么：'+out.not_included.join('、'));

console.log('\n— 入口 —');
await p.evaluate(()=>{S.pid='p4';go('cands')});await p.waitForTimeout(500);
ok(!await ev(()=>!!document.querySelector('[data-nav="penew"]')),
   '别的方向没有改造入口——那条通道本来就不存在');
await p.evaluate(()=>{S.pid='p1';go('cands')});await p.waitForTimeout(500);
ok(await ev(()=>!!document.querySelector('[data-nav="penew"]')),'蛋白质设计方向的候选页上有「开一轮改造」');

console.log('\n════════════════ 小结 ════════════════');
console.log('UC-1（有数据，真跑）：'+pass+' 过　'+fail+' 红');
console.log('\n结构性缺口 '+gaps.length+' 条（不是这次改动造成的，是产品还没有的位置）：');
gaps.forEach(([m,w],i)=>console.log('  '+(i+1)+'. '+m+'\n     '+w));
console.log('\n运行时报错：'+(errs.length?errs.join(' | '):'无'));
await b.close();
process.exit(fail||errs.length?1:0);
})();
