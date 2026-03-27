# Demand Evidence

- Primary source: `https://github.com/vercel/next.js/issues/56529`
- Candidate: `Next.js SSE close-handling example`
- Why it matters: long-lived progress/event streams are hard to trust when browser disconnects look like server errors.
- Local proof target: one App Router SSE route using `ReadableStream` + `request.signal`, plus a visible connect/disconnect page.
