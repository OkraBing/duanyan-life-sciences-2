/* 改之前先把现在的样子逐页拍下来。
   视觉这件事脚本查不了，只能看——所以这一步不是可选的。

   一律用界面上真实存在的控件去点，不去 evaluate 里直接调内部函数：
   那一层的函数（selectThread、actions…）都关在 if(MVP){} 的块作用域里，
   外面取不到；而且用户也只能点得到按钮。

   用法：node review/shots-now.cjs mvp.html work/shots/before          */
const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('../test-browser.cjs');
const file=path.resolve(process.argv[2]||'mvp.html');
const out=path.resolve(process.argv[3]||'work/shots/before');
fs.mkdirSync(out,{recursive:true});

const chat=id=>async p=>{
  await p.evaluate(()=>go('chat'));
  await p.waitForTimeout(150);
  await p.click('[data-history-open="'+id+'"]');
};
const preview=id=>async p=>{
  await p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')});
  await p.waitForTimeout(200);
  await p.click('[data-rw="bvOpen"][data-id="'+id+'"]');
};

const shots=[
 ['01-对话落地',   async p=>{await p.evaluate(()=>{S.sid='';go('chat')})}],
 ['02-脑机理-行为', chat('example-seekbrain-turn')],
 ['03-脑机理-分期', chat('example-seekbrain-psg')],
 ['04-暗病毒-挖掘', chat('example-nexominer-mine')],
 ['05-暗病毒-结构', chat('example-nexominer-struct')],
 ['06-暗病毒-对账', chat('example-nexominer-recon')],
 ['07-数据库-收藏', async p=>p.evaluate(()=>{DBT.tab='mine';DBT.section='favorites';go('data')})],
 ['08-数据库-导入', async p=>p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')})],
 ['09-综合检索',   async p=>p.evaluate(()=>{DBT.tab='external';go('data')})],
 ['10-预览-NWB',   preview('bv-nwb-zebrafish')],
 ['11-预览-分期',  preview('bv-edf-psg')],
 ['12-预览-vOTU',  preview('bv-votu')],
 ['13-预览-结构',  preview('bv-pdb')],
 ['14-预览-对账',  preview('bv-qpcr')],
 ['15-专家工具',   async p=>p.evaluate(()=>go('shelf'))],
 ['16-工具详情',   async p=>{await p.evaluate(()=>go('shelf'));await p.waitForTimeout(150);
                             await p.click('[data-rw="toolDetail"][data-id="sleep"]')}],
 ['17-任务',       async p=>p.evaluate(()=>go('tasklist'))],
 ['18-设置',       async p=>p.evaluate(()=>go('set'))]
];

(async()=>{
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('  JS 错误：'+e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+file);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof render==='function');
await p.waitForTimeout(700);

for(const [name,act] of shots){
  try{
    await act(p);
    await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});
    await p.waitForTimeout(280);
    await p.screenshot({path:path.join(out,name+'.png')});
    const len=await p.evaluate(()=>(document.getElementById('view')||document.body).innerText.replace(/\s+/g,' ').trim().length);
    console.log('  ✅ '+name+'　'+len+' 字');
  }catch(e){console.log('  ❌ '+name+'　'+String(e.message||e).split('\n')[0].slice(0,90))}
}
console.log('\n截图在 '+out);
await b.close();
})();
