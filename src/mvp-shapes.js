/* 案例卡的缩略图：能用真数据的，就用真数据画

   「真实图片」在这儿只有一个站得住的来源——产品里已有的那份数据。
   放照片是编，放生成图也是编；但蛋白质设计这个方向手上有真东西：
   96 条候选、57 条测过的 ΔTm、分布在 R2–R5、涉及 10 个位点、
   野生型 110 个残基。这些图是从那份数据算出来的，不是画着像。

   另外四个方向的数据还没接进来，所以它们画不出真图，
   继续用示意图，并且在卡片上标出来——不假装自己有。 */

function mvsCands(){
 try{return (typeof CANDS==='function')?CANDS('p1'):[]}catch(e){return []}
}
function mvsMeasured(k){
 return mvsCands().filter(c=>c.disposition==='measured'
   &&(typeof mv==='function')&&mv(c,k||'dTm')!=null);
}
function mvsHasReal(){return mvsMeasured('dTm').length>0}

const MVS_W=48, MVS_H=32;
function mvsWrap(inner,real){
 return '<svg class="mv-cc-ic'+(real?' is-real':'')+'" viewBox="0 0 '+MVS_W+' '+MVS_H+'"'
  +' fill="currentColor" aria-hidden="true">'+inner+'</svg>';
}

/* 位点 × 位点：真的共现矩阵。浅格是这两个位点都被改过，
   深格是它们在同一条组合突变里一起出现过。 */
function mvsGrid(){
 const ms=mvsMeasured('dTm');
 const posOf=c=>((typeof mutsOf==='function')?mutsOf(c):[])
   .map(x=>(typeof posOfMut==='function')?posOfMut(x):0).filter(Boolean);
 const all={};ms.forEach(c=>posOf(c).forEach(p=>all[p]=(all[p]||0)+1));
 const tops=Object.keys(all).map(Number).sort((a,b)=>all[b]-all[a]).slice(0,5).sort((a,b)=>a-b);
 if(tops.length<2)return '';
 const pair={};
 ms.forEach(c=>{const ps=posOf(c);
   for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
     const a=Math.min(ps[i],ps[j]),b=Math.max(ps[i],ps[j]);pair[a+'-'+b]=1}});
 const n=tops.length, cw=(MVS_W-6)/n, ch=(MVS_H-6)/n, out=[];
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){
   const a=Math.min(tops[r],tops[c]), b=Math.max(tops[r],tops[c]);
   const on=r!==c&&pair[a+'-'+b];
   out.push('<rect x="'+(3+c*cw+.6).toFixed(1)+'" y="'+(3+r*ch+.6).toFixed(1)
     +'" width="'+(cw-1.2).toFixed(1)+'" height="'+(ch-1.2).toFixed(1)+'" rx="1"'
     +(on?'':' opacity="'+(r===c?'.12':'.24')+'"')+'/>');
 }
 return out.join('');
}
/* 两轮分布：真的 ΔTm。浅的是上一轮，深的是最后一轮，虚线是各自中位数。 */
function mvsCurve(){
 const ms=mvsMeasured('dTm');
 const byR={};ms.forEach(c=>{const r=c.firstRound;if(r==null)return;
   (byR[r]=byR[r]||[]).push(mv(c,'dTm'))});
 const rs=Object.keys(byR).map(Number).sort((a,b)=>a-b);
 if(rs.length<2)return '';
 const last=byR[rs[rs.length-1]], prev=byR[rs[rs.length-2]];
 const all=last.concat(prev);
 const lo=Math.min.apply(null,all), hi=Math.max.apply(null,all);
 const BIN=9, span=(hi-lo)||1;
 const hist=v=>{const h=new Array(BIN).fill(0);
   v.forEach(x=>{let i=Math.floor((x-lo)/span*BIN);if(i>=BIN)i=BIN-1;if(i<0)i=0;h[i]++});
   const m=Math.max.apply(null,h)||1;return h.map(x=>x/m)};
 const med=v=>{const s=v.slice().sort((a,b)=>a-b);return s[Math.floor(s.length/2)]};
 const path=h=>{const bw=(MVS_W-6)/BIN;
   return 'M3 '+(MVS_H-3)+' '+h.map((y,i)=>'L'+(3+i*bw+bw/2).toFixed(1)+' '
     +(MVS_H-3-y*(MVS_H-8)).toFixed(1)).join(' ')+' L'+(MVS_W-3)+' '+(MVS_H-3)+' Z'};
 const x=v=>3+((v-lo)/span)*(MVS_W-6);
 return '<path d="'+path(hist(prev))+'" opacity=".2"/>'
  +'<path d="'+path(hist(last)).replace(/ Z$/,'')+'" fill="none" stroke="currentColor"'
  +' stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>'
  +'<path d="M'+x(med(prev)).toFixed(1)+' 4V'+(MVS_H-3)+'" stroke="currentColor"'
  +' stroke-width="1.2" stroke-dasharray="2 2" opacity=".45"/>'
  +'<path d="M'+x(med(last)).toFixed(1)+' 4V'+(MVS_H-3)+'" stroke="currentColor" stroke-width="1.4"/>';
}
/* 沿序列的改动密度：真的。横轴是野生型的 110 个残基，
   条高是这个位点被改过几次，深的是最热的那几个。 */
function mvsSeq(){
 const ms=mvsMeasured('dTm');
 const wt=((typeof PRJ_WT!=='undefined'&&PRJ_WT.p1)||'');
 const L=wt.length||110;
 const cnt={};ms.forEach(c=>((typeof mutsOf==='function')?mutsOf(c):[]).forEach(x=>{
   const p=(typeof posOfMut==='function')?posOfMut(x):0;if(p)cnt[p]=(cnt[p]||0)+1}));
 const ks=Object.keys(cnt).map(Number);
 if(!ks.length)return '';
 const mx=Math.max.apply(null,ks.map(k=>cnt[k]));
 const BIN=18, bw=(MVS_W-6)/BIN, bins=new Array(BIN).fill(0);
 ks.forEach(k=>{let i=Math.floor((k-1)/L*BIN);if(i>=BIN)i=BIN-1;bins[i]=Math.max(bins[i],cnt[k])});
 const hot=Math.max.apply(null,bins)*0.6;
 return '<path d="M3 '+(MVS_H-3)+'h'+(MVS_W-6)+'" stroke="currentColor" stroke-width="1" opacity=".3"/>'
  +bins.map((v,i)=>{
   if(!v)return '';
   const h=Math.max(2,(v/mx)*(MVS_H-9));
   return '<rect x="'+(3+i*bw+bw*0.18).toFixed(1)+'" y="'+(MVS_H-3-h).toFixed(1)
    +'" width="'+(bw*0.64).toFixed(1)+'" height="'+h.toFixed(1)+'" rx=".8"'
    +(v>=hot?'':' opacity=".28"')+'/>'}).join('');
}
/* 按分数排的清单：真的。深的是当前排在前面的那几条。 */
function mvsList(n){
 const ms=mvsMeasured('dTm').map(c=>mv(c,'dTm')).sort((a,b)=>b-a);
 if(!ms.length)return '';
 const show=Math.min(5,ms.length), take=Math.max(1,Math.round(show*0.4));
 const lo=ms[ms.length-1], hi=ms[0], span=(hi-lo)||1;
 return ms.slice(0,show).map((v,i)=>{
  const w=8+((v-lo)/span)*(MVS_W-16);
  return '<circle cx="5.5" cy="'+(5+i*6).toFixed(1)+'" r="1.9"'+(i<take?'':' opacity=".26"')+'/>'
   +'<rect x="10" y="'+(3.2+i*6).toFixed(1)+'" width="'+w.toFixed(1)
   +'" height="3.6" rx="1.2"'+(i<take?'':' opacity=".26"')+'/>'}).join('');
}
/* 一个位点上试过什么：真的。实心是已试过的替换，空心是还没试的。 */
function mvsSite(pos){
 const cs=mvsCands();
 const tried={};
 cs.forEach(c=>((typeof mutsOf==='function')?mutsOf(c):[]).forEach(x=>{
   if(((typeof posOfMut==='function')?posOfMut(x):0)===pos){
     const to=String(x).slice(-1);
     tried[to]=tried[to]||(c.disposition==='measured'?2:1);
     if(c.disposition==='measured')tried[to]=2;
   }}));
 const keys=Object.keys(tried);
 if(!keys.length)return '';
 const N=8, out=['<path d="M3 16.5h42" stroke="currentColor" stroke-width="1.4" opacity=".3"/>'];
 for(let i=0;i<N;i++){
  const x=5+i*(38/(N-1));
  if(i<keys.length){
   const st=tried[keys[i]];
   out.push('<circle cx="'+x.toFixed(1)+'" cy="16.5" r="'+(st===2?3.2:2.4)+'"'
     +(st===2?'':' opacity=".4"')+'/>');
  }else{
   out.push('<circle cx="'+x.toFixed(1)+'" cy="16.5" r="2.2" fill="none"'
     +' stroke="currentColor" stroke-width="1.5" opacity=".3"/>');
  }
 }
 return out.join('');
}

/* 真图优先，画不出就退回示意图。退回时卡片上会标「示意」，不冒充。 */
function mvsReal(expertK,shape){
 if(expertK!=='protein'||!mvsHasReal())return '';
 try{
  if(shape==='grid')return mvsGrid();
  if(shape==='curve')return mvsCurve();
  if(shape==='seq')return mvsSeq();
  if(shape==='list')return mvsList();
  if(shape==='site')return mvsSite(59);
 }catch(e){}
 return '';
}
