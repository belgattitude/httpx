/**
 * Copy of an object without its undefined values (json serializable), ie:
 * meta or config reported by custom compressors.
 */
export const omitUndefined = <T extends object>(obj: T): T =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as T;
