"""Build the self-contained visual comparison from actual browser captures."""
from pathlib import Path
from html import escape
import base64
import json

root = Path(__file__).resolve().parents[1]
qa = root / 'review/v3-comparison'
docs = root / 'docs'
widths = (1280, 1440, 1920)
modes = {'mvp': 'MVP 版', 'full': '完整版'}

def read(phase, key):
    return json.loads((qa / phase / (key + '.json')).read_text(encoding='utf8'))

rows = {m: read('after', m + '-1440') for m in modes}
phase_names = {'before': 'V2', 'after': 'V3'}
results = []
for phase, version in phase_names.items():
    for mode, edition in modes.items():
        for width in widths:
            pages = read(phase, f'{mode}-{width}')
            states = read(phase, f'{mode}-states-{width}')
            faults = [r.get('route', '') for r in pages if r.get('error') or r.get('errors') or not r.get('chars') or r['overflow'] or r['viewOverflow']]
            faults.extend(r['name'] for r in states if not r['ok'])
            results.append([version, edition, str(width), str(len(pages)), str(sum(r['ok'] for r in states))+'/'+str(len(states)), '通过' if not faults else '；'.join(faults)])

descs = {
'project':'课题详情','labdet':'实验详情','devicedetail':'设备详情','resdetail':'工具或数据资源详情','scheduledetail':'计划详情','schedulenew':'新建计划','settings':'系统设置','me':'个人设置','batchdetail':'批量任务详情','runview':'执行详情','runnotices':'旧通知入口','sharedchat':'分享的对话','bvfile':'科研文件专用预览','sequencefile':'FASTA 文件预览','tcellpreview':'H5AD 文件预览','watchdetail':'定时任务详情','tooldetail':'专家工具详情','ccdetail':'公共评测集详情','vcbench':'虚拟细胞评测榜单','cands':'候选变体','penew':'蛋白改造','chat':'科研对话','chats':'全部对话','tasklist':'任务中心','shelf':'科研工具目录','shared':'共享资料','shareddetail':'共享课题详情','cxg':'CELLxGENE 数据','scp':'scPerturb 数据','bnew':'模型推理','apikey':'访问密钥'}
context = {'labdet':'从实验列表打开记录','devicedetail':'从设备卡片打开','resdetail':'从我的工具打开版本详情','sequencefile':'从文件操作栏打开 FASTA','bvfile':'从文件列表打开内置科研文件','project':'切换知识库、工具、实验、定时、对话、成稿','sharedchat':'生成本地分享链接后打开','vcbench':'切换四种留出场景，打开基线对比与新建评测','ccdetail':'从公共数据集打开三套评测集并切换样例','tcellpreview':'表达层、每页行数、翻页和注释展开','tooldetail':'从目录逐个打开工具','runview':'从工作台最近执行打开','batchdetail':'从列表打开实际任务'}
def table(headers, data):
    return '<table><thead><tr>'+''.join('<th>'+escape(v)+'</th>' for v in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+escape(str(v))+'</td>' for v in row)+'</tr>' for row in data)+'</tbody></table>'
def mdtable(headers,data):
    return '\n'.join('| '+' | '.join(map(str,row))+' |' for row in [headers,['---']*len(headers),*data])
def inventory(mode):
    out=[]
    for r in rows[mode]:
        k,a=r['route'],r['actual']
        name=descs.get(k) or r['name'] or r['heading'] or k
        note='打开后显示 '+a if k!=a else '页面渲染'
        if k==a and (mode=='mvp' or k in ('labdet','devicedetail','resdetail','project','batchdetail')):
            note=context.get(k,note)
        if k in ('materials','files','shared'):note='共用资料空间视图'
        if mode=='mvp' and k in ('scheduledetail','schedulenew','runnotices'):note='兼容入口，呈现'+r['heading']
        out.append([name,k,note])
    return out
pictures = [
 ('mvp-researchdesk','研究工作台','单张定时计划横跨内容区，研究范围、执行周期和下次执行时间在同一张卡内。'),
 ('full-project','课题详情','操作与课题名同排，下一行集中展示目标和证据。知识库文件区与下一步待办各自保留滚动区域。'),
 ('mvp-chat','科研对话','回复正文字号、行距和段落间距统一，执行过程、研究员输入与模型回复分层。'),
 ('mvp-new-chat','新建对话','核对场景切换、可选工具及提示词填入后的输入框状态。'),
 ('mvp-my-files','我的文件','表头、行边界、选中反馈及操作对齐，截图保留批量勾选状态。'),
 ('mvp-data','数据库综合检索','检索输入与蓝色主操作共用页面控件规范。'),
 ('mvp-tasklist','批量任务列表','表头与数据区分层，任务状态和逐行操作可连续扫描。'),
 ('mvp-batch-detail','批量任务详情','任务概览、完成进度、逐条结果和执行记录沿用同一套详情与表格规范。'),
 ('mvp-schedule-form','新建定时任务','名称、任务提示、执行时间与确认操作分区。截图为未填写状态。'),
 ('mvp-vcbench','虚拟细胞评测','加大场景标题和表头的视觉差异，名次和平均名次右对齐。'),
 ('mvp-h5ad','H5AD 文件预览','UMAP 双轴标识完整，三种细胞亚型同时使用点形与颜色区分。'),
 ('mvp-distribution','表达分布对比','实测组用蓝色，预测组用橙色。可聚焦读取柱值，并展开表格核对分母与占比。'),
 ('full-workbench','完整版工作台','项目、动态、待办与卡片操作纳入统一的表面、边界和交互色。')]
summary='Chrome 在 1280 × 900、1440 × 900 和 1920 × 900 窗口分别打开两个版本。每个版本检查 MVP 的 50 个注册路由和完整版的 40 个注册路由，包含兼容入口、共用视图和依赖上下文的详情路由。'
scope='通过表示页面有内容、路由切换期间未捕获未处理的 JavaScript 异常，且文档和主视图均无横向溢出。表格内部可横向滚动。交互检查使用隔离的浏览器会话与原型数据，覆盖范围为前端演示流程。真实模型、第三方检索服务、实验设备及跨账户分享权限未作端到端验证。'
parts=['<h1>端砚生命科学 · V3 验收</h1><p>'+summary+'</p><nav><a href="#shots">截图对照</a><a href="#pages">页面清单</a><a href="#checks">验证结果</a><a href="v3-checklist.md" download>下载清单</a></nav>',
'<h2 id="shots">代表页面</h2><p>两列展示同一窗口和操作状态。点击任一截图可查看原始尺寸。</p>']
for key,label,detail in pictures:
    figs=[]
    for phase,version in phase_names.items():
        data=(qa/phase/(key+'.png')).read_bytes()
        figs.append(f'<figure><figcaption>{version}</figcaption><button class="shot" aria-label="放大{version} {label}"><img loading="lazy" alt="{version} {label}" src="data:image/png;base64,'+base64.b64encode(data).decode()+'"></button></figure>')
    parts.append(f'<section><h3>{label}</h3><p>{detail}</p><div class="pair">'+''.join(figs)+'</div></section>')
parts.append('<h2 id="pages">页面清单</h2><p>按注册入口列出，兼容入口注明实际落点。无文件或任务上下文的页面先检查空态，再从有示例数据的业务入口进入。</p>')
md=['# 端砚生命科学 V3 页面与验证清单','',summary,'','V2 使用 8766 端口，V3 使用 8767。两个端口的浏览器本地数据独立。','']
for mode,label in modes.items():
    data=inventory(mode);hdr=['页面','路由','检查内容']
    parts.append('<details><summary>'+label+' · '+str(len(data))+' 个入口</summary>'+table(hdr,data)+'</details>')
    md.extend(['## '+label,'',mdtable(hdr,data),''])
hdr=['版本','模式','窗口宽度（px）','路由数','交互通过数','结果']
parts.extend(['<h2 id="checks">验证结果</h2>',table(hdr,results),'<p>'+scope+'</p>'])
md.extend(['## 验证结果','',mdtable(hdr,results),'',scope,''])
for mode,label in modes.items():
    names=[r['name'] for r in read('after',mode+'-states-1440')]
    parts.append('<h3>'+label+'交互</h3><ul>'+''.join('<li>'+escape(n)+'</li>' for n in names)+'</ul>')
    md.extend(['### '+label+'交互','',*['- '+n for n in names],''])
extra=read('after','conversations')
text=f'另在 1440 px 窗口逐一打开了 {len(extra)-1} 条不同的历史对话，核对模型回复，并验证了选中消息的本地分享预览。'
parts.append('<p>'+text+'</p>');md.extend([text,''])
colors=read('after','contrast')
hdr=['浅色界面抽查','对比度'];data=[[r['label'],str(r['ratio'])+'∶1'] for r in colors]
parts.append('<h3>文字对比度</h3>'+table(hdr,data));md.extend(['### 文字对比度抽查','',mdtable(hdr,data),''])
css='body{font:15px/1.65 system-ui,"Microsoft Yahei",sans-serif;color:#202c39;background:#f5f7f9;max-width:1480px;margin:auto;padding:28px clamp(16px,3vw,52px) 72px}h1,h2,h3{line-height:1.4}h2{margin:40px 0 12px}h3{margin:0 0 4px}p{color:#49596c;margin:6px 0 14px}section,details{background:white;border:1px solid #d5dce4;border-radius:9px;padding:18px;margin:16px 0}nav{display:flex;gap:24px;flex-wrap:wrap}a{color:#284e86}summary,.shot{cursor:pointer}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;min-width:0}figcaption{font-weight:650;color:#526174;font-size:13px}.shot{display:block;padding:0;border:1px solid #d5dce4;background:white;width:100%;cursor:zoom-in}.shot img{width:100%;display:block}table{border-collapse:collapse;background:white;width:100%;margin:12px 0 20px}td,th{text-align:left;padding:7px 12px;border-bottom:1px solid #d5dce4}th{background:#eef2f6}dialog{max-width:96vw;max-height:94vh;padding:8px;border:0}dialog img{display:block;max-width:100%;height:auto}dialog button{float:right}dialog::backdrop{background:#18222eb0}@media(max-width:760px){.pair{grid-template-columns:1fr}td,th{padding:4px}}'
js="const dialog=document.querySelector('dialog');document.querySelectorAll('.shot').forEach(b=>b.onclick=()=>{const im=b.querySelector('img');dialog.querySelector('img').src=im.src;dialog.querySelector('img').alt=im.alt;dialog.showModal()});dialog.querySelector('button').onclick=()=>dialog.close()"
(docs/'v3-review.html').write_text('<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>V3 页面与验收对照</title><style>'+css+'</style><main>'+''.join(parts)+'</main><dialog><button>关闭</button><img alt=""></dialog><script>'+js+'</script></html>',encoding='utf8')
(docs/'v3-checklist.md').write_text('\n'.join(md),encoding='utf8')

