const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duanyan-ui-'));
fs.mkdirSync(path.join(dir,'测试项目'));
fs.writeFileSync(path.join(dir,'测试项目','sample.csv'),'name,value\nA,42');
for(let n=0;n<2;n++){
 const r=cp.spawnSync(require('electron'),['.'],{stdio:'inherit',timeout:60000,env:{...process.env,DUANYAN_TEST_DIR:dir}});
 if(r.error||r.status!==0||!fs.existsSync(path.join(dir,'pass'+n)))throw r.error||Error('启动测试失败 '+n+' '+r.status);
}
console.log('PASS restart');
