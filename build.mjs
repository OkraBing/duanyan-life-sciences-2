import { copyFile, mkdir, cp, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(fileURLToPath(import.meta.url));
execFileSync(process.execPath, [path.join(root, 'wrap.js'), path.join(root, 'src/index.html'), path.join(root, 'index.html')], { stdio: 'inherit' });
await mkdir(path.join(root, 'docs'), { recursive: true });
await copyFile(path.join(root, 'index.html'), path.join(root, 'docs/index.html'));
await copyFile(path.join(root, 'site-config.js'), path.join(root, 'docs/site-config.js'));
await mkdir(path.join(root, 'docs/assets'), { recursive: true });
await copyFile(path.join(root, 'assets/research-chat-bg.jpg'), path.join(root, 'docs/assets/research-chat-bg.jpg'));
await cp(path.join(root, 'assets/device-photos'), path.join(root, 'docs/assets/device-photos'), { recursive: true });
await cp(path.join(root, 'assets/tasks'), path.join(root, 'docs/assets/tasks'), { recursive: true });
await cp(path.join(root, 'assets/fonts'), path.join(root, 'docs/assets/fonts'), { recursive: true });
await cp(path.join(root, 'assets/cases'), path.join(root, 'docs/assets/cases'), { recursive: true });
// MVP 版。和完整版同一份产物，只在 body 开头注入一个标志：
// 侧栏去掉工作台与课题项目、输入框多一个专家选择、历史对话可按方向筛。
// 外壳、logo、科研对话页全部沿用完整版。
const full = await readFile(path.join(root, 'index.html'), 'utf8');
const mvp = full.replace('<body>', '<body><script>window.DY_MVP=1</script>');
if (mvp === full) throw new Error('MVP 标志没注进去');
await writeFile(path.join(root, 'mvp.html'), mvp);
await mkdir(path.join(root, 'docs/mvp'), { recursive: true });
await copyFile(path.join(root, 'mvp.html'), path.join(root, 'docs/mvp/index.html'));
// 主页面给 MVP，完整版挪到 /full/，资源路径跟着上一层。
await mkdir(path.join(root, 'docs/full'), { recursive: true });
await writeFile(path.join(root, 'docs/full/index.html'),
  full.replace(/(["'(])assets\//g, '$1../assets/')
      .replace(/(["'(])site-config\.js/g, '$1../site-config.js'));
await writeFile(path.join(root, 'docs/index.html'), mvp);
// 设计稿：改代码之前先摆出来给人看的那一份
await mkdir(path.join(root, 'docs/design'), { recursive: true });
await copyFile(path.join(root, 'design/structure.html'), path.join(root, 'docs/design/index.html'));
await cp(path.join(root, 'design/shots'), path.join(root, 'docs/design/shots'), { recursive: true });
await cp(path.join(root, 'design/pages'), path.join(root, 'docs/design/pages'), { recursive: true });
await cp(path.join(root, 'design/v4'), path.join(root, 'docs/design/v4'), { recursive: true });
await cp(path.join(root, 'design/v5'), path.join(root, 'docs/design/v5'), { recursive: true });
console.log('GitHub Pages 发布文件已同步到 docs/');
