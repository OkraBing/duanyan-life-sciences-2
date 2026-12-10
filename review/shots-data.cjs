const path=require('node:path'),fs=require('node:fs');
const {chromium}=require('../test-browser.cjs');
const out=path.resolve('work/shots/data');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
p.on('pageerror',e=>console.log('  JS 错误：'+e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+path.resolve('mvp.html'));
await p.waitForFunction(()=>typeof S!=='undefined');await p.waitForTimeout(700);
for(const [sec,name] of [['favorites','01-个人收藏'],['imports','02-文件导入'],['results','03-任务结果']]){
  await p.evaluate(k=>{DBT.tab='mine';DBT.section=k;go('data')},sec);
  await p.waitForTimeout(260);
  await p.screenshot({path:path.join(out,name+'.png')});
  console.log('  ✅ '+name);
}
// 勾一行，看批量条出不出来
await p.evaluate(()=>{DBT.section='imports';go('data')});await p.waitForTimeout(200);
const box=p.locator('#view [data-dataset-id]').first();
if(await box.count()){await box.check();await p.waitForTimeout(260);
  await p.screenshot({path:path.join(out,'04-选中后.png')});console.log('  ✅ 04-选中后');}
const idle=await p.evaluate(()=>{DBT.section='favorites';go('data');
  return !!document.querySelector('#view .rw-bulk.is-idle')});
console.log('  个人收藏（没选东西）批量条隐藏：',idle);
await b.close()})();
