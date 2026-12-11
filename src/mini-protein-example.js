const miniBrief=`**设计目标**：设计一个全新的、热稳定性显著的微蛋白（mini-protein），用于在工业酶催化条件下（70°C、pH 6.0–8.0）可逆地结合钙离子 [Ca²⁺]，并作为支架参与一个感知细胞内钙信号的水凝胶交联网络。

**结构约束**：

- 长度 65–85 个氨基酸，可溶性分泌蛋白
- 折叠为一个 **3.5 个螺旋的 α-螺旋束（coiled-coil）** 核心，含有 **两个已知的类 EF-hand 钙结合基序**。EF-hand 基序应包含典型的功能残基 "DxDxE" 和围绕 Ca²⁺ 的氧骨架配位环（Gly-X-Gly-Asp-X-Gly-Gly-Ser 模式）。
- 螺旋之间使用 **Pro、Gly、Ala 间隔**以控制超螺旋扭转角；两端加 \`K\`/\`E\` 电荷云以防聚集。
- **不得出现** 易氧化残基 Met，且避免连续 3 个以上 His（底盘 pH 敏感）。
- N 端保留信号肽切割位点（ALFA），C 端加 PDZ 结合标签（VTFTF）。

**生化约束**：

- 净电荷在 pH 7.4 时为 +2 至 +5
- 等电点 pI 5.5–6.5
- 无天然 ShK/TOX 毒性基序，无凝血（KKAG）基序
- 预测结构具有唯一的能量极小折叠态（ΔG-fold 优于野生型热休克蛋白变体的 30%）

**输出格式**：输出完整的一维氨基酸序列（单字母缩写），并标注 Ca²⁺ 结合位点位置。`;
const miniSequence='AGSLTQNV'.repeat(9);
const miniAnswer='我用一条 72 个氨基酸的模拟序列展示这个设计的输出。下面可以逐段查看序列，两个带颜色的区段示范了 Ca²⁺ 位点的标注方式。\n\n三维图可以拖动旋转，方便观察螺旋束的空间排布。这是示意构象；这条序列的实际折叠、钙结合能力和在 70°C 下的稳定性都尚未验证。';
const renderBeforeMiniProtein=replyBody;
replyBody=m=>{
  if(!m.cards?.some(c=>c.t==='miniDesign'))return renderBeforeMiniProtein(m);
  const [intro,...notes]=m.text.split('\n\n');
  const sequenceBlock='<pre data-code-label="模拟蛋白质序列 · '+miniSequence.length+' aa" data-copy-label="复制序列"><code>'+esc(miniSequence)+'</code></pre>';
  return '<p>'+esc(intro)+'</p>'+sequenceBlock+notes.map(note=>'<p>'+esc(note)+'</p>').join('');
};
const renderUserText=userMessageBody;
userMessageBody=m=>{
  if(m.text!==miniBrief)return renderUserText(m);
  const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
  return '<div class="mini-brief">'+m.text.split('\n\n').map(s=>s.startsWith('- ')?'<ul>'+s.split('\n').map(l=>'<li>'+inline(l.slice(2))+'</li>').join('')+'</ul>':'<p>'+inline(s)+'</p>').join('')+'</div>';
};
customElements.define('mini-protein-structure',class extends HTMLElement{
  connectedCallback(){
    const root=this.shadowRoot||this.attachShadow({mode:'open'});
    root.innerHTML='<style>:host{display:block}canvas{display:block;background:var(--surface-2,#f6f7fb);width:100%;height:260px;touch-action:none;cursor:grab;border-radius:8px}footer{display:flex;align-items:center;justify-content:space-between;margin-top:8px;color:var(--ink-4,#657086)}button{font:inherit;color:inherit;border:1px solid var(--line-2,#dce1eb);border-radius:5px;background:white;cursor:pointer}</style><canvas tabindex="0" aria-label="螺旋束示意，拖动或使用方向键旋转"></canvas><footer>演示构象 · 拖动旋转<button type="button">复位</button></footer>';
    const chain=[];
    for(let h=0;h<4;h++){
      const n=h===3?12:20;
      for(let j=0;j<n;j++)chain.push([(h%2?10:-10)+5*Math.cos(j*1.74),(h%2?18-j*1.9:-18+j*1.9),(h<2?-9:9)+5*Math.sin(j*1.74)]);
    }
    this.observer=bindBackboneViewer(root,[chain]);
  }
  disconnectedCallback(){this.observer?.disconnect();}
});
BARE.miniDesign=true;
CARD.miniDesign=()=>{
  const weights={A:71.0788,G:57.0519,S:87.0782,L:113.1594,T:101.1051,Q:128.1307,N:114.1038,V:99.1326};
  const mass=Math.round([...miniSequence].reduce((sum,c)=>sum+weights[c],18.0153));
  const groups=miniSequence.match(/.{1,10}/g).map((chunk,i)=>'<span><small>'+Math.min((i+1)*10,miniSequence.length)+'</small><code>'+[...chunk].map((aa,j)=>{
    const pos=i*10+j+1;return (pos>=19&&pos<=24)||(pos>=49&&pos<=54)?'<mark>'+aa+'</mark>':aa;
  }).join('')+'</code></span>').join('');
  const spans=[[19,24],[49,54]];
  const features='<section class="mini-feature"><h3>序列特征</h3><p>模拟序列 · '+miniSequence.length+' 个氨基酸</p><div class="mini-feature-track" aria-hidden="true">'+
    spans.map(([start,end])=>'<i style="left:'+100*(start-1)/miniSequence.length+'%;width:'+100*(end-start+1)/miniSequence.length+'%"></i>').join('')+
    '</div><div class="mini-feature-scale"><span>1</span><span>36</span><span>72 aa</span></div>'+
    spans.map(([start,end],i)=>'<div class="mini-feature-row"><b>标注区段 '+(i+1)+'</b><span>'+start+'–'+end+' aa</span><code>'+miniSequence.slice(start-1,end)+'</code></div>').join('')+
    '<small>色带表示示例标注位置。实际钙结合能力尚未验证。</small></section>';
  return '<div class="mini-fig"><section><h3>蛋白质序列</h3><div class="mini-stats"><span>Length <b>'+miniSequence.length+'</b></span><span>Mass (Da) <b>'+mass.toLocaleString('en-US')+'</b></span></div><div class="mini-residues">'+groups+'</div><small>Ca²⁺ 位点标注示例 · 19–24、49–54</small></section>'+features+'<section><h3>三维结构</h3><mini-protein-structure></mini-protein-structure></section></div>';
};
function miniReply(){return {role:'ai',text:miniAnswer,usedTools:[proteinTool.name],cards:[{t:'miniDesign',id:uid('card')}]};}
const sendProteinExample=agentSend;
agentSend=function(){
  const input=(document.querySelector('#ask')?.value||S.ask||'').trim();
  if(input.replace(/^> ?/gm,'').includes('设计一个全新的、热稳定性显著的微蛋白')){
    acceptMessage(input.replace(/^> ?/gm,'').replace(/\$\\alpha\$/g,'α'));push(miniReply());save();render();return;
  }
  return sendProteinExample();
};
if(!runState.miniProteinGroup){
  const id='example-linker',session=SESSIONS.find(s=>s.id===id);
  if(session){
    session.title='设计钙结合微蛋白';
    const history=CONV[id]||[],end=history.findIndex(m=>m.cards?.some(c=>c.run==='RUN-EXAMPLE-interpretation'));
    CONV[id]=[{role:'me',text:miniBrief},miniReply(),...history.slice(end>=0?end+1:history.length)];
    for(const r of [...runs()])if(r.session===id&&['RUN-EXAMPLE-linker','RUN-EXAMPLE-interpretation'].includes(r.id))r.session='';
    const members=['example-pasted-protein','example-hemoglobin',id];
    let group=chatGroups.find(g=>g.name==='蛋白质序列研究');
    if(!group){group={id:uid('group'),name:'蛋白质序列研究',members:[],pinned:false};chatGroups.unshift(group);}
    for(const g of chatGroups)g.members=g.members.filter(k=>!members.includes(k));
    group.members.unshift(...members);group.folded=false;
    LS.set('chat_groups',chatGroups);runState.miniProteinGroup=true;save();keepNow();
  }
}
if(!runState.miniProteinPinned){
  const design=SESSIONS.find(session=>session.id==='example-linker');
  if(design){design.pin=true;runState.miniProteinPinned=true;save();keepNow();}
}
