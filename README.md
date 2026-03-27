# Next.js SSE close-handling example

`next-js-sse-close-handling-example` 是一个很小的本地 proof repo，用来证明一件具体的事情：**Next.js App Router 里的 SSE Route Handler 可以把浏览器断开连接当作正常 cleanup，而不是产生 noisy 的服务端 abort 错误**。

## 这个仓库证明什么

- `src/app/api/events/route.ts` 用 Web `ReadableStream` 提供一个最小 SSE Route Handler。
- 这个 handler 会监听 `request.signal`，并在客户端断开时执行幂等 cleanup。
- `src/app/page.tsx` 提供最小 connect / disconnect 页面，用来做本地可见 proof。
- `tests/disconnect-proof.mjs` 会真正打开流、主动中断客户端请求，然后检查服务端是否只打印一条干净的 `cleanup(request-abort)` 日志，而不是 abort stack noise。

## 本地使用

```bash
npm install
npm run dev
```

然后打开 `http://localhost:3000`，按下面步骤操作：

1. 点击 **Connect**。
2. 等待 connected 事件和 heartbeat tick 出现。
3. 点击 **Disconnect**。
4. 确认页面上的客户端日志说明连接被主动关闭，同时服务端终端打印一条像下面这样的 cleanup 行：

```text
[sse:1] connected
[sse:1] cleanup(request-abort)
```

这就是这个 proof 的全部范围。它**不**声称解决所有 Next.js SSE 边界情况。

## 验证命令

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

其中 `npm test` 会启动本地 Next.js 应用，请求 `/api/events`，主动 abort 客户端请求，并断言服务端是通过正常 cleanup 结束流，而不是打印 abort stack trace。
