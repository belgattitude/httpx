---
"@httpx/xcache": minor
---

New `retry` option, for `XMemCache`, `createCacheFn`, `createHonoXCache` and each call: the function is executed again when it fails because of a short outage. It's off by default.

```typescript
const xMemCache = new XMemCache({
  lru: { maxSize: 50, defaultTTL: 60_000 },
  retry: {
    maxAttempts: 3,
    shouldRetry: (error) => error instanceof HttpServiceUnavailable,
  },
});

await xMemCache.runAsync({ key, fn, retry: { maxAttempts: 5 } });
await xMemCache.runAsync({ key, fn, retry: false });
```

The delay is random and its maximum doubles for each retry: 0-250ms, 0-500ms, then 0-1s by default (`baseDelayMs`, `maxDelayMs`). `shouldRetry` is required, as only you know if the function can safely run again.

The attempts are shared between concurrent calls, and an aborted `signal` ends them. The number of retries is in `meta.retries` and in the `totals` of `getStats()`.

Also, a call now rejects when its `signal` is aborted by the function itself before its first `await`. It was ignored.
