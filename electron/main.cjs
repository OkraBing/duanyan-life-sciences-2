'use strict';
const {app,BrowserWindow,dialog,ipcMain,Menu,net,protocol,shell,session}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {openLibrary,within}=require('./library.cjs');
const home='duanyan://local/index.html';
const isMac=process.platform==='darwin';
const testing=!app.isPackaged&&process.env.DUANYAN_TEST_DIR;
if(testing)app.setPath('userData',testing);
protocol.registerSchemesAsPrivileged([{scheme:'duanyan',privileges:{secure:true,standard:true,supportFetchAPI:true}}]);
let win,db,lastSaved='',busy=false;
function saved(file){
  lastSaved=file;
  if(win&&!win.isDestroyed())win.webContents.send('saved',path.basename(file));
}
function isApp(url){return url.split('#')[0]===home}
async function handle({action,id,rel,text}){
  if([action,id,rel,text].some(x=>typeof x!=='string'))throw Error('无效的请求');
  switch(action){
    case 'projects':return db.projects();
    case 'choose':{
      const dir=testing?path.join(testing,'测试项目'):(await dialog.showOpenDialog(win,{title:'选择研究项目文件夹',properties:['openDirectory','createDirectory']})).filePaths[0];
      return dir?db.choose(dir):null;
    }
    case 'forget':return db.forget(id);
    case 'list':return db.list(id,rel);
    case 'read':return db.read(id,rel);
    case 'show':{
      const dir=await db.resolve(id,rel);
      if(!(await fs.stat(dir)).isDirectory())throw Error('请选择文件夹');
      shell.showItemInFolder(dir);
      return true;
    }
    case 'locate':if(!lastSaved)throw Error('尚未保存文件');
      await fs.access(lastSaved);shell.showItemInFolder(lastSaved);return true;
    case 'save':{
      const base=id?await db.resolve(id).catch(()=>app.getPath('documents')):app.getPath('documents');
      const dest=testing?path.join(testing,'export.txt'):(await dialog.showSaveDialog(win,{
        title:'另存对话正文',defaultPath:path.join(base,'科研对话-'+Date.now()+'.txt'),filters:[{name:'文本文件',extensions:['txt']}]
      })).filePath;
      if(!dest)return null;
      if(!/\.txt$/i.test(dest))throw Error('请保存为 TXT 文本文件');
      await fs.writeFile(dest,'\uFEFF'+text,'utf8');lastSaved=dest;
      return path.basename(dest);
    }
    default:throw Error('不支持的操作');
  }
}
function configure(){
  const site=path.join(app.getAppPath(),'dist','www');
  protocol.handle('duanyan',request=>{
    const u=new URL(request.url);
    let file;
    try{file=path.resolve(site,'.'+decodeURIComponent(u.pathname))}catch{return new Response(null,{status:400})}
    if(u.host!=='local'||!within(site,file))return new Response(null,{status:403});
    return net.fetch(pathToFileURL(file).href);
  });
  session.defaultSession.setPermissionRequestHandler((_web,_perm,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,done)=>done({cancel:true}));
  session.defaultSession.on('will-download',(event,item,sender)=>{
    if(sender!==win?.webContents||!isApp(sender.getURL())||!(/^(blob:|duanyan:|data:)/.test(item.getURL()))){event.preventDefault();return}
    item.once('done',(_e,state)=>{if(state==='completed')saved(item.getSavePath())});
  });
  ipcMain.handle('desktop',async(e,msg)=>{
    if(e.sender!==win?.webContents||e.senderFrame!==e.sender.mainFrame||!isApp(e.senderFrame.url))return {error:'来源无效'};
    const modal=['choose','save','forget'].includes(msg.action);
    if(modal&&busy)return {error:'请先完成当前操作'};
    if(modal)busy=true;
    try{return {value:await handle(msg)}}catch(err){
      return {error:err.code?'无法访问，请检查文件路径和读写权限。':err.message};
    }finally{if(modal)busy=false}
  });
  Menu.setApplicationMenu(isMac?Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]):null);
}
async function openWindow(){
  win=new BrowserWindow({show:false,width:1380,height:890,minWidth:840,minHeight:580,title:'端砚 · 生命科学',webPreferences:{
    preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false
  }});
  win.webContents.on('will-navigate',(event,url)=>{if(!isApp(url))event.preventDefault()});
  win.webContents.setWindowOpenHandler(({url})=>{
    if(/^https:\/\//i.test(url)&&!testing){
      dialog.showMessageBox(win,{message:'在默认浏览器中打开外部链接？',detail:url,buttons:['取消','打开'],defaultId:0,cancelId:0}).then(({response})=>{if(response===1)shell.openExternal(url)});
    }
    return {action:'deny'};
  });
  win.on('closed',()=>{win=null});
  await win.loadURL(home);
  if(testing){await require('../test/check-window.cjs')(win,testing);app.exit(0)}
  else win.show();
}
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{if(win){win.restore();win.focus()}});
  app.on('window-all-closed',()=>{if(!isMac)app.quit()});
  app.whenReady().then(async()=>{
    db=await openLibrary(path.join(app.getPath('userData'),'projects.json'));
    configure();
    await openWindow();
    app.on('activate',()=>{if(!win)openWindow()});
  }).catch(err=>{console.error(err);if(!testing)dialog.showErrorBox('端砚启动失败',err.message);app.exit(1)});
}
