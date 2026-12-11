const tcellGroups=['CD4 memory','CD4 naive','CD8 effector'];
const cellLabels={'CD4 memory':'CD4 记忆 T 细胞','CD4 naive':'CD4 初始 T 细胞','CD8 effector':'CD8 效应 T 细胞'};
/* 三个亚型原来是紫 / 蓝 / 青三个不相干的色相，而且那个青（#319b89）
   和基因线的 --m-gene 撞在同一族。改成虚拟细胞自己色相（243°）上的明度梯：
   UMAP 上三簇本来就分得开，颜色只负责贴标签，单色相梯比三个杂色更稳、
   也更不怕色觉差异。 */
const cellColors=['var(--m-vcell-1,#918FB8)','var(--m-vcell-2,#6B689C)','var(--m-vcell-3,#474571)'];
const cellStates={};
const cellDatasets={control:tcellData,predicted:predictedTcells};
function cellState(key){return cellStates[key]??={group:'全部',color:'细胞亚型',layer:'X',page:0,size:8};}
function tcellReference(){return {id:'TCELL-CTRL',name:'T_cells_control.h5ad',version:'v1',body:'合成 T 细胞对照样本，256 个细胞 × 8 个基因。'};}
actions.refTcell=()=>addRef(tcellReference());
function cellSelect(label,key,values,current){
  return '<label>'+label+' <select data-cell-key="'+key+'">'+values.map(v=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+(cellLabels[v]||v)+'</option>').join('')+'</select></label>';
}
function cellScatter(d,ids,s){
  const xs=d.coords.map(c=>c[0]),ys=d.coords.map(c=>c[1]);
  const lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)];
  const gene=d.genes.indexOf(s.color),max=gene>=0?Math.max(...d.x.map(row=>row[gene])):1;
  const dots=ids.map(i=>{
    const [x,y]=d.coords[i].map((v,j)=>(v-lo[j])/(hi[j]-lo[j]));
    /* 表达着色原来是 hsl(215°)，正好是蛋白质线的色相——挪到虚拟细胞的 243° */
    const color=gene<0?cellColors[tcellGroups.indexOf(d.types[i])]:'hsl(243,38%,'+(88-52*d.x[i][gene]/max)+'%)';
    const px=35+x*480,py=190-y*170,type=tcellGroups.indexOf(d.types[i]);
    const title='<title>'+d.ids[i]+' · '+cellLabels[d.types[i]]+(gene<0?'':' · '+s.color+' '+d.x[i][gene])+'</title>';
    const marker=gene>=0||type===0?'<circle cx="'+px+'" cy="'+py+'" r="3.6"/>':
      type===1?'<rect x="'+(px-3.2)+'" y="'+(py-3.2)+'" width="6.4" height="6.4"/>':
      '<path d="M'+px+' '+(py-4.4)+'l4 7.4h-8z"/>';
    return '<g style="fill:'+color+'">'+title+marker+'</g>';
  });
  return '<svg class="cell-scatter" viewBox="0 0 550 220" role="img" aria-label="细胞分布 UMAP"><path d="M28 9V199H530" fill="none" style="stroke:var(--line,#ccd2db)"/>'+dots.join('')+'<text x="465" y="216">UMAP 1</text><text transform="translate(15 115) rotate(-90)" text-anchor="middle">UMAP 2</text></svg>'+
    '<small>'+(gene<0?tcellGroups.map((g,i)=>/* 颜色上在色块上，字留给墨：把色相直接当文字色，浅的那一档在白底只有
   2.9:1，读不了。 */
      '<span class="cell-key"><i data-marker="'+i+'" style="background:'+cellColors[i]+'"></i>'+cellLabels[g]+'</span>').join('　'):'<span class="cell-ramp" aria-hidden="true"></span> 0 — '+max+'（归一化表达）')+'</small>';
}
function cellExplorer(key){
  const d=cellDatasets[key],s=cellState(key),ids=d.ids.map((_,i)=>i).filter(i=>s.group==='全部'||d.types[i]===s.group);
  const pageMax=Math.ceil(ids.length/s.size);s.page=Math.min(s.page,pageMax-1);
  const slice=ids.slice(s.page*s.size,(s.page+1)*s.size);
  const rows=slice.map(i=>tr([d.ids[i],cellLabels[d.types[i]],...(s.layer==='X'?d.x[i]:d.counts[i])]));
  const obs=slice.map(i=>tr([d.ids[i],d.condition,cellLabels[d.types[i]],d.donor[i],d.sample[i],d.batch[i],d.total[i]]));
  return '<div class="cell-explorer" data-cell-view="'+key+'"><h4>细胞分布 · UMAP</h4><div class="cell-controls">'+cellSelect('细胞亚型','group',['全部',...tcellGroups],s.group)+cellSelect('着色','color',['细胞亚型',...d.genes],s.color)+'</div>'+cellScatter(d,ids,s)+
    '<h4>表达矩阵</h4><div class="cell-controls">'+cellSelect('表达值','layer',['X','counts'],s.layer)+'<small>'+(s.layer==='X'?'归一化表达 · 共同尺度':'原始整数计数'+(key==='predicted'?'（模拟）':''))+'</small></div>'+table(['细胞编号','细胞类型',...d.genes],rows)+
    '<div class="cell-controls">'+cellSelect('每页行数','size',[8,16,32,64,256],s.size)+'<button data-cell-step="-1" '+(s.page===0?'disabled':'')+'>上一页</button><span>第 '+(s.page+1)+' / '+pageMax+' 页 · 共 '+ids.length+' 条</span><button data-cell-step="1" '+(s.page+1>=pageMax?'disabled':'')+'>下一页</button></div>'+
    '<details><summary>细胞注释 obs</summary>'+table(['细胞','分组','细胞类型','供体','样本','批次','总计数'],obs)+'</details><details><summary>基因注释 var</summary>'+table(['基因符号','特征类型'],d.genes.map(g=>tr([g,'Gene Expression'])))+'</details></div>';
}
function tcellPreview(){return page(btn('‹ 返回我的文件','tcellBack','','link')+title('T_cells_control.h5ad','256 个细胞 × 8 个基因 · 3 个细胞亚型 · 合成对照样本')+'<a download href="'+(location.pathname.includes('/mvp/')?'../':'')+'assets/cases/T_cells_control.h5ad">下载 H5AD</a>'+cellExplorer('control'));}
V.tcellpreview=tcellPreview;NAV_PARENT.tcellpreview='data';NAVNAME.tcellpreview='H5AD 预览';NAV_ROUTE.tcellpreview=1;
actions.tcellOpen=()=>go('tcellpreview');
actions.tcellBack=()=>{DBT.tab='mine';DBT.section='imports';go('data');};
function updateCellExplorer(el){
  const view=el.closest('[data-cell-view]'),key=view.dataset.cellView,s=cellState(key);
  if(el.dataset.cellStep)s.page+=Number(el.dataset.cellStep);
  else{s[el.dataset.cellKey]=el.dataset.cellKey==='size'?Number(el.value):el.value;s.page=0;}
  view.outerHTML=cellExplorer(key);
}
document.addEventListener('change',e=>{if(e.target.matches('[data-cell-key]'))updateCellExplorer(e.target);});
document.addEventListener('click',e=>{if(e.target.matches('[data-cell-step]'))updateCellExplorer(e.target);});
