# 端砚 V3 · 浅色主题 Design Token 使用映射

对应当前工作区 MVP 与完整版共用的浅色界面。取值来自 [样式入口](../src/index.html) 及其依次载入的 typography、workspace-v3、thread-workspace、codex-chat、product-system 样式。两个交付文件位于 design 目录，供后续接入时查阅。[变量定义](tokens.css)

## 如何选用

基础值 `--dy-ref-*` 记录色值、尺寸和字重。语义变量 `--dy-sys-*` 按职责命名，组件变量 `--dy-cmp-*` 指向语义。例：主按钮底色 `--dy-cmp-button-primary-bg` → `--dy-sys-action-primary` → `--dy-ref-blue-700`（#284e86）。焦点环使用 #305992，选中底色使用 #e9eff8。

## 现有公共变量对照

| 现有变量 | 新语义（省略 `--dy-sys-`） | 用途 |
| --- | --- | --- |
| `--surface / --ui-canvas`、`--paper` | surface-canvas、surface-paper | 白色内容面与灰白工作区底层。product-system 将非对话主视图设为白色，对话阅读区也有独立的白底规则。 |
| `--ui-subtle`、`--chat-quiet` | surface-subtle、surface-conversation | 白色与 #e4e9ef 混合，白色占比分别为 70% 与 72%。 |
| `--ink / --ink-2 / --ink-3` | text-primary、text-secondary、text-muted | 标题正文、次级说明、辅助信息。复选框轮廓另取 --ink-4。 |
| `--line / --ui-edge`、`--line-2` | border-default、border-subtle | 容器边框与行间分隔。 |
| `--dry-ink / --on-dry`、`--dry / --focus` | action-primary、text-on-primary、focus-color | 按钮底色与文字、键盘焦点。按钮状态以 product-system 的 action-controls 层为准。 |
| `--dry-soft / --dry-dim` | selection-fill、selection-edge | 导航或列表选中底色、选中边框。 |
| `--type-page / --type-section / --type-body / --type-control / --type-caption` | font-title、font-section、font-body、font-control、font-caption | 字号/行高依次为 20/28、16/24、14/24、14/20、12/18 px。[排版样式](../src/typography.css) |
| `--workspace-gutter / --chat-gutter` | inset-page、inset-chat | 页面和对话顶栏分别使用原有的响应式边距。 |

## 组件映射

每行给出一个可在源码中定位的用法。组件名省略 `--dy-cmp-`，语义名省略 `--dy-sys-`。同组列出的选择器按属性说明分别适用。

| 组件 | 原选择器 | 属性或状态 | 组件 Token | 语义 Token | 来源 |
| --- | --- | --- | --- | --- | --- |
| 页面和卡片 | `#view .rw-page / .rw-panel` | .rw-page 的 padding-inline（MVP） | `page-gutter` | `inset-page` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | background | `panel-bg` | `surface-canvas` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | border-color | `panel-border` | `border-default` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | border-width | `panel-rule` | `width-rule` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | border-radius | `panel-radius` | `radius-panel` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | 相邻面板 margin-top | `panel-gap` | `space-section` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | 区块标题 font | `panel-heading` | `font-section` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面和卡片 | `#view .rw-page / .rw-panel` | 段落 font | `panel-body` | `font-body` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 页面标题 | `#view .page h1` | font | `page-title` | `font-title` | [typography.css](../src/typography.css) |
| 导航 | `#side / .nav` | 侧栏 background | `sidebar-bg` | `surface-subtle` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 导航 | `#side / .nav` | 悬停 background | `nav-hover-bg` | `surface-hover` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 导航 | `#side / .nav` | 当前项 background | `nav-current-bg` | `selection-fill` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 导航 | `#side / .nav` | 当前项 color | `nav-current-text` | `action-primary` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | background / border-color | `button-primary-bg` | `action-primary` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | color | `button-primary-text` | `text-on-primary` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | 启用时悬停 background | `button-primary-hover` | `action-hover` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | border-radius | `button-radius` | `radius-action` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | 禁用 opacity | `button-disabled-opacity` | `opacity-disabled` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | 焦点 outline-color | `button-focus` | `focus-color` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | outline-width | `button-focus-width` | `width-focus` | [product-system.css](../src/product-system.css) |
| 操作按钮 | `.btn-pri / .rw-btn.primary / [data-button=primary]` | outline-offset | `button-focus-offset` | `offset-focus` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | border-radius | `field-radius` | `radius-field` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | border-color | `field-border` | `border-default` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | 输入文字 color | `field-text` | `text-primary` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | ::placeholder 的 color | `field-placeholder` | `text-muted` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | 时间控件 min-height | `picker-height` | `height-control` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | 图文 gap | `picker-gap` | `space-related` | [product-system.css](../src/product-system.css) |
| 表单 | `input.input / .ui-temporal-trigger` | font | `picker-font` | `font-control` | [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 表头 background | `table-head-bg` | `surface-subtle` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 表头 color | `table-head-text` | `text-muted` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 表头 font-size | `table-head-size` | `size-caption` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 表头 line-height | `table-head-line` | `line-caption` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 单元格 border-bottom-color | `table-divider` | `border-subtle` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 悬停行普通单元格 background-color | `table-row-hover` | `row-hover` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | 勾选行普通单元格 background | `table-row-selected` | `selection-fill` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 表格 | `table thead th / tbody tr / tbody td` | font-variant-numeric | `table-numbers` | `numbers-aligned` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 用户气泡 background | `bubble-bg` | `surface-conversation` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 用户气泡 border-radius | `bubble-radius` | `radius-bubble` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 消息 font | `message-font` | `font-body` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 输入区 background | `composer-bg` | `surface-conversation` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 输入区 border-radius | `composer-radius` | `radius-composer` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 输入区 .ask-b 的 padding-block | `composer-inset` | `space-inset` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 输入区 :focus-within 的 border-color | `composer-focus` | `focus-color` | [codex-chat.css](../src/codex-chat.css) |
| 对话 | `.chat-flow .turn-me .turn-b / .page.chat .ask` | 对话顶栏 padding-inline | `chat-title-inset` | `inset-chat` | [codex-chat.css](../src/codex-chat.css) |
| 弹窗与提示 | `dialog[open] / #control-tooltip` | 弹窗 border-radius | `dialog-radius` | `radius-dialog` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 弹窗与提示 | `dialog[open] / #control-tooltip` | 弹窗 box-shadow | `dialog-shadow` | `shadow-overlay` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 弹窗与提示 | `dialog[open] / #control-tooltip` | 提示文字 font（line-height 另设 1.5） | `tooltip-font` | `font-caption` | [workspace-v3.css](../src/workspace-v3.css) / [product-system.css](../src/product-system.css) |
| 工作台异常 | `.rd-stat-link b` | 浅色异常计数 color | `desk-attention-text` | `alert-text` | [product-system.css](../src/product-system.css) |
| 科研图表 | `.cell-comparison / .cell-key / .cell-controls` | 筛选标签 color | `chart-label-text` | `text-secondary` | [workspace-v3.css](../src/workspace-v3.css) / [cell-distribution.js](../src/cell-distribution.js) |
| 科研图表 | `.cell-comparison / .cell-key / .cell-controls` | 实测系列柱与图例 | `chart-observed` | `series-observed` | [workspace-v3.css](../src/workspace-v3.css) / [cell-distribution.js](../src/cell-distribution.js) |
| 科研图表 | `.cell-comparison / .cell-key / .cell-controls` | 预测系列柱与图例 | `chart-predicted` | `series-predicted` | [workspace-v3.css](../src/workspace-v3.css) / [cell-distribution.js](../src/cell-distribution.js) |
| 复选框 | `input[type=checkbox]:not([role=switch])` | 未选边框颜色（与 --ink-4 同值） | `checkbox-edge` | `border-control` | [product-system.css](../src/product-system.css) |
| 筛选项 | `#view .pill.is-on / .lv-filter.is-on` | 选中项 border-color | `filter-selected-border` | `selection-edge` | [workspace-v3.css](../src/workspace-v3.css) |
| 工作区底色 | `#view` | 基础 background，局部画布覆盖见下文 | `workspace-base-bg` | `surface-paper` | [workspace-v3.css](../src/workspace-v3.css) |

## 接入边界

- 本表提取浅色主题。现有深色模式、系统跟随和强制配色继续使用各自的规则；后续接入颜色时需按主题分别映射。
- 表格末列的固定操作区单独设置背景。对话面板、表格和少数带专用选择器的按钮，迁移时按路由和交互状态核对覆盖优先级。
- 表达分布图的实测蓝与预测橙是成对的数据编码。其他图表与科研方向图标沿用各自的色标；品牌操作蓝只表示界面交互。
