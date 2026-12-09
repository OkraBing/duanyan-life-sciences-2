# 全量回归的存量红灯基线（2026-11-29）

## 为什么要有这份

之前几轮我报的「回归全绿」，跑的是我自己挑的十几套。`run_all.sh` 实际上跑 **90 个脚本**，
其中一直有一批是红的。挑着跑没错，但报「全绿」就不对了——它让人以为 90 个都过。
这份把基线钉下来：**哪些是本来就红的**。以后只要失败项还是这 27 个，就是没有新增回归；
多出一个，就是这次改出来的。

## 基线

在 `f8d6b24`（60 轮视觉一致性那一版，也是当时的线上版本）上跑 `bash run_all.sh`：

```
通过 63　失败 27
```

失败项（按 run_all.sh 里的顺序）：

```
review/research-workspace   review/workbench-tricky    review/project-fixtures
review/workbench-attention  review/new-pages-walkthrough  review/tricky10-edge-states
review/a_render             review/d_state             review/i_set
qa/deadbtn   qa/a1_flow   qa/a2_doc   qa/a3_mgmt   qa/a4_dl   qa/m4_claims
qa/collide   qa/dupfn     qa/v1_afford  qa/v3_hit   qa/v5_long  qa/v6_dark
qa/v8_feedback  qa/route1  qa/mdl1  qa/ask1  qa/term1  qa/dsnew1
```

怎么跑出这份基线：用 `git worktree add --detach <某处> f8d6b24`，把 `node_modules` 软链过去，
在那个工作树里跑 `bash run_all.sh`。不要用 `git stash`——run_all 会重新 build，
把 `index.html` 和 `docs/index.html` 一起改掉。

## 这 27 个大致分三类

**一、挂在早就不渲染的 DOM 上（脚本过期，不是产品坏了）**
`qa/mdl1`（等 `[data-mtab="base"]` 等到超时）、`qa/ask1`、`qa/dsnew1`、`qa/route1`、
`review/workbench-tricky`、`review/workbench-attention`、`review/i_set`、`review/tricky10-edge-states`。
和 `stale-suites-20261127.md` 里清掉的那三套是同一个成因：
用户否掉 Bootcamp 皮肤之后，工作台 / 共享课题 / 设计实验三块的渲染被后加载的文件整体接管，
老断言指着的节点已经不存在。

**二、报的是真问题，但一直没排期**
- `qa/deadbtn`：5 个死按钮（`dsnew`、`deployformclose`、`deployrefresh`、`deploytest`、`deploytoggle`）
- `qa/v8_feedback`：定时任务详情页的「新建任务」「修改」点了没有任何反应
- `qa/collide`：`data-research-agent` 被绑定了两次，后者覆盖前者
- `qa/v5_long`：新建打分器页 `.alnk` 的长文本被裁掉又没有省略号
- `qa/v1_afford`：课题项目页三处「有手型但点不了」
- `review/d_state`：书架页 11px 的 `.num` 对比度 3.23 / 2.22，低于 4.5
- `qa/v6_dark`：一批 `--wb-*` / `--al-*` / `--ide-*` / `--rh-*` 变量只在深色块里定义，裸 `:root` 没有

**三、叫法分叉**
`qa/term1`：「未接入」还写成「没接入」「尚未接入」「还没接」；
「产出」和「产物」各 39 / 29 处；「关闭」21 处对「返回」41 处。

## 下一步

第二类是真的要修的，一条一条过。第一类要么照当下页面重写断言、要么作废并记原因
（照 `stale-suites-20261127.md` 的办法）。在那之前，报回归结果一律写
「通过 N、失败 M，与基线 63/27 相同」，不写「全绿」。

---

## 补记（2026-11-30）：怎么把回归跑错

v3 第一次跑全量，结果是 **通过 57 / 失败 33**，比基线多出 6 个失败。
逐个查下来，**只有 3 个是真的**：

| 失败项 | 真假 | 原因 |
|---|---|---|
| `review/j_ask` | **真** | 它在课题页填 `#ask`。v3 把课题页的输入框拿掉了 |
| `review/h_flows` | **真** | 同上，10 条能力流程在课题页各报一次「没有输入框」 |
| `review/t100` 第 28 例 | **真** | 「项目页的对话和首页各自独立」也是填 `#ask` |
| `qa/contrast` | 假 | 见下 |
| `qa/m3_train` | 假 | 见下 |
| `qa/r12_arch` | 假 | 见下 |

那三个假的，报的都是 `page.goto ... waiting until "load"` 超时 30 秒。
单独重跑，三个全过，4.3 秒就触发 `load`。原因是我自己造的：

1. **回归跑的时候我并发开了别的 playwright**（截图脚本、页面体检）。
   run_all 自己是串行的，但它挡不住外面另起一个浏览器。
2. 复查的时候我又用了**相对路径**（`node qa/contrast.js index.html`），
   而 run_all 传的是绝对路径。相对路径解析到了别的地方，于是「复查」也是红的，
   差点让我把一个不存在的问题当成真的去修。

**规矩：跑 run_all 的时候不要并发跑任何 playwright；复查单个脚本时传绝对路径。**

顺带查出来页面加载时会发两个外部请求：`assets/research-chat-bg.png`（文件不存在，
仓库里是 `.jpg`）和 `api.crossref.org`（文献检索）。两个都让 `load` 事件变慢，
`load` 超时的脚本在慢机器上本来就容易假红。新写的脚本用
`waitUntil:'domcontentloaded'`。

### 基线本身有抖动

v3 修完那三条之后重跑，结果是 **62 / 28**，和基线 63/27 对不上，但逐条查下来没有新增：

- `qa/ddtest`、`qa/sweep`：批量里红，单独跑退出码 0；在 v2 仓库里单独跑也是 0 → **偶发**
- `qa/v8_feedback`：这次批量里绿了，但单独跑在 v2 和 v3 都是退出码 1 → **一直红，这次偶发绿**

所以对比失败项清单的时候，**数字对不上先别急着当回归**，把差异项单独跑一遍（绝对路径）再下判断。
已知会抖的：`ddtest`、`sweep`、`v8_feedback`。
