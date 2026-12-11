const {chromium}=require('../test-browser.cjs'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch();try{
const p=await b.newPage({colorScheme:'light'}),rows=[];
for(const [mode,route,sels] of [['mvp','vcbench',['.rw-head h1','.rw-head .primary','.rw-table th','.rw-table td','.rw-table .link']],['full','project',['.pjx-n','.pjx-new','.pjx-f-n','.pjx-f .mut2']]]){
await p.goto('http://127.0.0.1:8767/'+(mode==='full'?'full/':''));await p.evaluate(r=>go(r),route);
for(const sel of sels){const row=await p.locator('#view '+sel).first().evaluate(e=>{
 const rgb=s=>s.match(/[\d.]+/g)?.map(Number);
 const fg=rgb(getComputedStyle(e).color);let bg;for(let a=e;a;a=a.parentElement){const c=rgb(getComputedStyle(a).backgroundColor);if(c&&c.length===3){bg=c;break}}
 if(!bg)bg=[255,255,255];
 const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
 const [a,z]=[lum(fg),lum(bg)].sort((a,b)=>a-b);
 return {label:e.textContent.trim().slice(0,24),fg,bg,ratio:Number(((z+.05)/(a+.05)).toFixed(2))};
});rows.push({mode,route,sel,...row})}}
fs.writeFileSync(path.join(__dirname,'v3-comparison','after','contrast.json'),JSON.stringify(rows,null,2));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
