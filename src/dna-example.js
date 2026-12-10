const dnaMotif='AGTCCGATCACTGATAGCCT';
const dnaPrefix=dnaMotif.repeat(5);
const dnaSuffix=dnaMotif.repeat(5);
const dnaExplanation=[
  '这段前 100 bp 的序列具有非常明显的重复结构。分析一下，20 bp 的 motif `'+dnaMotif+'` 精确重复了 5 次，构成了完整的 100 bp。',
  '因此，按这个规律外推，紧接着的后 100 bp 就是该 motif 再重复 5 次：',
  dnaSuffix,
  '**需要说明的是**：这是基于序列中串联重复（tandem repeat）模式做的规律外推。这类串联重复在 DNA 中很常见。如果序列来自真实测序实验，后续是否仍然重复，需要用覆盖下游区域的测序数据来确认。如果你想进一步验证输入的重复规律，我可以用 Python 检查重复周期和逐位匹配情况。'
].join('\n\n');
const dnaTool=sceneTools.find(t=>t.key==='resist');
function registerDnaOutput(session,card){
  let r=getRun(card.run);
  if(!r){
    r=record({name:'DNA 续写结果',session,source:'对话分析',state:'已完成',entries:[{name:'DNA 输入片段',version:'v1',status:'完成'}]});
    card.run=r.id;
  }
  r.artifact={id:r.id,file:'DNA_continuation_100bp.fasta',body:'>DNA_continuation_100bp\n'+card.suffix};
  return card;
}
function dnaReply(session=sid()){
  return {role:'ai',text:dnaExplanation,
    usedTools:[dnaTool.name],sources:['粘贴的 DNA 片段'],cards:[registerDnaOutput(session,{t:'dnaContinuation',id:uid('card'),prefix:dnaPrefix,suffix:dnaSuffix})]};
}
const replyBeforeDNA=replyBody;
replyBody=m=>m.cards?.some(c=>c.t==='dnaContinuation')?m.text.split('\n\n').map(s=>'<p>'+(
  s===dnaSuffix?'<code style="overflow-wrap:anywhere">'+esc(s)+'</code>':esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
)+'</p>').join(''):replyBeforeDNA(m);
let updatedDNA=false;
for(const messages of Object.values(CONV))for(const m of messages){
  const card=m.cards?.find(c=>c.t==='dnaContinuation'&&c.prefix===dnaPrefix);
  if(card&&(card.suffix!==dnaSuffix||m.text!==dnaExplanation)){card.suffix=dnaSuffix;m.text=dnaExplanation;updatedDNA=true;}
}
if(updatedDNA){save();keepNow();}
customElements.define('dna-sequence-reader',class extends HTMLElement{
  connectedCallback(){
    const root=this.shadowRoot||this.attachShadow({mode:'open'});
    const prefix=this.getAttribute('prefix'),suffix=this.getAttribute('suffix'),sequence=prefix+suffix;
    root.innerHTML=`<style>
      :host{display:block;min-width:0;margin:14px 0;color:var(--ink,#25324b);font:13px/1.5 var(--sans,system-ui,sans-serif)}
      section{border:1px solid var(--line-2,#dce1eb);border-radius:12px;padding:16px;background:#fff}
      header,.legend{display:flex;gap:8px;align-items:center;flex-wrap:wrap}header{justify-content:space-between}h3{font-size:15px;margin:0}
      small,.pos{color:var(--ink-4,#637087)}.legend{margin:10px 0 14px}.legend span{padding:2px 7px;border-radius:4px;font-size:12px}
      .input{background:var(--surface-2,#e8eefb);color:var(--ink-3,#354e83)}
      .output{background:color-mix(in srgb,var(--m-gene,#4E8C8A) 15%,white);color:#2F5C59}
      .line{display:grid;grid-template-columns:4ch minmax(0,1fr);gap:1ch;margin:4px 0}
      .grid{font:14px/1.7 ui-monospace,Consolas,monospace;font-variant-ligatures:none}.bases{position:relative;white-space:pre}.pos{text-align:right}
      .boundary{padding-top:20px}.flag{position:absolute;top:-19px;font:11px/16px var(--sans,system-ui,sans-serif);color:var(--zhu,#794819);white-space:nowrap}
      .tick{position:absolute;bottom:100%;height:5px;border-left:1px solid var(--zhu,#935c25)}
    </style><section><header><h3>DNA 序列阅读器</h3><small>共 ${sequence.length} bp</small></header>
    <div class="legend"><span class="input">输入 · ${prefix.length} bp</span><span class="output">模拟续写 · ${suffix.length} bp</span></div><div class="grid"></div></section>`;
    const grid=root.querySelector('.grid');
    const draw=()=>{
      grid.innerHTML='<div class="line"><span></span><span class="bases"><span>A</span></span></div>';
      const cell=grid.querySelector('.bases'),width=cell.firstChild.getBoundingClientRect().width;
      const cols=Math.max(1,Math.floor(cell.clientWidth/(width||9)));
      const rows=[];
      for(let start=0;start<sequence.length;start+=cols){
        const end=Math.min(sequence.length,start+cols),cut=Math.min(end,Math.max(start,prefix.length));
        const boundary=start<=prefix.length&&prefix.length<end;
        const offset=((prefix.length-start)*width)+'px';
        const marker=boundary?'<small class="flag" style="left:clamp(0px,'+offset+',max(0px,100% - 5em))">续写起点</small><i class="tick" style="left:'+offset+'"></i>':'';
        rows.push('<div class="line'+(boundary?' boundary':'')+'"><span class="pos">'+(start+1)+'</span><span class="bases">'+marker+'<span class="input">'+esc(sequence.slice(start,cut))+'</span><span class="output">'+esc(sequence.slice(cut,end))+'</span></span></div>');
      }
      grid.innerHTML=rows.join('');
    };
    let lastWidth=-1;
    this.observer=new ResizeObserver(([entry])=>{if(entry.contentRect.width!==lastWidth){lastWidth=entry.contentRect.width;draw();}});
    this.observer.observe(grid);draw();
  }
  disconnectedCallback(){this.observer?.disconnect();}
});
BARE.dnaContinuation=true;
CARD.dnaContinuation=c=>'<dna-sequence-reader prefix="'+esc(c.prefix)+'" suffix="'+esc(c.suffix)+'"></dna-sequence-reader><span class="reply-tool-tag">'+toolIcon('resist')+toolNameMarkup(dnaTool)+'</span>';
const userTextBeforeDNA=userMessageBody;
userMessageBody=m=>{
  if(!m.text?.includes(dnaPrefix))return userTextBeforeDNA(m);
  const saved=!!runState.collection['pasted-dna/'+sid()];
  return esc(m.text).replace(dnaPrefix,'<span class="sequence-bookmark" tabindex="0"><mark>'+dnaPrefix+'</mark><button type="button" data-rw="savePastedDNA" '+(saved?'disabled':'')+'>'+(saved?'已收藏':'收藏到我的数据集')+'</button></span>');
};
actions.savePastedDNA=()=>{
  const session=sid(),id='pasted-dna/'+session;
  runState.collection[id]||={name:'DNA 起始片段',summary:'模拟输入序列 · 100 bp',kind:'DNA',session,source:SESSIONS.find(s=>s.id===session)?.title||'来源对话',versions:[{file:'DNA-input.fasta',body:'>DNA-input\n'+dnaPrefix}]};
  save();render();toast('已收藏到我的数据集');
};
const sendBeforeDNA=agentSend;
agentSend=function(){
  const text=(document.querySelector('#ask')?.value||S.ask||'').trim();
  if(text.includes(dnaPrefix)&&/续写|预测/.test(text)){acceptMessage(text);push(dnaReply());save();render();return;}
  return sendBeforeDNA();
};
if(!runState.dnaReaderExample){
  const id='example-continuation',session=SESSIONS.find(s=>s.id===id);
  if(session){
    session.title='续写 DNA 片段的后 100 bp';
    const messages=CONV[id]||[];
    CONV[id]=[{role:'me',text:dnaPrefix+'\n这是我粘贴的前 100 bp，请预测紧接着的后 100 bp。'},dnaReply(id),...messages.slice(2)];
    const run=getRun('RUN-EXAMPLE-continuation');if(run?.session===id)run.session='';
    runState.dnaReaderExample=true;save();keepNow();
  }
}

for(const [session,messages] of Object.entries(CONV)){
  for(const message of messages)for(const card of message.cards||[]){
    if(card.t==='dnaContinuation'&&!getRun(card.run)){registerDnaOutput(session,card);save();keepNow();}
  }
}
