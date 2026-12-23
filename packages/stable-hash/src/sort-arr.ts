const supportedTypes = new Set(["string", "number", "bigint"]);

const collator = new Intl.Collator("en", {
  numeric: false,
  sensitivity: "base",
});

/**
 * Will sort an array if its values are sortable and of the same type,
 * otherwise will return the original array untouched
 */
export const sortArr = <T>(arr: T[]): T[] => {
  const type = typeof arr[0];
  const sortable = [...arr];
  if (
    !supportedTypes.has(type) ||
    sortable.some((value) => typeof value !== type)
  ) {
    return arr;
  }
  // sort in ascending order
  // oxlint-disable-next-line unicorn/no-array-sort -- already a copy, toSorted() is ES2023 (dist targets es2022)
  return sortable.sort((a, b) => {
    if (type === "string") {
      return collator.compare(a as string, b as string);
    }
    if (a < b) {
      return -1;
    }
    return a > b ? 1 : 0;
  });
};
