const {chromium}=require('../test-browser.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 await Promise.all(['before','after'].map(async phase=>{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),rows=[];
  await page.goto('http://127.0.0.1:'+(phase==='after'?8767:8766));
  const threads=await page.locator('[data-history-open]').evaluateAll(es=>Object.entries(Object.fromEntries(es.map(e=>[e.dataset.historyOpen,e.textContent.trim()]))));
  for(const [id,name] of threads){
   try{await page.locator('[data-history-open="'+id+'"]').first().click();const turns=await page.locator('#view .turn-ai').count();assert.ok(turns);rows.push({name,turns,ok:true});}
   catch(e){rows.push({name,ok:false,error:e.message.slice(0,200)})}
  }
  try{await page.locator('[data-reply-action=share]').first().click();await page.locator('dialog [data-all]').check();await page.locator('dialog [data-generate]').click();const url=await page.locator('dialog output a').getAttribute('href');await page.goto(url);assert.ok((await page.locator('#view').innerText()).length>100);assert.doesNotMatch(await page.locator('#view').innerText(),/无法读取/);rows.push({name:'在隔离浏览器中打开选中消息的分享页',ok:true})}catch(e){rows.push({name:'分享预览',ok:false,error:e.message.slice(0,200)})}
  fs.writeFileSync(path.join(__dirname,'v3-comparison',phase,'conversations.json'),JSON.stringify(rows,null,2));await page.close();
 }));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
