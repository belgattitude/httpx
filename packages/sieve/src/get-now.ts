import type { Milliseconds } from "./types";

/**
 * Current time in milliseconds: performance.now() when available, otherwise Date.now().
 *
 * An independent performance clock isn't affected by system clock adjustments
 * (ntp, manual changes); the Date.now() fallback is. Its origin is arbitrary:
 * only compare it with other `getNow()` values.
 */
export const getNow = (): Milliseconds =>
  (typeof performance === "object" && typeof performance?.now === "function"
    ? performance
    : Date
  ).now();
