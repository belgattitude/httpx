import { createStableKeyOrThrow } from "./create-stable-key-or-throw";

describe("different values", () => {
  const values: unknown[] = [
    undefined,
    null,
    Number.NaN,
    Infinity,
    -Infinity,
    new Date("invalid"),
    0,
    1,
    1n,
    -1n,
    true,
    "",
    "1",
    "null",
    "[null]",
    "[undefined]",
    "[[undefined]",
    "[[[undefined]",
    "[1n]",
    "[-1n]",
    "[NaN]",
    "[Infinity]",
    "[-Infinity]",
    "[",
    "[[",
    "[]",
    [],
    {},
  ];

  it.each([
    ["a value", (value: unknown) => value],
    [
      "an object",
      (value: unknown) => {
        return { value };
      },
    ],
    ["an array", (value: unknown) => ["a", value]],
  ])("should have different keys: %s", (_name, wrap) => {
    for (const sortArrayValues of [true, false]) {
      const keys = values.map((value) =>
        createStableKeyOrThrow(wrap(value) as unknown[], { sortArrayValues })
      );

      expect(new Set(keys).size).toBe(values.length);
    }
  });

  it("should differ from an object without the key", () => {
    expect(createStableKeyOrThrow({ a: 1, b: undefined })).not.toBe(
      createStableKeyOrThrow({ a: 1 })
    );
  });

  it("should keep the __proto__ key", () => {
    const value = JSON.parse('{"b":1,"__proto__":{"admin":true}}') as Record<
      string,
      unknown
    >;

    expect(createStableKeyOrThrow(value)).toBe(
      '{"__proto__":{"admin":true},"b":1}'
    );
  });

  it("should not sort arrays with undefined", () => {
    expect(createStableKeyOrThrow([undefined, true])).toBe(
      '["[undefined]",true]'
    );
    expect(createStableKeyOrThrow([true, undefined])).toBe(
      '[true,"[undefined]"]'
    );
  });
});
