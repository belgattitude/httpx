import { isPlainObject } from "@httpx/plain-object";

import { sortArr } from "./sort-arr";
import { sortObjKeys } from "./sort-obj-keys";
import type { CreateStableKeyOptions, SupportedDataTypesRW } from "./types";

/**
 * Create a stable key from a given value useful for caching or memoization.
 *
 * Object keys are sorted to maintain equality between objects with
 * the same keys but in different order.
 *
 * This function is
 * @example
 * ```typescript
 * import { createStableKeyOrThrow } from '@httpx/stable-hash';
 *
 * const params = {
 *   key8: 'a string',
 *   key1: 1,
 *   key3: true,
 *   key2: [3, 2, 1],
 *   key7: {
 *     key2: true,
 *     key1: new Date('2025-02-11T08:58:32.075Z'),
 *   },
 * };
 *
 * try {
 *  const key = createStableKeyOrThrow(params);
 *  // Will return a string containing
 *  // "{"key1":1,"key2":[1,2,3],"key3":true,"key7":{"key1":"2025-02-11T08:58:32.075Z","key2":true},"key8":"a string"}"
 * } catch (e) {
 *  // TypeError in case of an unserializable data type
 * }
 * ```
 */
export const createStableKeyOrThrow = <T extends SupportedDataTypesRW>(
  value: T,
  options?: CreateStableKeyOptions
): string => {
  const { sortArrayValues = true } = options ?? {};
  return JSON.stringify(
    value,
    function replacer(this: unknown, key, val: unknown) {
      // The values without equivalent in json are between brackets. A bracket is
      // added to the strings starting with one, so they can't have the same key.
      if (typeof val === "string") {
        return val.startsWith("[") ? `[${val}` : val;
      }
      if (typeof val === "boolean" || Number.isFinite(val)) {
        return val;
      }
      if (typeof val === "bigint") {
        return `[${val}n]`;
      }
      // JSON.stringify gives null for the invalid dates
      if (val === null && (this as Record<string, unknown>)[key] === null) {
        return val;
      }
      // undefined, NaN, Infinity and invalid dates
      if (val === undefined || val === null || typeof val === "number") {
        return `[${val}]`;
      }
      if (Array.isArray(val)) {
        return sortArrayValues ? sortArr<unknown>(val) : (val as unknown[]);
      }
      if (isPlainObject(val)) {
        return sortObjKeys(val);
      }
      throw new TypeError(`Unsupported data type: ${typeof val}`);
    }
  );
};
