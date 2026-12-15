const fs=require('node:fs'),cp=require('node:child_process');
process.chdir(__dirname+'/..');
fs.mkdirSync('dist/www',{recursive:true});
cp.execFileSync(process.execPath,['wrap.js','src/index.html','dist/www/index.html']);
const read=name=>fs.readFileSync(name,'utf8');
let src=read('dist/www/index.html');
function replace(target,value){
 if(!src.includes(target))throw Error(target);
 src=src.replace(target,()=>value);
}
replace(read('src/chat-groups.js'),read('desktop/projects.js'));
replace("row('group','移至分组')","row('group','移至项目')");
replace("lbl.textContent='未分组'","lbl.textContent='独立对话'");
replace('<head>',"<head><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\">");
replace('<body>','<body><script>window.DY_MVP=1</script><link rel="stylesheet" href="desktop.css">');
replace('https://cdnjs.cloudflare.com/ajax/libs/3Dmol/2.5.2/3Dmol-min.js','./3Dmol-min.js');
src=src.replace(/<link rel="stylesheet" href="https:\/\/fonts.googleapis.com[^>]+>/g,'');
replace('<script src="./site-config.js"></script>','<script>window.DUANYAN_CONFIG={managedProxy:false}</script>');
replace('NAV_ROUTE.sharedchat=1;',read('desktop/local.js')+'\nNAV_ROUTE.sharedchat=1;');
replace('aria-label="上传文件" title="上传文件"','aria-label="添加文件或引用" title="添加文件或引用"');
replace('上传文件</span><span class="sb">从这台电脑选','添加本地文件</span><span class="sb">从这台电脑选');
replace('data-go="__mat"','data-go="__project"><span class="ck"></span><span><span class="nm">从本地项目引用</span></span></button><button class="menu-i is-go" type="button" data-go="__mat"');
replace("if(v==='__up'){","if(v==='__project'){window.localProjects();return}if(v==='__up'){");
replace("x.name+' · '+x.id","x.name+' · '+(x.local?x.version:x.id)");
replace("else document.documentElement.removeAttribute('data-theme')","else document.documentElement.setAttribute('data-theme',matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')");
fs.writeFileSync('dist/www/index.html',src);
for(const f of ['desktop.css','3Dmol-min.js'])fs.copyFileSync('desktop/'+f,'dist/www/'+f);
fs.cpSync('assets','dist/www/assets',{recursive:true});

for(const f of ['3Dmol-LICENSE.txt','3Dmol-min.js.LICENSE.txt'])fs.copyFileSync('desktop/'+f,'dist/www/'+f);
