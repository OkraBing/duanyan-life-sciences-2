const distribution={gene:'IL7R',group:'CD4 memory'};
function cellStats(d,gene,group){
  const col=d.genes.indexOf(gene),v=d.x.filter((_,i)=>group==='全部'||d.types[i]===group).map(r=>r[col]);
  const bins=[0,0,0,0];for(const x of v)bins[x===0?0:x<=2?1:x<=4?2:3]++;
  return {n:v.length,mean:v.reduce((a,b)=>a+b,0)/v.length,bins};
}
function distributionCard(){
  const {gene,group}=distribution,sets=[tcellData,predictedTcells].map(d=>cellStats(d,gene,group));
  const colors=['#346596','#a65022'],labels=['扰动前实测','扰动后预测'],bins=['等于 0','(0, 2]','(2, 4]','大于 4'];
  const bars=bins.map((label,i)=>{
    const left=56+i*119;
    return sets.map((s,j)=>{
      const pct=100*s.bins[i]/s.n,h=1.35*pct,x=left+34*j,y=145-h;
      const tip=labels[j]+' · '+label+'：'+Number(pct.toFixed(1))+'%，'+s.bins[i]+' / '+s.n;
      return '<g tabindex="0" data-cell-tip="'+tip+'" aria-label="'+tip+'"><rect x="'+x+'" y="10" width="30" height="135" fill="transparent"/><rect x="'+x+'" y="'+y+'" width="30" height="'+h+'" rx="2" style="fill:'+colors[j]+'"/></g>';
    }).join('')+'<text x="'+(left+32)+'" y="166" text-anchor="middle">'+label+'</text>';
  }).join('');
  const distributionRows=bins.map((label,i)=>tr([label,...sets.map(s=>Number((100*s.bins[i]/s.n).toFixed(1))+'%（'+s.bins[i]+' / '+s.n+'）')]));
  const values='<details class="cell-distribution-table"><summary>查看各区间占比与数量</summary>'+table(['归一化表达值',...labels],distributionRows)+'</details>';
  const controls=cellSelect('基因','gene',tcellData.genes,gene)+cellSelect('细胞亚型','group',['全部',...tcellGroups],group);
  const high=sets.map(s=>100*(s.bins[2]+s.bins[3])/s.n),delta=high[1]-high[0];
  return '<section class="cell-comparison"><h3>表达分布对比</h3><div class="cell-controls">'+controls.replaceAll('data-cell-key','data-compare-key')+'</div><div class="cell-legend">'+labels.map((v,i)=>'<span class="cell-key"><i style="background:'+colors[i]+'"></i>'+v+'（'+sets[i].n+'）</span>').join('')+'</div><svg role="group" aria-label="横轴为归一化表达值区间，纵轴为组内细胞占比（%）" viewBox="0 0 535 175">'+[0,25,50,75,100].map(p=>'<text x="37" y="'+(149-p*1.35)+'" text-anchor="end">'+p+'%</text><path style="stroke:var(--line-2,#e3e7ee)" d="M43 '+(145-p*1.35)+'h480"/>').join('')+bars+'</svg>'+values+'<output aria-live="polite"></output><p>'+gene+' 表达值大于 2 的占比从 '+Number(high[0].toFixed(1))+'% 变为 '+Number(high[1].toFixed(1))+'%，相差 '+Number(Math.abs(delta).toFixed(1))+' 个百分点。</p></section>';
}
document.addEventListener('change',e=>{const k=e.target.dataset.compareKey;if(k){distribution[k]=e.target.value;e.target.closest('.cell-comparison').outerHTML=distributionCard();}});
for(const event of ['pointerover','focusin'])document.addEventListener(event,e=>{const bar=e.target.closest?.('[data-cell-tip]');if(bar)bar.closest('section').querySelector('output').textContent=bar.dataset.cellTip;});
