/* oxlint-disable typescript/no-non-null-assertion -- slots are always in range: every index read comes from the cache map or the links */
import type { BaseCacheKeyTypes } from "./types";

/** "No slot", ends of the list. */
const NIL = -1;
const INITIAL_CAPACITY = 16;
/** Slot indexes are stored in Int32Arrays. */
export const MAX_SLOTS = 2_147_483_647;

const resize = <T extends Float64Array | Int32Array | Uint8Array>(
  array: T,
  length: number
): T => {
  const resized = new (array.constructor as new (length: number) => T)(length);
  resized.set(array);
  return resized;
};

/**
 * Entries of a SIEVE cache stored in parallel arrays addressed by a slot
 * index, instead of one linked node object per entry. The FIFO queue links
 * are `Int32Array`s, the visited bit a `Uint8Array` and the (optional) expiry
 * a `Float64Array`. Slots of removed entries are reused.
 *
 * Newest entries are at the head, oldest at the tail. `#prev` points to a
 * newer slot, `#next` to an older one.
 *
 * The "hand" is the moving pointer of the SIEVE algorithm.
 * @link https://yazhuozhang.com/assets/pdf/nsdi24-sieve.pdf
 * @internal
 */
export class SieveSlots<TKey extends BaseCacheKeyTypes, TValue> {
  readonly keys: TKey[] = [];
  readonly values: TValue[] = [];
  visited: Uint8Array;
  /** Empty unless created with `withExpiry`. */
  expiries: Float64Array;

  readonly #maxSize: number;
  #prev: Int32Array;
  #next: Int32Array;
  #head = NIL;
  #tail = NIL;
  #hand = NIL;
  /** Top of the stack of free slots (chained through #next). */
  #free = NIL;
  /** Slots in [0, #used) were handed out at least once. */
  #used = 0;

  constructor(maxSize: number, withExpiry: boolean) {
    this.#maxSize = maxSize;
    // Lazy allocation: the arrays grow (doubling, capped at maxSize)
    const capacity = Math.min(INITIAL_CAPACITY, maxSize);
    this.#prev = new Int32Array(capacity);
    this.#next = new Int32Array(capacity);
    this.visited = new Uint8Array(capacity);
    this.expiries = new Float64Array(withExpiry ? capacity : 0);
  }

  clear(): void {
    this.#head = NIL;
    this.#tail = NIL;
    this.#hand = NIL;
    this.#free = NIL;
    this.#used = 0;
    // release the references, the typed arrays are kept
    this.keys.length = 0;
    this.values.length = 0;
  }

  /**
   * Add an entry as the newest one. The caller guarantees the cache is not
   * full (the victim was removed first).
   * @returns the slot of the entry
   */
  add(key: TKey, value: TValue): number {
    let slot = this.#free;
    if (slot === NIL) {
      slot = this.#used++;
      if (slot >= this.#prev.length) {
        this.#grow();
      }
    } else {
      this.#free = this.#next[slot]!;
    }
    this.keys[slot] = key;
    this.values[slot] = value;
    this.visited[slot] = 0;
    this.#prev[slot] = NIL;
    this.#next[slot] = this.#head;
    if (this.#head !== NIL) {
      this.#prev[this.#head] = slot;
    }
    this.#head = slot;
    if (this.#tail === NIL) {
      this.#tail = slot;
    }
    return slot;
  }

  /**
   * Remove an entry and release its slot.
   */
  remove(slot: number): void {
    const newer = this.#prev[slot]!;
    const older = this.#next[slot]!;
    if (this.#hand === slot) {
      this.#hand = newer;
    }
    if (newer === NIL) {
      this.#head = older;
    } else {
      this.#next[newer] = older;
    }
    if (older === NIL) {
      this.#tail = newer;
    } else {
      this.#prev[older] = newer;
    }
    // release the references
    this.keys[slot] = undefined as unknown as TKey;
    this.values[slot] = undefined as unknown as TValue;
    this.#next[slot] = this.#free;
    this.#free = slot;
  }

  /**
   * Select the entry to evict: starting from the hand (or the oldest entry),
   * visited entries get a second chance (their bit is cleared) and the first
   * unvisited entry is returned (not removed) and the hand moves past it.
   * @returns the slot or -1 when empty
   */
  selectVictim(): number {
    let candidate = this.#hand === NIL ? this.#tail : this.#hand;
    if (candidate === NIL) {
      return NIL;
    }
    while (this.visited[candidate] === 1) {
      this.visited[candidate] = 0;
      const newer = this.#prev[candidate]!;
      candidate = newer === NIL ? this.#tail : newer;
    }
    this.#hand = this.#prev[candidate]!;
    return candidate;
  }

  #grow(): void {
    const capacity = Math.min(this.#prev.length * 2, this.#maxSize);
    this.#prev = resize(this.#prev, capacity);
    this.#next = resize(this.#next, capacity);
    this.visited = resize(this.visited, capacity);
    if (this.expiries.length > 0) {
      this.expiries = resize(this.expiries, capacity);
    }
  }
}
