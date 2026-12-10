/* 盘点全站的筛选器 / 下拉框：它们在哪、挨着谁、对不对齐、换不换行 */
const {chromium}=require('playwright');const path=require('path');
const file=path.resolve('mvp.html');
const PAGES=[
 ['首页对话','chat'],['批量任务','tasklist'],['专家工具','shelf'],
 ['数据库·我的文件','data'],['设置','set'],['API Key','apikey'],
];
(async()=>{
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:900}});
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+file);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof render==='function');
await p.waitForTimeout(700);
const out={};
for(const [name,route] of PAGES){
  await p.evaluate(r=>go(r),route);
  await p.waitForTimeout(500);
  out[name]=await p.evaluate(()=>{
    const V=document.getElementById('view');
    const R=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}};
    const vis=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1};
    const items=[];
    const add=(kind,e,label)=>{if(vis(e))items.push({kind,label:(label||e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,22),...R(e),tag:e.tagName.toLowerCase(),cls:(typeof e.className==='string'?e.className:'').slice(0,34)})};
    V.querySelectorAll('select').forEach(e=>add('下拉框',e,e.getAttribute('aria-label')||e.options[e.selectedIndex]?.text));
    V.querySelectorAll('input[type=search],[data-dataset-search]').forEach(e=>add('搜索框',e,e.placeholder));
    V.querySelectorAll('.ds-kind,.dataset-sections>button,.tl-seg-b,[data-rw=extFilter]').forEach(e=>add('筛选按钮',e));
    V.querySelectorAll('.db-tab,[role=tab]').forEach(e=>add('页签',e));
    V.querySelectorAll('[aria-haspopup],[data-menu],[data-rw$=Menu]').forEach(e=>add('菜单触发',e));
    const bars=[];
    V.querySelectorAll('.rw-filters,.ds-bar,.tl-bar,.rw-toolbar,.db-tabs,.dataset-sections').forEach(e=>{
      if(!vis(e))return;
      const cs=getComputedStyle(e);
      const kids=[...e.children].filter(vis).map(c=>({t:(c.textContent||c.getAttribute('aria-label')||'').trim().slice(0,14),...R(c)}));
      const rows=new Set(kids.map(k=>k.y));
      bars.push({条:(typeof e.className==='string'?e.className:''),...R(e),display:cs.display,gap:cs.gap,
        justify:cs.justifyContent,align:cs.alignItems,wrap:cs.flexWrap,占几行:rows.size,
        子:kids});
    });
    return {控件:items,条:bars};
  });
}
console.log(JSON.stringify(out,null,1));
await b.close();
})();
