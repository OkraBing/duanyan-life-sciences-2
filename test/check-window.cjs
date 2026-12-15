const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async(win,dir)=>{
 const js=s=>win.webContents.executeJavaScript(s);
 const wait=async s=>{
  for(let i=0;i<80;i++){
   if(await js('!!('+s+')'))return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error(s+' '+await js("document.body.innerText.slice(-250)"));
 };
 const click=sel=>js('document.querySelector('+JSON.stringify(sel)+').click()');
 await wait("document.querySelector('.desk-strip')");
 assert.equal(await js("typeof require"),'undefined');
 await wait("document.querySelector('#chatGroups').textContent.includes('本地项目')");
 const restart=fs.existsSync(path.join(dir,'export.txt'));
 if(!restart){
  await click('[data-add-group]');
  await wait("document.querySelector('[title=\"sample.csv\"]')");
  await click('[title="sample.csv"]');
  await wait("document.querySelector('#desk pre')?.innerText.includes('A,42')");
  await click('[data-desk=toggle]');
  await click('[data-desk=attach]');
  await wait("document.querySelector('.rw-ref')?.textContent.includes('sample.csv')");
  await js("let a=document.querySelector('#ask');a.value='检查文件质量';a.dispatchEvent(new Event('input',{bubbles:true}));agentSend();keepNow()");
  await wait("document.querySelector('[data-desk=save]')");
  await click('[data-desk=save]');
  await wait("!document.getElementById('desk-note').hidden");
  assert.match(fs.readFileSync(path.join(dir,'export.txt'),'utf8'),/sample.csv/);
 }else{
  await wait("document.querySelector('[data-desk=project]')?.textContent.includes('测试项目')");
  await wait("document.querySelector('#view').innerText.includes('sample.csv')");
  await click('[data-desk=project]');
  await wait("document.querySelector('[title=\"sample.csv\"]')");
 }
 fs.writeFileSync(path.join(dir,restart?'pass1':'pass0'),'ok');
 console.log('PASS Electron project and chat '+restart);
};
