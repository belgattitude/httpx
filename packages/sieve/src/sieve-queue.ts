import type { SieveNode } from "./sieve-node";
import type { BaseCacheKeyTypes } from "./types";

/**
 * FIFO queue with the moving "hand" of the SIEVE algorithm.
 * Newest entries are at the head, oldest at the tail.
 * @link https://yazhuozhang.com/assets/pdf/nsdi24-sieve.pdf
 * @internal
 */
export class SieveQueue<
  TNode extends SieveNode<unknown, TKey>,
  TKey extends BaseCacheKeyTypes = string,
> {
  #head: TNode | null = null;
  #tail: TNode | null = null;
  #hand: TNode | null = null;

  clear(): void {
    this.#head = null;
    this.#tail = null;
    this.#hand = null;
  }

  /**
   * Iterate over entries, oldest first.
   * @yields the queue nodes
   */
  *fromOldest(): IterableIterator<TNode> {
    let current = this.#tail;
    while (current !== null) {
      yield current;
      current = current.prev as TNode | null;
    }
  }

  push(node: TNode): void {
    node.prev = null;
    node.next = this.#head;
    if (this.#head !== null) {
      this.#head.prev = node;
    }
    this.#head = node;
    this.#tail ??= node;
  }

  remove(node: TNode): void {
    const newer = node.prev as TNode | null;
    const older = node.next as TNode | null;
    if (this.#hand === node) {
      this.#hand = newer;
    }
    if (newer === null) {
      this.#head = older;
    } else {
      newer.next = older;
    }
    if (older === null) {
      this.#tail = newer;
    } else {
      older.prev = newer;
    }
    node.prev = null;
    node.next = null;
  }

  /**
   * Select the entry to evict: starting from the hand (or the oldest entry),
   * visited entries get a second chance (their bit is cleared) and the first
   * unvisited entry is returned (not removed) and the hand moves past it.
   */
  selectVictim(): TNode | null {
    let candidate = this.#hand ?? this.#tail;
    if (candidate === null) {
      return null;
    }
    while (candidate.visited) {
      candidate.visited = false;
      candidate = (candidate.prev as TNode | null) ?? this.#tail ?? candidate;
    }
    this.#hand = candidate.prev as TNode | null;
    return candidate;
  }
}
