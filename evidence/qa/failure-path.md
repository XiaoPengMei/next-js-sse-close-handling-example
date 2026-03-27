# Failure Path

Tool: Bash

```bash
npm test
```

Failure signals worth treating as regressions:

- no `cleanup(request-abort)` log after client disconnect
- repeated cleanup logs for the same connection
- `AbortError`, `ERR_INVALID_STATE`, or comparable server-side stack noise after disconnect
