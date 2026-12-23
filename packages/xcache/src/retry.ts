import { omitUndefined } from "./omit-undefined";
import { raceAbort } from "./race-abort";

/**
 * How to retry the function after an error: exponential backoff with full
 * jitter.
 */
export type XMemCacheRetryOptions = {
  /**
   * Maximum number of attempts, the first one included: a positive integer,
   * 1 never retries.
   * @default 4
   */
  maxAttempts?: number | undefined;
  /**
   * Maximum delay before the first retry in milliseconds, doubled for each
   * retry. The delay is random between 0 and its maximum, so that several
   * instances don't retry at the same time: 0-250ms, 0-500ms then 0-1s by
   * default.
   * @default 250
   */
  baseDelayMs?: number | undefined;
  /**
   * Upper limit of the delay in milliseconds.
   * @default 5000 (5 seconds)
   */
  maxDelayMs?: number | undefined;
  /**
   * Whether to retry after this error. There's no default: only you know if
   * the function can safely run again. Not called when the call is aborted.
   *
   * @example
   * ```typescript
   * shouldRetry: (error) => error instanceof HttpServiceUnavailable
   * ```
   */
  shouldRetry: (error: unknown) => boolean;
};

export type ResolvedRetry = {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  shouldRetry: (error: unknown) => boolean;
};

// above, setTimeout doesn't wait
const maxTimeout = 2 ** 31 - 1;

/**
 * Options to use for a call, undefined to never retry. The fields given to
 * the call win over the defaults.
 *
 * @throws TypeError if an option is invalid, or without shouldRetry
 */
export const resolveRetry = (
  retry: boolean | Partial<XMemCacheRetryOptions> | undefined,
  defaults?: ResolvedRetry
): ResolvedRetry | undefined => {
  if (retry === undefined) {
    return defaults;
  }
  if (retry === false) {
    return undefined;
  }
  // omitUndefined(true) is an empty object: only the defaults are used
  const resolved = {
    ...(defaults ?? { maxAttempts: 4, baseDelayMs: 250, maxDelayMs: 5000 }),
    ...omitUndefined(retry as Partial<XMemCacheRetryOptions>),
  } as ResolvedRetry;
  for (const name of ["maxAttempts", "baseDelayMs", "maxDelayMs"] as const) {
    const value = resolved[name];
    if (
      !Number.isInteger(value) ||
      value < (name === "maxAttempts" ? 1 : 0) ||
      value > maxTimeout
    ) {
      throw new TypeError(`Invalid retry.${name}`);
    }
  }
  if (typeof resolved.shouldRetry !== "function") {
    throw new TypeError("Invalid retry.shouldRetry");
  }
  return resolved;
};

/**
 * Wait before running the function again, or throw its error when it must not
 * be retried.
 *
 * @throws the error, or the signal reason when aborted while waiting
 */
export const waitForRetry = async (
  error: unknown,
  /** Number of retries already done */
  retries: number,
  retry: ResolvedRetry | undefined,
  signal: AbortSignal | undefined
): Promise<void> => {
  if (
    retry === undefined ||
    retries + 1 >= retry.maxAttempts ||
    signal?.aborted === true ||
    !retry.shouldRetry(error)
  ) {
    throw error;
  }
  const maxDelay = Math.min(retry.maxDelayMs, retry.baseDelayMs * 2 ** retries);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await raceAbort(
      // oxlint-disable-next-line promise/avoid-new
      new Promise((resolve) => {
        timer = setTimeout(resolve, Math.random() * maxDelay);
      }),
      signal
    );
  } finally {
    clearTimeout(timer);
  }
};
