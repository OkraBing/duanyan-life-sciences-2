/* 全站文案盘点。
   UX writer 的第一步是「盘点」：把用户看得见的每一个字按位置列出来，
   包括最容易漏的 placeholder、tooltip、空态、按钮、徽标、aria-label。
   逐页人读不现实，所以先机器抓出来，再人看。

   用法：node review/copy-inventory.cjs [输出文件]
   默认写到 work/copy-inventory.md */
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const FILE='file://'+path.join(__dirname,'..','index.html');
const OUT=process.argv[2]||path.join(__dirname,'..','work','copy-inventory.md');

const PAGES=[
 {r:'workbench',n:'工作台'},
 {r:'chat',      n:'科研对话'},
 {r:'chats',     n:'全部对话'},
 {r:'projects',  n:'课题项目'},
 {r:'project',   n:'课题详情'},
 {r:'materials', n:'资料空间'},
 {r:'shared',    n:'与你共享'},
 {r:'sharednew', n:'新建共享课题'},
 {r:'lab',       n:'实验管理'},
 {r:'labnew',    n:'发起实验'},
 {r:'devices',   n:'设备管理'},
 {r:'shelf',     n:'科研工具'},
 {r:'toolnew',   n:'新建工具'},
 {r:'data',      n:'数据库'},
 {r:'databasenew',n:'新建数据库'},
 {r:'mdl',       n:'模型制备'},
 {r:'dsets',     n:'数据集'},
 {r:'dsnew',     n:'新建数据集'},
 {r:'trainnew',  n:'新建训练任务'},
 {r:'bnew',      n:'新建打分器'},
 {r:'set',       n:'模型接入'},
 {r:'schedules', n:'定时任务'},
 {r:'settings',  n:'系统设置'},
];

const grab=()=>{
 const V=document.getElementById('view');if(!V)return null;
 const vis=e=>{const r=e.getBoundingClientRect();
   const c=getComputedStyle(e);
   return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.opacity!=='0'};
 const txt=e=>(e.textContent||'').replace(/\s+/g,' ').trim();
 const out={h1:'',sub:'',btn:[],link:[],tab:[],ph:[],label:[],chip:[],empty:[],
            title:[],aria:[],small:[],heading:[]};
 const h1=V.querySelector('h1'); if(h1)out.h1=txt(h1);
 if(h1&&h1.parentElement){
   const p=h1.parentElement.querySelector('h1+p')||h1.nextElementSibling;
   if(p&&p.tagName==='P')out.sub=txt(p);
 }
 for(const e of V.querySelectorAll('h2,h3')) if(vis(e)&&txt(e))out.heading.push(txt(e));
 for(const e of V.querySelectorAll('button')){
   if(!vis(e))continue;const t=txt(e);
   if(t)out.btn.push(t+(e.disabled?'〔禁用〕':''));
 }
 for(const e of V.querySelectorAll('a,.lnk,.rh-link')) if(vis(e)&&txt(e))out.link.push(txt(e));
 for(const e of V.querySelectorAll('[role=tab],.pjx-tab,.rs-tabs button,.ctl-segi')) if(vis(e)&&txt(e))out.tab.push(txt(e));
 for(const e of V.querySelectorAll('input[placeholder],textarea[placeholder]')){
   if(!vis(e))continue;out.ph.push(e.getAttribute('placeholder'));
 }
 for(const e of V.querySelectorAll('label,.lbl,.frow>span:first-child')) if(vis(e)&&txt(e))out.label.push(txt(e));
 for(const e of V.querySelectorAll('.chip,.tag,.pill,.badge')) if(vis(e)&&txt(e))out.chip.push(txt(e));
 for(const e of V.querySelectorAll('[class*=empty],[class*=none]')) if(vis(e)&&txt(e))out.empty.push(txt(e));
 for(const e of V.querySelectorAll('[title]')){const t=e.getAttribute('title');if(t&&vis(e))out.title.push(t)}
 for(const e of V.querySelectorAll('[aria-label]')){const t=e.getAttribute('aria-label');if(t&&vis(e))out.aria.push(t)}
 for(const e of V.querySelectorAll('small,.t-xs,.mut2,.lv-small')) if(vis(e)&&txt(e)&&txt(e).length>4)out.small.push(txt(e));
 const uniq=a=>[...new Set(a)];
 for(const k of Object.keys(out)) if(Array.isArray(out[k]))out[k]=uniq(out[k]);
 return out;
};

(async()=>{
 const b=await chromium.launch();
 const p=await (await b.newContext({viewport:{width:1440,height:960}})).newPage();
 await p.goto(FILE,{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForTimeout(900);
 let md='# 全站文案盘点（机器抓的，供人读）\n\n';
 md+='抓的是 `#view` 里用户看得见的字，按位置分类。生成命令：`node review/copy-inventory.cjs`\n';
 for(const pg of PAGES){
  await p.evaluate(r=>{try{go(r)}catch(e){}},pg.r);
  await p.waitForTimeout(550);
  const d=await p.evaluate(grab);
  if(!d){md+=`\n## ${pg.n} \`${pg.r}\`\n\n（没渲染出来）\n`;continue}
  md+=`\n## ${pg.n} \`${pg.r}\`\n\n`;
  md+=`- **标题** ${d.h1||'（无）'}\n`;
  md+=`- **页头说明** ${d.sub||'（无）'}\n`;
  const sec=(k,n)=>{if(d[k]&&d[k].length)md+=`- **${n}**（${d[k].length}）${d[k].slice(0,24).map(x=>'`'+x+'`').join(' ')}\n`};
  sec('tab','页签');sec('heading','小标题');sec('btn','按钮');sec('link','链接');
  sec('ph','输入框占位');sec('label','字段名');sec('chip','徽标');
  sec('empty','空态');sec('small','小字');sec('title','tooltip');sec('aria','无障碍标签');
 }
 fs.mkdirSync(path.dirname(OUT),{recursive:true});
 fs.writeFileSync(OUT,md);
 console.log('写到 '+OUT+'，共 '+PAGES.length+' 页，'+md.split('\n').length+' 行');
 await b.close();
})();
