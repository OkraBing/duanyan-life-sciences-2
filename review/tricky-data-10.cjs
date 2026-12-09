/* 数据完整性 · 十轮
   问的不是「跑不跑得起来」，是「点进去有没有东西，那些数站不站得住」。

   十轮各打一个角度：
     ① 每条路由都渲染出实质内容
     ② 界面上不出现 undefined / NaN / [object Object]
     ③ 十二份数据的预览页三块齐全
     ④ 数字自洽：混淆矩阵、分层合计、漏斗、对账
     ⑤ 执行过程（CoT）每一步都完整
     ⑥ 五段新对话的卡片都渲染得出东西
     ⑦ 编的数要标「演示数据」，真的数要有出处
     ⑧ 新板块的表里没有空单元格
     ⑨ 文件导入页十二行都在，格式列非空，预览键都在
     ⑩ 重复初始化不产生重复会话或重复分组

   跑法：node review/tricky-data-10.cjs index.html          */
const path=require('node:path');
const {chromium}=require('../test-browser.cjs');
const file=path.resolve(process.argv[2]||'index.html');

(async()=>{
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
/* 外网一律断掉：这一轮测的是本地数据齐不齐，不是接口通不通。
   断网时界面该说「接口暂不可用」，不该空着。 */
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+file);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof render==='function');
await p.waitForTimeout(600);

const bad=[];
const say=(ok,m,d)=>{console.log((ok?'  ✅ ':'  ❌ ')+m+(d?'　'+d:''));if(!ok)bad.push(m)};

/* ① 每条路由都渲染出实质内容 ------------------------------------- */
console.log('\n① 每条路由点进去都要有东西');
let r=await p.evaluate(()=>{
  const out=[],keys=Object.keys(NAV_ROUTE);
  for(const k of keys){
    let rec={k,n:NAVNAME[k]||k};
    try{
      go(k);render();
      const v=document.getElementById('view');
      const t=v?v.innerText.replace(/\s+/g,' ').trim():'';
      rec.len=t.length;rec.head=t.slice(0,40);
      rec.empty=!!(v&&v.querySelector('.rw-hint,.empty,.rw-empty'));
    }catch(e){rec.err=String(e.message||e)}
    out.push(rec);
  }
  return out;
});
const broken=r.filter(x=>x.err);
const thin=r.filter(x=>!x.err&&x.len<30&&!x.empty);
say(!broken.length,'没有渲染时报错的路由',broken.length?broken.map(x=>x.k+'：'+x.err).join(' / '):'共 '+r.length+' 条');
say(!thin.length,'没有空白页（短内容必须是明确空态）',thin.length?thin.map(x=>x.k+'（'+x.len+' 字）').join('、'):'');

/* ② 界面上不出现 undefined / NaN / [object Object] ------------------ */
console.log('\n② 界面上不许漏出 undefined / NaN / [object Object]');
r=await p.evaluate(()=>{
  const hits=[];
  for(const k of Object.keys(NAV_ROUTE)){
    try{go(k);render()}catch(e){continue}
    const t=(document.getElementById('view')||{}).innerText||'';
    for(const w of ['undefined','NaN','[object Object]','null,','，null'])
      if(t.includes(w))hits.push(k+' → '+w);
  }
  return hits;
});
say(!r.length,'没有漏出内部值',r.length?r.slice(0,6).join(' / '):'');

/* ③ 十二份数据的预览页 -------------------------------------------- */
console.log('\n③ 十二份数据，每份预览页都要有文件信息 / 主视图 / 来源');
r=await p.evaluate(()=>{
  const out=[];
  for(const d of BV_DATASETS){
    let rec={id:d.id,name:d.name};
    try{
      actions.bvOpen(d.id);render();
      const v=document.getElementById('view');
      const t=v.innerText.replace(/\s+/g,' ');
      rec.meta=!!v.querySelector('.bv-meta');
      rec.from=!!v.querySelector('.bv-from');
      rec.svg=v.querySelectorAll('svg').length;
      rec.table=v.querySelectorAll('.rw-table table tbody tr').length;
      rec.len=t.length;
      rec.title=t.slice(0,30);
    }catch(e){rec.err=String(e.message||e)}
    out.push(rec);
  }
  return out;
});
for(const x of r){
  const ok=!x.err&&x.meta&&x.from&&x.len>200&&(x.svg>0||x.table>0);
  say(ok,x.name,x.err?x.err:('信息块 '+x.meta+' · 来源 '+x.from+' · 图 '+x.svg+' · 表行 '+x.table+' · '+x.len+' 字'));
}

/* ④ 数字自洽 ------------------------------------------------------ */
console.log('\n④ 卡片上的数要自己对得上');
r=await p.evaluate(()=>{
  const rows=sbMatrix.map(row=>row.reduce((a,b)=>a+b,0));
  const tierSum=dvTiers.reduce((a,t)=>a+t[1],0);
  const votuStage=dvStages.find(s=>s[0]==='vOTU')[1];
  const recon=Object.fromEntries(dvRecon);
  return {rows,tierSum,votuStage,recon,
    funnel:dvStages.map(s=>s[1]),
    stageNames:dvStages.map(s=>s[0])};
});
say(r.rows.every(x=>x===100),'混淆矩阵每行合计 = 100%','实际 '+r.rows.join(' / '));
say(r.tierSum===63938,'新颖度分层合计 = vOTU 总数 63 938','实际 '+r.tierSum);
say(r.votuStage===63938,'漏斗里的 vOTU 和分层用的是同一个数','漏斗 '+r.votuStage);
say(r.recon['首轮阳性']+r.recon['首轮阴性']===r.recon['送检'],'对账：首轮阳性 + 首轮阴性 = 送检',r.recon['首轮阳性']+' + '+r.recon['首轮阴性']+' = '+r.recon['送检']);
say(r.recon['复核改判为阳性']===r.recon['首轮阴性'],'对账：改判数 = 首轮阴性数','改判 '+r.recon['复核改判为阳性']);
say(r.recon['最终阳性']===r.recon['送检'],'对账：最终阳性 = 送检（精确率 100% 的前提）','最终 '+r.recon['最终阳性']);
const want=[91870,381715,63938,2360333,639737];
say(JSON.stringify(r.funnel)===JSON.stringify(want),'漏斗五段和 NexoMiner 材料一致','实际 '+r.funnel.join(' → '));

/* ⑤ 执行过程每一步都完整 ------------------------------------------ */
console.log('\n⑤ 执行过程（CoT）每一步都要有类型、名字、合法耗时');
r=await p.evaluate(()=>{
  const ids=['example-seekbrain-turn','example-seekbrain-psg',
             'example-nexominer-mine','example-nexominer-struct','example-nexominer-recon'];
  const out=[];
  for(const id of ids){
    const msgs=CONV[id]||[];
    const ai=msgs.filter(m=>m.role==='ai');
    for(const m of ai){
      const c=m.cot;
      if(!c){out.push({id,bad:'这条回复没有执行过程'});continue}
      const steps=c.steps||[];
      const noKind=steps.filter(s=>!s.k||!(s.k in TRACE_K));
      const noName=steps.filter(s=>!s.n);
      const badMs=steps.filter(s=>s.ms!=null&&!(s.ms>=0));
      out.push({id,n:steps.length,noKind:noKind.length,noName:noName.length,badMs:badMs.length,
        kinds:[...new Set(steps.map(s=>s.k))].join('/')});
    }
  }
  return out;
});
for(const x of r){
  if(x.bad){say(false,x.id,x.bad);continue}
  say(x.n>=5&&!x.noKind&&!x.noName&&!x.badMs,x.id,
    x.n+' 步 · 类型 '+x.kinds+(x.noKind?' · 缺类型 '+x.noKind:'')+(x.noName?' · 缺名字 '+x.noName:'')+(x.badMs?' · 耗时异常 '+x.badMs:''));
}

/* ⑥ 新对话的卡片都渲染得出东西 ------------------------------------ */
console.log('\n⑥ 五段对话里每一张卡片都要渲染出内容');
r=await p.evaluate(()=>{
  const ids=['example-seekbrain-turn','example-seekbrain-psg',
             'example-nexominer-mine','example-nexominer-struct','example-nexominer-recon'];
  const out=[];
  for(const id of ids){
    for(const m of (CONV[id]||[])){
      for(const c of (m.cards||[])){
        let rec={id,t:c.t};
        try{
          const html=CARD[c.t]?CARD[c.t](c):'';
          rec.len=(html||'').length;
          rec.hasNum=/\d/.test(html||'');
        }catch(e){rec.err=String(e.message||e)}
        out.push(rec);
      }
    }
  }
  return out;
});
for(const x of r)say(!x.err&&x.len>200&&x.hasNum,x.id+' · '+x.t,x.err?x.err:(x.len+' 字节'+(x.hasNum?'':' · 没有任何数字')));

/* ⑦ 编的数要标清楚 ------------------------------------------------ */
console.log('\n⑦ 演示数据要标、真实数要有出处');
r=await p.evaluate(()=>{
  const mark=t=>/演示|示意|原型|来源|材料|论文|信度|项目/.test(t);
  const out=[];
  for(const d of BV_DATASETS){
    actions.bvOpen(d.id);render();
    const t=document.getElementById('view').innerText;
    out.push({k:'数据 · '+d.name,ok:mark(t)});
  }
  const cards=['sbTrack','sbStats','sbRecipe','sbConfusion','sbStage',
               'dvFunnel','dvTiers','dvTree','dvRecall','dvStruct','dvRecon'];
  for(const t of cards){
    let html='';
    try{html=CARD[t]({id:'x',t})}catch(e){html=''}
    const txt=html.replace(/<[^>]*>/g,' ');
    out.push({k:'卡片 · '+t,ok:mark(txt)});
  }
  return out;
});
for(const x of r)say(x.ok,x.k,x.ok?'':'没有写明是演示数据，也没有给出处');

/* ⑧ 新板块的表里没有空单元格 -------------------------------------- */
console.log('\n⑧ 表格里不许有空单元格');
r=await p.evaluate(()=>{
  const hits=[];
  for(const d of BV_DATASETS){
    actions.bvOpen(d.id);render();
    document.querySelectorAll('#view .rw-table table tbody tr').forEach((tr,i)=>{
      [...tr.children].forEach((td,j)=>{
        if(!td.innerText.trim())hits.push(d.name+' 第 '+(i+1)+' 行第 '+(j+1)+' 列');
      });
    });
  }
  return hits;
});
say(!r.length,'预览页的表格没有空格子',r.length?r.slice(0,5).join('、'):'');

/* ⑨ 文件导入页 ---------------------------------------------------- */
console.log('\n⑨ 文件导入页：十二行都在，格式列非空，预览键都在');
r=await p.evaluate(()=>{
  DBT.tab='mine';DBT.section='imports';go('data');render();
  const btns=[...document.querySelectorAll('#view [data-rw="bvOpen"]')].map(b=>b.dataset.id);
  const rows=[...document.querySelectorAll('#view .rw-table table tbody tr')];
  const mine=rows.filter(tr=>/\.(nwb|edf|csv|gz|fasta|domtblout|tsv|xlsx|pdb)$/i.test(tr.children[1]?.innerText||''));
  const noFmt=mine.filter(tr=>!(tr.children[2]?.innerText||'').trim());
  return {btns:btns.length,ids:BV_DATASETS.length,rows:rows.length,noFmt:noFmt.length,
    missing:BV_DATASETS.map(d=>d.id).filter(id=>!btns.includes(id))};
});
say(r.btns===r.ids,'十二份数据都有预览键',r.btns+' / '+r.ids+(r.missing.length?' · 缺 '+r.missing.join('、'):''));
say(!r.noFmt,'格式列都填了','空的 '+r.noFmt+' 行（总 '+r.rows+' 行）');

/* ⑩ 重复初始化不产生重复 ------------------------------------------ */
console.log('\n⑩ 再初始化一次，不许多出重复会话或重复分组');
r=await p.evaluate(()=>{
  const before={s:SESSIONS.length,g:chatGroups.length};
  sbRestore();dvRestore();
  const names=chatGroups.map(g=>g.name);
  const dupG=names.filter((n,i)=>names.indexOf(n)!==i);
  const ids=SESSIONS.map(s=>s.id);
  const dupS=ids.filter((n,i)=>ids.indexOf(n)!==i);
  const members=chatGroups.flatMap(g=>g.members);
  const dupM=members.filter((n,i)=>members.indexOf(n)!==i);
  return {before,after:{s:SESSIONS.length,g:chatGroups.length},dupG,dupS,dupM};
});
say(r.before.s===r.after.s,'会话数没变',r.before.s+' → '+r.after.s);
say(r.before.g===r.after.g,'分组数没变',r.before.g+' → '+r.after.g);
say(!r.dupG.length,'没有同名分组',r.dupG.join('、'));
say(!r.dupS.length,'没有重复会话',r.dupS.join('、'));
say(!r.dupM.length,'一段会话没有同时挂在两处',r.dupM.join('、'));

console.log('\nJS 错误：'+(errs.length?errs.slice(0,5).join(' / '):'无'));
console.log(bad.length?'\n❌ '+bad.length+' 处不过：\n  - '+bad.join('\n  - '):'\n✅ 十轮全过');
await b.close();
process.exit(bad.length||errs.length?1:0);
})();
