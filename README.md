# 端砚生命科学 Desktop v1.1

此分支是独立 Electron 工程。Windows 和 macOS 共用项目导航、对话界面、目录管理和文件预览。用户使用说明见 [README.txt](README.txt)。

## 本地开发

使用 Node 24，在 Windows 或 macOS 上运行以下命令。

```sh
npm ci
node node_modules/electron/install.js
npm test
npm start
```

在 Windows 运行 `npm run pack -- --win --x64`。在 macOS 运行 `npm run pack -- --mac --arm64` 或 `npm run pack -- --mac --x64`。构建输出位于 release/。

## 自动构建

推送到 desktop-v1.1 分支会触发 [Desktop 工作流](.github/workflows/desktop.yml)。从对应的 Actions 运行详情中下载各平台制品。每份制品保留 7 天。此工作流无发布和部署权限。

## 实现范围

- src 和 assets 保留原型，desktop/build.cjs 生成桌面界面，desktop/projects.js 负责项目与独立对话。
- Electron 主进程处理系统对话框，隔离的 preload 仅提供受限的本机请求。项目 ID 及文件夹授权记录保存在用户数据目录。
- npm test 在运行机器的原生架构下进行本地目录与双进程重启测试。跨架构产物另做二进制架构、磁盘映像和签名完整性检查。
- Windows 构建未签名，Mac 构建使用本机临时签名，未获 Apple Developer ID 签名和公证。
- 模型推理和科研任务仍为界面演示。
