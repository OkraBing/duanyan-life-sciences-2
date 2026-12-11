const fastaExamples=[
  {id:'seq-example-hba',name:'HBA_HUMAN.fasta',version:'v1',body:'>sp|P69905|HBA_HUMAN Hemoglobin subunit alpha OS=Homo sapiens\n'+proteinSnapshot+'\n'},
  {id:'seq-example-dna',name:'gene_fragment_demo.fna',version:'v1',body:'>GENE_DEMO_01 Synthetic DNA fragment\nGCGCGCCCTACAGGGCATACGCGGGTTAAGAGAGTAAGCTCATGGTAAGGTAATATGATC\nAACTATCTCCGCGTAACAAGACGGCCTAATCGAGATGTAATGTTCTCTCCCTGGGACCCT\nTGGCTAGTAGCGGCGCCTCGCCAGAGGCTGAAAAGCTTAGAGGAATTCTAGATTCACCGT\nAACGTGGTTCACGTATGACCCTTCGACTACGTAGACGGAGGTCCCACTTAGGTATTCACG\nCATTTCTTCAAGCTCGTGCGAGGCTCATCTCAGAGCGCGGTTAGATGACTTAGAGCCTCG\nGAATGGCCGTCATTAAATTTTCAGCTAGGCTCGACCTCTTATGTCCGTGGCACAGATAGA\nACTTCATAACGGCTTCAATGTGATAAACAAAGGCAGATTATAGTGAACGTACCAGCGCCG\nTAAATTGAGACCTAAAAATCTTGCGGTTTTTGAACCCGCCTGCTCTCGGCGCCTCTCAGT\nGCCCGGCGTGCCCACACTCTCTCAGGGTGGCCAGCTGGCGATGCCTTAGCCACGTCCCAG\nACATTTACGAGAAGGAGCATGCAAATGAGTAGGCAATGGCCCTAGAACATGGGGCGAAAA\nTTGTCGGTCCTTAGATGTTTAGTCAACCGTTTACCTACAGGGTATAGTGCCTTCAGAAGT\nAAGGATCATACGCAGTCATCATTATAGCACTGTGTAAACTTCAAGCTCATACTGTGCCCA\nCAATAACCGGCGGAGATGCGATGGCGAGGCACCACTGGCCCAAACATCAAGTGCAATTCG\nATGCGGCAAGCTGAGTGATTCAAACGAGAGATCAGAACAAGCCAGGGGGAACTGACAGAA\n'}
];
let sequenceFile=null;
function parseSequenceRecords(text){
  const records=[];
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const line=raw.trim();
    if(!line||line.startsWith(';'))continue;
    if(line.startsWith('>'))records.push({name:line.slice(1),seq:''});
    else if(records.length)records[records.length-1].seq+=line.replace(/\s/g,'').toUpperCase();
  }
  return records.filter(r=>r.seq);
}
actions.openSequenceFile=async id=>{
  try{
    const row=datasetRows('imports').find(r=>r.id===id);
    const asset=await datasetFile(row);
    const records=parseSequenceRecords(await asset.blob.text());
    if(!records.length){toast('文件中没有可预览的 FASTA 记录');return;}
    sequenceFile={name:row.name,id,records,index:0,start:1,focus:0};
    go('sequencefile');
  }catch{toast('未能读取 FASTA 文件');}
};
function sequenceWindow(seq,start,end,focus){
  if(focus<start||focus>end)return esc(seq.slice(start-1,end));
  return esc(seq.slice(start-1,focus-1))+'<mark>'+esc(seq[focus-1])+'</mark>'+esc(seq.slice(focus,end));
}
function fastaFileView(){
  const back=btn('‹ 返回我的文件','tcellBack','','link');
  if(!sequenceFile)return page(back+hint('请从文件导入选择一条 FASTA 记录。'));
  const f=sequenceFile,record=f.records[f.index],seq=record.seq;
  const dna=/\.fna$/i.test(f.name)||(!/\.faa$/i.test(f.name)&&/^[ACGTRYSWKMBDHVN.-]+$/.test(seq));
  const kind=dna?'DNA':'蛋白质',unit=dna?'bp':'aa',end=Math.min(seq.length,f.start+599);
  let lines='';
  if(dna){
    for(let i=f.start;i<=end;i+=60){
      const last=Math.min(i+59,end);
      lines+='<div class="sf-line"><small>'+i.toLocaleString()+'</small><code>'+sequenceWindow(seq,i,last,f.focus)+'</code><small>'+last.toLocaleString()+'</small></div>';
    }
  }else{
    for(let i=f.start;i<=end;i+=10){
      const last=Math.min(i+9,end);
      lines+='<div class="sf-block"><small>'+last+'</small><code>'+sequenceWindow(seq,i,last,f.focus)+'</code></div>';
    }
  }
  const selector=f.records.length>1?'<label>记录 <select data-seq-record>'+f.records.map((r,i)=>'<option value="'+i+'" '+(i===f.index?'selected':'')+'>'+esc(r.name.split(/\s/)[0])+'</option>').join('')+'</select></label>':'';
  return page(back+title(esc(f.name),esc(record.name))+
    '<section class="sf-panel"><header><div><h2>'+kind+'序列</h2><p>长度 <b>'+seq.length.toLocaleString()+' '+unit+'</b>　记录 <b>'+(f.index+1)+' / '+f.records.length+'</b></p></div>'+btn('下载 FASTA','datasetDownload',f.id,'link')+'</header>'+
    '<div class="sf-controls">'+selector+'<form data-seq-jump><label>定位到 <input name="position" type="number" min="1" max="'+seq.length+'" required placeholder="位置"></label> <button>定位</button></form></div>'+
    '<div class="'+(dna?'sf-dna':'sf-protein')+'">'+lines+'</div><footer><span>序列内坐标　'+f.start+' – '+end+' '+unit+'</span>'+
    (seq.length>600?'<div><button data-rw="seqPrev" '+(f.start===1?'disabled':'')+'>上一段</button> <button data-rw="seqNext" '+(end===seq.length?'disabled':'')+'>下一段</button></div>':'')+'</footer></section>');
}
V.sequencefile=fastaFileView; NAV_PARENT.sequencefile='data';NAV_ROUTE.sequencefile=1;NAVNAME.sequencefile='FASTA 预览';
actions.seqPrev=()=>{sequenceFile.start=Math.max(1,sequenceFile.start-600);render();};
actions.seqNext=()=>{sequenceFile.start+=600;render();};
document.addEventListener('change',e=>{
  if(e.target.matches('[data-seq-record]')){Object.assign(sequenceFile,{index:Number(e.target.value),start:1,focus:0});render();}
});
document.addEventListener('submit',e=>{
  if(!e.target.matches('[data-seq-jump]'))return;
  e.preventDefault();
  const pos=Number(e.target.elements.position.value);
  sequenceFile.focus=pos;sequenceFile.start=1+600*Math.floor((pos-1)/600);render();
  document.querySelector('.sf-panel mark')?.scrollIntoView({block:'nearest'});
});
