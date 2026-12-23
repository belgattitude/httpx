export const sortObjKeys = <T extends object>(object: T): T => {
  // oxlint-disable-next-line unicorn/no-array-sort -- Object.keys() returns a fresh array, toSorted() is ES2023 (dist targets es2022)
  const sortedKeys = Object.keys(object).sort() as unknown as [keyof T];
  const sorted = {} as T;
  for (const key of sortedKeys) {
    if (key === "__proto__") {
      // An assignment would change the prototype rather than adding the key
      Object.defineProperty(sorted, key, {
        enumerable: true,
        value: object[key],
      });
    } else {
      sorted[key] = object[key];
    }
  }
  return sorted;
};
