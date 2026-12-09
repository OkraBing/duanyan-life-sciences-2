const {chromium}=require('playwright');const path=require('path');
const R=process.argv[2],OUT=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1000}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+path.join(R,'mvp.html'),{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(4000);
 // 从对话进改造表单
 await p.evaluate(()=>go('chat'));await p.waitForTimeout(700);
 await p.selectOption('#mvexp','protein');await p.waitForTimeout(700);
 const entry=await p.evaluate(()=>!!document.querySelector('[data-mvgo="penew"]'));
 await p.click('[data-mvgo="penew"]');await p.waitForTimeout(1200);
 console.log('入口：',entry,' route=',await p.evaluate(()=>S.route));

 const setGoal=async()=>{const ok=await p.evaluate(()=>{const g=document.getElementById('pe-goal');
   if(!g)return false;const o=[...g.options].find(x=>x.value);if(!o)return false;
   PE.goal=o.value;render();return o.value});return ok};
 console.log('选方向：',await setGoal());await p.waitForTimeout(600);

 const shape=()=>p.evaluate(()=>{const s=peShape(PRJ());
   return {k:s.k,list:s.list.length,ms:s.ms.length,anchor:s.anchor}});
 console.log('A 只有野生型+方向 →',JSON.stringify(await shape()));

 // B 候选清单
 await p.evaluate(()=>{PE.useList=true;PE.listText='R59Q\nT70S\nK27A';render()});
 await p.waitForTimeout(500);
 console.log('B 加一批候选     →',JSON.stringify(await shape()));

 // C 锚点，组合写法
 await p.evaluate(()=>{PE.useList=false;PE.listText='';PE.useAnchor=true;
   PE.anchorMut='R59Q+T70S';PE.anchorScore='2.4';render()});
 await p.waitForTimeout(500);
 console.log('C 组合锚点       →',JSON.stringify(await shape()));
 console.log('  校验：',JSON.stringify(await p.evaluate(()=>peErrors(PRJ()))));

 // 锚点写错：位点对不上
 await p.evaluate(()=>{PE.anchorMut='A59Q';render()});await p.waitForTimeout(400);
 console.log('  故意写错 A59Q：',JSON.stringify(await p.evaluate(()=>peErrors(PRJ()).anchor||'（没报错）')));

 // D 实测，单点 vs 单点+组合
 await p.evaluate(()=>{PE.useAnchor=false;PE.anchorMut='';PE.useMeasured=true;
   PE.mKind='single';render()});
 await p.waitForTimeout(600);
 const sp=await p.evaluate(()=>peMeasuredSplit(PRJ(),PE.goal,PE.mRound));
 console.log('D 候选库里：',JSON.stringify(sp));
 console.log('  只要单点       →',JSON.stringify(await shape()));
 await p.evaluate(()=>{PE.mKind='all';render()});await p.waitForTimeout(600);
 console.log('  单点和组合都要 →',JSON.stringify(await shape()));
 await p.screenshot({path:path.join(OUT,'pe-form.png'),fullPage:true});
 console.log('报错：',errs.length?errs.slice(0,4):'无');
 await b.close()})();
