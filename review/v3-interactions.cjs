const {chromium}=require('../test-browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const phase=process.argv[2]||'after',out=path.join(__dirname,'v3-comparison',phase);
(async()=>{
 const browser=await chromium.launch();
 try {await Promise.all(['mvp','full'].flatMap(mode=>[1280,1440,1920].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  page.setDefaultTimeout(3500);
  await page.goto('http://127.0.0.1:'+(phase==='before'?8766:8767)+(mode==='full'?'/full/':'/'));
  const rows=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  const go=r=>page.evaluate(r=>go(r),r);
  const click=(s)=>page.locator(s).first().click();
  const text=()=>page.locator('#view').innerText();
  const shot=async n=>{if(width===1440)await page.screenshot({path:path.join(out,mode+'-'+n+'.png'),animations:'disabled'})};
  async function check(name,fn){const start=errors.length;try{
   await fn();assert.equal(errors.length,start,errors.slice(start).join('; '));rows.push({name,ok:true});
  }catch(e){rows.push({name,ok:false,error:e.message.slice(0,300)})}
  finally{await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));}}
  if(mode==='mvp'){
   await check('公共评测集逐项抽样预览',async()=>{await go('data');await click('[data-rw=dbPick][data-id=pub]');const ids=await page.locator('[data-rw=ccOpen]').evaluateAll(es=>[...new Set(es.map(e=>e.dataset.id))]);assert.equal(ids.length,3);for(const id of ids){await click('[data-rw=ccOpen][data-id="'+id+'"]');await click('[data-rw=ccSample][data-id="1"]');assert.ok(await page.locator('[data-rw=ccDownload]').count());await click('[data-rw=ccBack]')}});
   await check('工作台异常入口与多选筛选',async()=>{await go('researchdesk');await click('[data-rw=deskAttention]');assert.deepEqual(await page.locator('[data-task-state]:checked').evaluateAll(es=>es.map(e=>e.value||e.dataset.taskState).map((x,i)=>x==='on'?es[i].dataset.taskState:x).sort()),['失败','部分成功'].sort());await click('.task-state-filter summary');assert.ok(await page.locator('.task-state-filter[open]').count())});
   await check('真实批量任务详情与执行记录',async()=>{await go('researchdesk');await click('[data-rw=tab][data-id=批量任务]');await click('[data-rw=batch]');assert.match(await text(),/执行记录/);await shot('batch-detail')});
   await check('已有计划、执行明细与新建弹窗',async()=>{await go('researchdesk');await click('[data-rw=watchOpen]');assert.match(await text(),/周报/);await go('researchdesk');await click('[data-rw=run]');assert.ok((await text()).length>60);await go('researchdesk');await click('[data-rw=watchList]');await click('[data-rw=watchEdit]');assert.ok(await page.locator('dialog[open] textarea').count());await shot('schedule-form')});
   await check('我的文件全选、搜索空态和恢复',async()=>{await go('researchdesk');await click('[data-rw=openImportedFiles]');await click('[data-dataset-all]');assert.ok(await page.locator('[data-dataset-id]:checked').count());await page.locator('[data-dataset-search]').fill('zz-no-match-147');assert.equal(await page.locator('[data-dataset-id]').count(),0);await page.locator('[data-dataset-search]').fill('');assert.ok(await page.locator('[data-dataset-id]').count());await shot('my-files')});
   await check('文件操作栏打开 FASTA 预览',async()=>{await go('researchdesk');await click('[data-rw=openImportedFiles]');await click('[data-rw=openSequenceFile]');await page.waitForFunction(()=>S.route==='sequencefile');assert.ok((await text()).length>100)});
   await check('内置科研数据的专用预览',async()=>{await go('researchdesk');await click('[data-rw=openImportedFiles]');const ids=await page.locator('[data-rw=bvOpen]').evaluateAll(es=>es.map(e=>e.dataset.id));assert.ok(ids.length);for(const id of ids){await go('researchdesk');await click('[data-rw=openImportedFiles]');await click('[data-rw=bvOpen][data-id="'+id+'"]');assert.ok((await text()).length>100)}});
   await check('数据库公开评测集与工具详情',async()=>{await go('data');await click('[data-rw=dbPick][data-id=pub]');assert.match(await text(),/CellChain/);await go('shelf');const ids=await page.locator('[data-rw=toolDetail]').evaluateAll(es=>es.map(e=>e.dataset.id));for(const id of ids){await click('[data-rw=toolDetail][data-id="'+id+'"]');assert.ok((await text()).length>90);await go('shelf')}});
   await check('四种留出榜单、基线弹窗及多模型选择',async()=>{await go('vcbench');for(let i=0;i<4;i++){await click('[data-rw=benchTask][data-id="'+i+'"]');const values=await page.locator('.rw-table tbody tr td:nth-child(4)').allTextContents();assert.equal(values.length,9);assert.deepEqual(values.map(Number),values.map(Number).sort((a,b)=>a-b))}await click('[data-rw=benchCompare]');assert.ok(await page.locator('dialog[open]').count());await page.keyboard.press('Escape');await click('[data-rw=benchSubmit]');assert.ok(await page.locator('dialog[open] input[type=checkbox]').count()>1)});
   await check('对话内搜索及产出文件面板',async()=>{await go('chat');await click('[data-thread-ui=search]');await page.locator('dialog[open] input[type=search]').fill('血红蛋白');assert.ok(await page.locator('.thread-matches').innerText());await click('.thread-search [aria-label=关闭]');await click('[data-thread-ui=files]');assert.ok(await page.locator('dialog[open]').count())});
   await check('扰动对话的表达分布与键盘读数',async()=>{await page.locator('[data-history-open]').filter({hasText:'T 细胞药物扰动'}).first().click();const chart=page.locator('.cell-comparison').first();await chart.scrollIntoViewIfNeeded();const pick=chart.locator('[data-compare-key=gene]');await pick.selectOption('NKG7',{force:true});await page.locator('.cell-comparison [data-cell-tip]').first().focus();assert.match(await page.locator('.cell-comparison output').first().innerText(),/[%％]/);if(width===1440)await chart.screenshot({path:path.join(out,'mvp-distribution.png'),animations:'disabled'})});
   await check('H5AD 分页、表达层及细胞注释',async()=>{await go('tcellpreview');await shot('h5ad');await click('[data-cell-step="1"]');assert.match(await text(),/第 2 \/ 32/);await page.locator('[data-cell-key=size]').selectOption('32',{force:true});assert.match(await text(),/第 1 \/ 8/);await page.locator('[data-cell-key=layer]').selectOption('counts',{force:true});assert.match(await text(),/原始整数计数/);await page.getByText('细胞注释 obs',{exact:true}).click();assert.ok(await page.locator('details[open] table').count())});
   await check('新建对话的场景、工具与快速提示',async()=>{await page.locator('#side .nav').filter({hasText:'新建对话'}).first().click();await click('[data-rw=startScene][data-id="1"]');await click('[data-rw=startPrompt]');assert.ok((await page.locator('#ask').inputValue()).length>6);await shot('new-chat')});
  }else{
   await check('课题六个页签',async()=>{await go('project');for(const k of ['tool','exp','st','conv','ms','kb']){await click('[data-pjtab="'+k+'"]');assert.ok((await text()).length>100)}});
   await check('实验状态筛选与真实实验详情',async()=>{await go('lab');await click('[data-lv-filter=exception]');await click('[data-labgo]');assert.equal(await page.evaluate(()=>S.route),'labdet');assert.doesNotMatch(await text(),/找不到这个实验/)});
   await check('设备详情、搜索空态与恢复',async()=>{await go('devices');await click('[data-lv-device]');assert.equal(await page.evaluate(()=>S.route),'devicedetail');await go('devices');await page.locator('[data-lv-search]').fill('zz-no-device');assert.equal(await page.locator('[data-lv-device]').count(),0);await page.locator('[data-lv-search]').fill('');assert.ok(await page.locator('[data-lv-device]').count())});
   await check('我的工具版本详情',async()=>{await go('tools');await click('[data-rs-resource]');assert.equal(await page.evaluate(()=>S.route),'resdetail');assert.doesNotMatch(await text(),/资源不存在/)});
   await check('批量任务记录与计划详情',async()=>{await go('batchjobs');await click('[data-mvbatch]');assert.ok((await text()).length>70);await go('schedules');await click('[data-st-pick]');assert.match(await text(),/每日文献追踪/)});
  }
  fs.writeFileSync(path.join(out,mode+'-states-'+width+'.json'),JSON.stringify(rows,null,2));await page.close();
 })))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
