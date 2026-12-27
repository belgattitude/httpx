## Upgrade

### Changes in v0.22

#### TimeLruCache uses a monotonic clock

The ttl now relies on an independent `performance.now()` instead of `Date.now()` when the runtime provides one. If your tests use fake timers, mock `performance` too, and advance the time rather than setting the date:

```typescript
// before
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(Date.now() + 1000);

// after
vi.useFakeTimers({ toFake: ["performance", "Date", "setTimeout"] });
vi.advanceTimersByTime(1000);
```

Include `setTimeout` when `clockCacheMs` is enabled (including through `XMemCache`'s `lru.clockCacheMs`) so advancing timers clears the cached clock. Runtimes without a usable `performance.now()` fall back to `Date.now()`; some runtimes, including deployed Cloudflare Workers, don't provide an independent performance clock.

### Breaking changes in v0.19

#### TimeLruCache.expiresIn() removed

The `expiresIn()` method, deprecated since v0.17, has been removed from `TimeLruCache`, `NullTimeLruCache` and the `ITimeLruCache` interface. Use `expiresAt()` (see the migration example below).

### Breaking changes in v0.18

#### ESM only and Node >= 22.12

The CJS build has been removed and the minimum Node version is now 22.12. Node 22.12+ can still `require("@httpx/lru")` from CommonJS thanks to [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require).

### Deprecations in v0.17

#### TimeLruCache.expiresIn()

`expiresIn()` is deprecated (removed in v0.19). Use `expiresAt()`, which returns the expiry time (epoch milliseconds) of an entry, including expired entries not evicted yet.

```typescript
// before
const remaining = lru.expiresIn("key1"); // undefined when missing or expired

// after
const expiresAt = lru.expiresAt("key1"); // undefined when missing
const remaining =
  expiresAt === undefined || expiresAt < Date.now()
    ? undefined
    : expiresAt - Date.now();
// to check if an entry is present and not expired, prefer has() or peek()
```

The same applies to `NullTimeLruCache` and the `ITimeLruCache` interface.
