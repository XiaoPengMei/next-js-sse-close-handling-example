# Happy Path

Tool: Bash

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

Expected result:

- `npm test` prints `disconnect-proof: PASS`
- server output includes `[sse:<id>] connected` followed by `[sse:<id>] cleanup(request-abort)`
- no abort stack trace appears during disconnect

Observed locally on 2026-03-28:

```text
disconnect-proof: PASS
[sse:1] cleanup(request-abort)
```
