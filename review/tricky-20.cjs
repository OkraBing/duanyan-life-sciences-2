/* 组件合理性 · 二十轮
   问的不是「渲染得出来吗」，是「这个组件摆在这儿合不合理」。

   二十轮各打一个角度，前十轮看单页，后十轮看跨页的一致性与极端情况：
     ①  每页都有实质内容，没有空白页
     ②  不漏内部值（undefined / NaN / [object Object]）
     ③  没有横向溢出
     ④  没有元素重叠
     ⑤  每屏只有一个主按钮
     ⑥  没有死按钮（禁用且不说明为什么）
     ⑦  不出现 tab 套 tab
     ⑧  表格没有窄到内容竖排的列
     ⑨  纯数值列右对齐且等宽
     ⑩  状态色只落在圆点上
     ⑪  禁用清单：单侧色条 / 眉题 / 渐变字 / emoji 当图标
     ⑫  空态要有出路
     ⑬  行内动作常驻，不是悬停才出现
     ⑭  图标同一套，且只在该出现的地方
     ⑮  正文阅读宽度不超过一行 40 字
     ⑯  材质一致：同层级不混用描边 / 填充 / 投影
     ⑰  窄屏 1024 不塌
     ⑱  更窄 768 不塌
     ⑲  焦点可见
     ⑳  #view 里不留会每帧重合成的磨砂层

   跑法：node review/tricky-20.cjs mvp.html                           */
const path=require('node:path');
const {chromium}=require('../test-browser.cjs');
const file=path.resolve(process.argv[2]||'mvp.html');

/* 一律用界面上真实存在的控件去点：那一层的函数关在 if(MVP){} 里取不到，
   而且用户也只能点得到按钮。 */
const PAGES=[
 ['对话落地',     async p=>p.evaluate(()=>{S.sid='';go('chat')})],
 ['脑机理-行为',  async p=>{await p.evaluate(()=>go('chat'));await p.waitForTimeout(120);
                            await p.click('[data-history-open="example-seekbrain-turn"]')}],
 ['暗病毒-挖掘',  async p=>{await p.evaluate(()=>go('chat'));await p.waitForTimeout(120);
                            await p.click('[data-history-open="example-nexominer-mine"]')}],
 ['数据库-收藏',  async p=>p.evaluate(()=>{DBT.tab='mine';DBT.section='favorites';go('data')})],
 ['数据库-导入',  async p=>p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')})],
 ['数据库-结果',  async p=>p.evaluate(()=>{DBT.tab='mine';DBT.section='results';go('data')})],
 ['综合检索',     async p=>p.evaluate(()=>{DBT.tab='external';go('data')})],
 ['预览-NWB',     async p=>{await p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')});
                            await p.waitForTimeout(160);
                            await p.click('[data-rw="bvOpen"][data-id="bv-nwb-zebrafish"]')}],
 ['预览-vOTU',    async p=>{await p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')});
                            await p.waitForTimeout(160);
                            await p.click('[data-rw="bvOpen"][data-id="bv-votu"]')}],
 ['预览-对账',    async p=>{await p.evaluate(()=>{DBT.tab='mine';DBT.section='imports';go('data')});
                            await p.waitForTimeout(160);
                            await p.click('[data-rw="bvOpen"][data-id="bv-qpcr"]')}],
 ['专家工具',     async p=>p.evaluate(()=>go('shelf'))],
 ['工具详情',     async p=>{await p.evaluate(()=>go('shelf'));await p.waitForTimeout(140);
                            await p.click('[data-rw="toolDetail"][data-id="sleep"]')}],
 ['批量任务',     async p=>p.evaluate(()=>go('tasklist'))],
 ['模型服务接入', async p=>p.evaluate(()=>go('set'))],
];

(async()=>{
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1440,height:900}});
const jsErr=[];p.on('pageerror',e=>jsErr.push(e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+file);
await p.waitForFunction(()=>typeof S!=='undefined'&&typeof render==='function');
await p.waitForTimeout(700);

const found=[];                       /* 每条：[轮次, 页面, 说明] */
const note=(r,pg,m)=>found.push([r,pg,m]);

/* 在页面里一次性跑完单页的十五轮，返回这一页的问题清单 */
async function auditPage(name){
  return await p.evaluate(()=>{
    const out=[];
    const V=document.getElementById('view');if(!V)return [['①','没有 #view']];
    const txt=(V.innerText||'').replace(/\s+/g,' ').trim();
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};

    /* ① 实质内容 */
    if(txt.length<30&&!V.querySelector('.rw-hint,.empty,.rw-empty'))
      out.push(['①','整页只有 '+txt.length+' 字，又没有明确空态']);

    /* ② 内部值 */
    for(const w of ['undefined','NaN','[object Object]'])
      if(txt.includes(w))out.push(['②','界面上出现「'+w+'」']);

    /* ③ 横向溢出 */
    [...V.querySelectorAll('*')].forEach(e=>{
      const st=getComputedStyle(e);
      if(e.scrollWidth-e.clientWidth<=8||st.overflowX==='visible')return;
      const cls=String(e.className||'').split(' ')[0]||e.tagName;
      /* 这几种「溢出」是设计好的，不算问题：
         .sr 是屏幕阅读器专用的 1px 隐藏文本；
         带省略号的单元格本来就靠裁切；
         代码块、原文、系统树本来就该横向滚。 */
      if(/^sr$/.test(cls))return;
      if(st.textOverflow==='ellipsis')return;
      if(/rw-table|tbl-wrap|bv-raw|sb-code|dv-tree|bv-table-scroll|pre/i.test(cls))return;
      out.push(['③','「'+cls+'」横向溢出 '+(e.scrollWidth-e.clientWidth)+'px']);
      });

    /* ④ 重叠：只看同级的块状兄弟，重叠超过 6px 才算 */
    const blocks=[...V.querySelectorAll('.rw-panel,.kard,.rw-tool-card')].filter(vis);
    for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++){
      const a=blocks[i].getBoundingClientRect(),c=blocks[j].getBoundingClientRect();
      if(blocks[i].contains(blocks[j])||blocks[j].contains(blocks[i]))continue;
      const ox=Math.min(a.right,c.right)-Math.max(a.left,c.left);
      const oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
      if(ox>6&&oy>6)out.push(['④','两块内容重叠 '+Math.round(ox)+'×'+Math.round(oy)+'px']);
    }

    /* ⑤ 主按钮只能有一个 */
    const pri=[...V.querySelectorAll('.btn-pri,.rw-btn.primary,.primary')].filter(vis);
    if(pri.length>1)out.push(['⑤','一屏 '+pri.length+' 个主按钮：'+
      pri.map(e=>e.textContent.trim().slice(0,8)).join('、')]);

    /* ⑥ 死按钮：禁用且没有任何说明 */
    [...V.querySelectorAll('button[disabled],button[aria-disabled=true]')].filter(vis).forEach(e=>{
      if(!e.title&&!e.getAttribute('aria-label')&&!e.closest('[title]'))
        out.push(['⑥','禁用按钮没说明为什么：「'+e.textContent.trim().slice(0,10)+'」']);
    });

    /* ⑦ tab 套 tab */
    const tabbars=[...V.querySelectorAll('[role=tablist]')].filter(vis);
    if(tabbars.length>1)out.push(['⑦',tabbars.length+' 排页签叠在一起']);

    /* ⑧ 窄到内容竖排的列：单元格里文字宽度 < 2.2 个字宽而行高超过 3 行 */
    [...V.querySelectorAll('table')].forEach(t=>{
      const rows=[...t.tBodies[0]?.rows||[]];
      rows.slice(0,6).forEach(r=>[...r.cells].forEach((c,i)=>{
        const s=getComputedStyle(c),fs=parseFloat(s.fontSize)||14;
        const lines=c.getBoundingClientRect().height/(parseFloat(s.lineHeight)||fs*1.6);
        if(lines>3.2&&c.clientWidth<fs*4.5&&c.textContent.trim().length>3)
          out.push(['⑧','第 '+(i+1)+' 列只有 '+Math.round(c.clientWidth)+
            'px，内容被挤成 '+Math.round(lines)+' 行']);
      }));
    });

    /* ⑨ 纯数值列要右对齐 */
    [...V.querySelectorAll('table')].forEach(t=>{
      const rows=[...t.tBodies[0]?.rows||[]];if(rows.length<2)return;
      for(let c=0;c<rows[0].cells.length;c++){
        const vals=rows.map(r=>(r.cells[c]?.textContent||'').trim());
        if(!vals.every(v=>/^[\d,.]+$/.test(v)&&v))continue;
        const al=getComputedStyle(rows[0].cells[c]).textAlign;
        if(al!=='right'&&al!=='end')out.push(['⑨','第 '+(c+1)+' 列全是数字却 '+al+' 对齐']);
      }
    });

    /* ⑩ 状态色只在圆点上 */
    [...V.querySelectorAll('.rw-status,[data-status]')].filter(vis).forEach(e=>{
      const bg=getComputedStyle(e).backgroundColor;
      const m=/rgba?\(([\d\s,.]+)\)/.exec(bg);
      if(!m)return;
      const [r,g,bl,a]=m[1].split(',').map(Number);
      if((a===undefined||a>0.08)&&Math.max(r,g,bl)-Math.min(r,g,bl)>14)
        out.push(['⑩','状态标签有彩色底 '+bg]);
    });

    /* ⑪ 禁用清单 */
    [...V.querySelectorAll('*')].filter(vis).forEach(e=>{
      const s=getComputedStyle(e),cls=String(e.className||'').split(' ')[0]||e.tagName;
      if(s.backgroundImage.includes('gradient')&&s.webkitBackgroundClip==='text')
        out.push(['⑪','渐变字：'+cls]);
      const bl=s.borderLeftWidth;
      if(parseFloat(bl)>=3&&s.borderLeftStyle==='solid'&&parseFloat(s.borderTopWidth)<1
         &&!/cot|ask|trace/.test(cls))
        out.push(['⑪','单侧色条：'+cls+'（左边 '+bl+'）']);
    });
    if(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(txt))
      out.push(['⑪','界面上出现 emoji']);

    /* ⑫ 空态要有出路 */
    /* 只认真正的空态：这句话是容器里唯一的内容，且以「暂无/还没有」开头。
       夹在图表下面的脚注里带个「不」字，不是空态。 */
    [...V.querySelectorAll('.rw-hint,.empty,.rw-empty')].filter(vis).forEach(e=>{
      const t=e.textContent.trim();
      if(!/^(暂无|还没有|没有任何)/.test(t))return;
      const box=e.parentElement;
      if(!box||box.children.length>1)return;
      if(!box.querySelector('button,a'))
        out.push(['⑫','空态「'+t.slice(0,16)+'」没给下一步']);
    });

    /* ⑬ 行内动作常驻 */
    [...V.querySelectorAll('table .rw-btn,table .lnk')].slice(0,12).forEach(e=>{
      if(+getComputedStyle(e).opacity<.3)out.push(['⑬','行内动作默认透明，要悬停才看得见']);
    });

    /* ⑭ 图标一套 */
    /* 只数图标：图表、结构图、系统树也是 svg，但它们不是图标，
       尺寸本来就该各不相同。 */
    const icons=[...V.querySelectorAll('svg.ic,svg.ic-s,svg.ic-h,svg.rw-tool-icon,'+
      'button>svg,a>svg')].filter(vis);
    const widths=new Set(icons.map(s=>Math.round(s.getBoundingClientRect().width)));
    if(widths.size>5)out.push(['⑭','同一页 '+widths.size+' 种图标尺寸：'+[...widths].sort((a,b)=>a-b).join('/')]);

    /* ⑮ 阅读宽度 */
    [...V.querySelectorAll('p,.turn-p')].filter(vis).forEach(e=>{
      const fs=parseFloat(getComputedStyle(e).fontSize)||15;
      const chars=e.clientWidth/fs;
      if(chars>42&&e.textContent.trim().length>60)
        out.push(['⑮','正文一行约 '+Math.round(chars)+' 字：「'+e.textContent.trim().slice(0,12)+'…」']);
    });

    /* ⑯ 材质一致：同是 rw-panel，不能一半描边一半投影 */
    const panels=[...V.querySelectorAll('.rw-panel')].filter(vis);
    const sig=new Set(panels.map(e=>{const s=getComputedStyle(e);
      return (parseFloat(s.borderTopWidth)>0?'边':'')+(s.boxShadow!=='none'?'影':'')+
             (s.backgroundColor==='rgba(0, 0, 0, 0)'?'透':'面')}));
    if(sig.size>1)out.push(['⑯','同一页的面板有 '+sig.size+' 种材质：'+[...sig].join(' / ')]);

    /* ⑳ #view 里不留磨砂层 */
    const blur=[...V.querySelectorAll('*')].filter(e=>{
      const f=getComputedStyle(e);return f.backdropFilter&&f.backdropFilter!=='none'});
    if(blur.length)out.push(['⑳',blur.length+' 个磨砂层在 #view 里，每次重建都要重新合成']);

    return out;
  });
}

/* 单页十五轮 */
for(const [name,goTo] of PAGES){
  try{await goTo(p)}catch(e){note('①',name,'进不去：'+String(e.message).split('\n')[0].slice(0,60));continue}
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  await p.waitForTimeout(240);
  for(const [r,m] of await auditPage(name))note(r,name,m);
}

/* ⑰⑱ 窄屏 */
for(const [w,r] of [[1024,'⑰'],[768,'⑱']]){
  await p.setViewportSize({width:w,height:900});
  for(const [name,goTo] of PAGES){
    try{await goTo(p)}catch(e){continue}
    await p.waitForTimeout(200);
    const bad=await p.evaluate(()=>{
      const V=document.getElementById('view'),o=[];
      if(document.documentElement.scrollWidth-document.documentElement.clientWidth>4)
        o.push('整页横向滚动 '+(document.documentElement.scrollWidth-document.documentElement.clientWidth)+'px');
      [...V.querySelectorAll('*')].forEach(e=>{
        const rect=e.getBoundingClientRect();
        if(rect.right<=innerWidth+6)return;
        const cls=String(e.className||'').split(' ')[0]||e.tagName;
        if(/rw-table|tbl-wrap|bv-raw|sb-code|dv-tree|pre/.test(cls))return;
        /* 祖先本来就能横向滚的，内容是够得着的，不算塌 */
        let a=e.parentElement,scrollable=false;
        while(a&&a!==document.body){const s2=getComputedStyle(a);
          if(/auto|scroll/.test(s2.overflowX)&&a.scrollWidth>a.clientWidth){scrollable=true;break}
          a=a.parentElement;}
        if(scrollable)return;
        o.push('「'+cls+'」超出右边缘 '+Math.round(rect.right-innerWidth)+'px');});
      return [...new Set(o)].slice(0,3);
    });
    for(const m of bad)note(r,name+' @'+w,m);
  }
}
await p.setViewportSize({width:1440,height:900});

/* ⑲ 焦点可见 */
await p.evaluate(()=>go('shelf'));await p.waitForTimeout(250);
/* 必须用键盘走：programmatic .focus() 不会触发 :focus-visible，
   拿它判「焦点看不看得见」会得到假结论。 */
await p.evaluate(()=>document.querySelector('#view button')?.blur());
await p.keyboard.press('Tab');await p.keyboard.press('Tab');
const focus=await p.evaluate(()=>{
  const b=document.activeElement;if(!b||b===document.body)return null;
  const s=getComputedStyle(b);
  return {标签:b.tagName,轮廓:s.outlineStyle+' '+s.outlineWidth,阴影:s.boxShadow.slice(0,40)};
});
if(focus&&focus.轮廓.startsWith('none')&&!/rgb/.test(focus.阴影))
  note('⑲','专家工具','按钮获得焦点后看不出来（无轮廓也无焦点环）');

/* ── 报告 ──────────────────────────────────────────────── */
const ROUND={'①':'实质内容','②':'内部值','③':'横向溢出','④':'元素重叠','⑤':'主按钮',
 '⑥':'死按钮','⑦':'tab 套 tab','⑧':'列太窄','⑨':'数值对齐','⑩':'状态色',
 '⑪':'禁用清单','⑫':'空态出路','⑬':'行内动作','⑭':'图标一致','⑮':'阅读宽度',
 '⑯':'材质一致','⑰':'1024 窄屏','⑱':'768 窄屏','⑲':'焦点可见','⑳':'磨砂层'};
console.log('\n════ 二十轮组件审查 ════');
let total=0;
for(const r of Object.keys(ROUND)){
  const hits=found.filter(f=>f[0]===r);
  total+=hits.length;
  if(!hits.length){console.log('  ✅ '+r+' '+ROUND[r]);continue}
  console.log('  ❌ '+r+' '+ROUND[r]+'　'+hits.length+' 处');
  const seen=new Set();
  for(const [,pg,m] of hits){
    const k=pg+m;if(seen.has(k))continue;seen.add(k);
    if(seen.size>6){console.log('       …还有 '+(hits.length-6)+' 处');break}
    console.log('       · '+pg+'：'+m);
  }
}
console.log('\nJS 错误：'+(jsErr.length?jsErr.slice(0,3).join(' / '):'无'));
console.log(total?'\n合计 '+total+' 处待改':'\n二十轮全过');
await b.close();
process.exit(0);
})();
