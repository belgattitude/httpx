/**
 * Return a promise rejecting with the signal reason as soon as it aborts,
 * without waiting for the provided promise.
 */
export const raceAbort = async <T>(
  promise: Promise<T>,
  signal: AbortSignal | undefined,
  onAbort?: () => void
): Promise<T> => {
  if (signal === undefined) {
    return await promise;
  }
  let rejectAborted: ((reason: unknown) => void) | undefined;
  // oxlint-disable-next-line promise/avoid-new
  const aborted = new Promise<never>((_resolve, reject) => {
    rejectAborted = reject;
  });
  const listener = () => {
    onAbort?.();
    // the reason is kept as-is (ie: DOMException AbortError)
    rejectAborted?.(signal.reason);
  };
  signal.addEventListener("abort", listener, { once: true });
  if (signal.aborted) {
    // before the listener was added, ie: by the function
    listener();
  }
  try {
    return await Promise.race([promise, aborted]);
  } finally {
    signal.removeEventListener("abort", listener);
  }
};
