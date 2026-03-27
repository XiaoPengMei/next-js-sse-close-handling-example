# Release Evidence

## Status
Release-ready local proof.

## Included surface

- `src/app/api/events/route.ts`: minimal SSE Route Handler with `ReadableStream`, `request.signal` abort handling, and idempotent cleanup.
- `src/app/page.tsx`: tiny connect/disconnect UI that shows open state and heartbeat events.
- `tests/disconnect-proof.mjs`: automated local proof that aborting the client request yields one clean `cleanup(request-abort)` log without noisy abort output.

## Verification commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Observed results on 2026-03-28

- `npm run lint` → `✔ No ESLint warnings or errors`
- `npm run typecheck` → exit code 0
- `npm test` →

  ```text
  disconnect-proof: PASS
  [sse:1] cleanup(request-abort)
  ```

- `npm run build` → production build completed successfully on Next.js `14.2.35`, with `/api/events` emitted as a dynamic route

## Expected manual proof

1. Run `npm run dev`.
2. Open the home page.
3. Click **Connect** and watch heartbeat events increment.
4. Click **Disconnect**.
5. Confirm the terminal prints exactly one cleanup line like `[sse:1] cleanup(request-abort)` and no abort stack trace.

## Scope check

- One Route Handler only: `src/app/api/events/route.ts`
- One demo page only: `src/app/page.tsx`
- One disconnect-proof test only: `tests/disconnect-proof.mjs`
- One local cleanup claim only: disconnect becomes normal cleanup, not a generalized SSE framework guarantee

The scaffold marker file `.github-demand-loop-scaffold.json` must stay removed once these release checks pass.
