# Next.js SSE close-handling example

这是 `next-js-sse-close-handling-example` 的本地脚手架版本。当前仓库只用于把问题边界、目录结构和发布证据占位先固定下来。

## 问题说明
Next.js SSE routes still throw noisy abort errors when the browser disconnects, which makes long-lived progress streams hard to trust.

## 当前状态
此脚手架还不能当作可发布版本使用。只有在移除 `.github-demand-loop-scaffold.json`、补齐真实实现并通过验证后，才算进入可发布状态。
