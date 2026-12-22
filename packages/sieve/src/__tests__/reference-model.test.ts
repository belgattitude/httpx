import { SieveCache } from "../sieve-cache";
import { TimeSieveCache } from "../time-sieve-cache";

/**
 * Naive array based SIEVE: items[0] is the oldest, the hand moves towards newer items.
 */
class ReferenceSieve {
  items: { key: string; value: number; visited: boolean; expiry: number }[] =
    [];
  hand: (typeof this.items)[number] | null = null;
  evicted: string[] = [];
  readonly max: number;
  readonly now: () => number;
  constructor(max: number, now: () => number) {
    this.max = max;
    this.now = now;
  }
  find(key: string) {
    return this.items.find((i) => i.key === key);
  }
  remove(item: (typeof this.items)[number]) {
    const idx = this.items.indexOf(item);
    if (this.hand === item) {
      this.hand = this.items[idx + 1] ?? null;
    }
    this.items.splice(idx, 1);
  }
  get(key: string) {
    const item = this.find(key);
    if (item === undefined) {
      return undefined;
    }
    if (item.expiry < this.now()) {
      this.remove(item);
      this.evicted.push(key);
      return undefined;
    }
    item.visited = true;
    return item.value;
  }
  set(key: string, value: number, expiry: number) {
    const item = this.find(key);
    if (item !== undefined) {
      Object.assign(item, { value, expiry, visited: true });
      return false;
    }
    if (this.items.length >= this.max) {
      let idx = this.hand === null ? 0 : this.items.indexOf(this.hand);
      while (this.items[idx]!.visited) {
        this.items[idx]!.visited = false;
        idx = idx + 1 < this.items.length ? idx + 1 : 0;
      }
      const victim = this.items[idx]!;
      this.hand = this.items[idx + 1] ?? null;
      this.items.splice(idx, 1);
      this.evicted.push(victim.key);
    }
    this.items.push({ key, value, visited: false, expiry });
    return true;
  }
  delete(key: string) {
    const item = this.find(key);
    if (item === undefined) {
      return false;
    }
    this.remove(item);
    return true;
  }
}

const makeRandom = (initialSeed: number) => {
  let seed = initialSeed;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};

describe("Differential test against a naive SIEVE model", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([1, 2, 7, 50])(
    "SieveCache should behave like the model (maxSize %i)",
    (maxSize) => {
      const rnd = makeRandom(maxSize * 7919);
      const evicted: string[] = [];
      const cache = new SieveCache<number>({
        maxSize,
        onEviction: (k) => {
          evicted.push(k);
        },
      });
      const model = new ReferenceSieve(maxSize, Date.now);
      for (let i = 0; i < 20_000; i++) {
        const key = `k${Math.floor(rnd() ** 2 * maxSize * 4)}`;
        const op = rnd();
        const operations = [
          () => [cache.get(key), model.get(key)],
          () => [cache.set(key, i), model.set(key, i, Infinity)],
          () => [cache.delete(key), model.delete(key)],
        ];
        const [actual, expected] =
          operations[Number(op >= 0.5) + Number(op >= 0.9)]?.() ?? [];

        expect(actual).toBe(expected);
        expect(cache.size).toBe(model.items.length);
      }

      expect(evicted).toStrictEqual(model.evicted);
      expect([...cache]).toStrictEqual(
        model.items.map((i) => [i.key, i.value])
      );
    }
  );

  it.each([1, 3, 50])(
    "TimeSieveCache should behave like the model, including expiry (maxSize %i)",
    (maxSize) => {
      const rnd = makeRandom(maxSize * 104_729);
      const evicted: string[] = [];
      const cache = new TimeSieveCache<number>({
        maxSize,
        defaultTTL: 100,
        onEviction: (k) => {
          evicted.push(k);
        },
      });
      const model = new ReferenceSieve(maxSize, Date.now);
      for (let i = 0; i < 20_000; i++) {
        if (rnd() < 0.1) {
          vi.advanceTimersByTime(7);
        }
        const key = `k${Math.floor(rnd() ** 2 * maxSize * 4)}`;
        const op = rnd();
        const ttl = rnd() < 0.3 ? 30 : undefined;
        const operations = [
          () => [cache.get(key), model.get(key)],
          () => [
            cache.set(key, i, ttl),
            model.set(key, i, Date.now() + (ttl ?? 100)),
          ],
          () => [cache.delete(key), model.delete(key)],
        ];
        const [actual, expected] =
          operations[Number(op >= 0.5) + Number(op >= 0.9)]?.() ?? [];

        expect(actual).toBe(expected);
        expect(cache.size).toBe(model.items.length);
      }

      expect(evicted).toStrictEqual(model.evicted);
    }
  );
});
