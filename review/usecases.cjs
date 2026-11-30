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
const canRank=await ev(()=>!!document.querySelector('[data-sortk],[data-sort],.fbar-sel'));
if(!canRank)gap('挑候选表达不了「优先挑 KD 已达标的」','这句话里有三个条件：轮次、条数、排序依据。现在的入口只能表达条数');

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

console.log('\n— 收尾 · 这一轮能写进文章吗 —');
const hasDraft=await ev(()=>{const t=document.body.innerText;return /成稿|稿件|图表库|结论归档/.test(t)});
if(!hasDraft)gap('没有「成稿」的承接','用例里的「把 R5 的结果整理成一张图」——图出来之后挂在哪、数据变了怎么办，产品里没有位置');

console.log('\n════ UC-2 暗病毒｜许研究员｜ViraAtlas ════');
console.log('（原型里没有这条线的数据，查的是结构性有无）');
const candFields=await ev(()=>{
  try{const c=(DB.cands||[])[0]||{};return Object.keys(c)}catch(e){return []}});
if(candFields.includes('mut')||candFields.includes('muts'))
  gap('候选写死成分子变体','这条线的候选是 vOTU 和蛋白家族，不是 mut/seq/parent。候选字段：'+candFields.slice(0,8).join('、'));
const bigList=await ev(()=>{try{return (DB.cands||[]).length}catch(e){return 0}});
if(bigList<1000)gap('列表是按几十条设计的','这条线是 63,938 个 vOTU，差四个数量级。当前最大候选数：'+bigList);
const hasBaseline=await ev(()=>{try{
  return (DB.projects||[]).some(p=>{const t=(typeof tcpOf==='function')?tcpOf(p):null;
    return t&&JSON.stringify(t).includes('baseline')})}catch(e){return false}});
if(!hasBaseline)gap('规格书没有「对照」这一栏','目标形如「召回率要超过最强基线 59.4%」，没有对照的命中率没有参照');
const hasRejudge=await ev(()=>/改判|复核改判|对账/.test(document.body.innerText));
if(!hasRejudge)gap('没有对账与改判的位置','材料里 163/195 阳性复核后 32 条改判为假阴性，精确度从 83.6% 变成 100%——这个动作直接决定最终数字');

console.log('\n════ UC-3 抗病毒小分子｜白研究员｜ViraForge ════');
console.log('（原型里没有这条线的数据，查的是结构性有无）');
gap('漏斗只有一层','这条线是 3000 万 → 每靶点 1 万 → 复核重排 → 每靶点 50，三级各有自己的筛选条件和模型');
gap('没有基准对象','「我们的模型在 OpenBind EV-A71 2A 上比 Boltz-2 高多少？去泄漏了吗？」——没有基准就回答不了');

console.log('\n════════════════ 小结 ════════════════');
console.log('UC-1（有数据，真跑）：'+pass+' 过　'+fail+' 红');
console.log('\n结构性缺口 '+gaps.length+' 条（不是这次改动造成的，是产品还没有的位置）：');
gaps.forEach(([m,w],i)=>console.log('  '+(i+1)+'. '+m+'\n     '+w));
console.log('\n运行时报错：'+(errs.length?errs.join(' | '):'无'));
await b.close();
process.exit(fail||errs.length?1:0);
})();
