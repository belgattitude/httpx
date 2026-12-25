import type { Milliseconds } from "./types";

/**
 * Current time of the monotonic clock, in milliseconds.
 *
 * Unlike `Date.now()`, it isn't affected by the system clock adjustments (ntp,
 * manual changes): they can't expire entries early nor keep them longer. The
 * origin is arbitrary: only compare it with other `getNow()` values.
 */
export const getNow = (): Milliseconds => performance.now();
