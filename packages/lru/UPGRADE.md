## Upgrade

### Changes in v0.22

#### TimeLruCache uses a monotonic clock

The ttl now relies on `performance.now()` instead of `Date.now()`. If your tests use fake timers, mock `performance` and `setTimeout` too, and advance the time rather than setting the date:

```typescript
// before
vi.useFakeTimers({ toFake: ["Date"] });
vi.setSystemTime(Date.now() + 1000);

// after
vi.useFakeTimers({ toFake: ["performance", "Date", "setTimeout"] });
vi.advanceTimersByTime(1000);
```

#### TimeLruCache reuses the time for 1 ms

The time is now read once and reused for 1 ms (`ttlResolution`). An expired entry can be returned about that much too long, or longer while the event loop is blocked. To read the clock on every access, as before:

```typescript
const lru = new TimeLruCache({
  maxSize: 1000,
  defaultTTL: 60_000,
  ttlResolution: false,
});
```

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
