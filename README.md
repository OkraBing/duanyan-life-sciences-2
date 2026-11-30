# 端砚 · 生命科学 v3 原型

单文件原型。`src/` 是源，`node build.mjs` 产出根目录 `index.html` 与 `docs/index.html`
（GitHub Pages 发 `docs/`）。两个产物都要提交。

线上：https://okrabing.github.io/duanyan-life-sciences-v3/

## v3 和 v2 的区别

v2 在 [duanyan-life-sciences-2](https://github.com/OkraBing/duanyan-life-sciences-2)。
v3 从 v2 的 `5249224` 分出来，第一刀砍在课题详情：

1. **页头的目标从一行灰字变成规格书。** 每条目标带它现在有多少证据，
   并且分清那证据是实测（`FIELD.kind==='assay'`）、模型算的（`calc`）还是按序列判定的（`flag`）。
   混在一起算，达成率会虚高。
2. **第一次露出「四条全满足 N / 总数」。** 这个数今天的 v2 里一处都没有，
   而它才是「这个课题走到哪了」的答案。
3. **右栏从「对话」改成「下一步」**，回答的是「离目标还差什么」，不是「跑到第几步」。
   课题页不再有输入框，对话只剩侧栏一个入口。
4. **左右宽度对调**：左列（知识库/工具/实验/定时）跟着窗口涨并按列排，
   右栏固定 24rem。1440 下实验页签从一屏 4 张半卡片变成 9 张全可见。
5. **实验任务排到模型训练前面。**

## 为什么这么改

见 `review/strategy-from-nexominer-20261130.md`：
从 NexoMiner / ViraAtlas 两个真实课题反推的研究旅程与逐功能建议。

## 跑测试

```
node review/v60-visual.cjs          # 60 轮全站视觉一致性，106 条
node review/project-spec-check.cjs  # 课题页 5 个宽度的体检
bash run_all.sh                     # 全量 90 个脚本
```

`run_all.sh` 有一批长期红着的脚本，基线钉在 `review/run-all-baseline-20261129.md`
（通过 63 / 失败 27）。报结果时写「与基线相同」，不写「全绿」。
