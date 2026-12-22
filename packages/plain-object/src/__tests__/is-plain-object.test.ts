import isPlainObj from "is-plain-obj";
import { isPlainObject as reduxIsPlainObject } from "redux";
import * as z from "zod";

import { isPlainObject } from "../is-plain-object";
import { immerIsPlainObject } from "./comparison/immer-is-plain-object";

const isNodeLike = "process" in globalThis;
const isBrowserLike = "window" in globalThis;
const isCloudflareWorker = "caches" in globalThis;
const isBun = isNodeLike && "Bun" in globalThis;
const _isDenoRuntime = "Deno" in globalThis;

const zodIsPlainObject = z.util.isPlainObject;

describe("isPlainObject", () => {
  const str = "key";
  function fnWithProto(x: number) {
    // @ts-expect-error for the sake of testing
    this.x = x;
  }
  function ObjectConstructor() {}
  ObjectConstructor.prototype.constructor = Object;

  type Expectations<T extends boolean> = [
    value: unknown,
    T,
    compat?: { zodExpects?: T extends true ? false : true },
  ][];

  const validPlainObjects = [
    [{}, true],
    [Object.create(null), true],
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    [Object.create(Object.create(null)), true],
    [new Object({ key: new Date() }), true],
    [{ 1: "integer_key" }, true],
    [{ name: "string_key" }, true],
    [{ [str]: "dynamic_string_key" }, true],
    [{ [Symbol("tag")]: "value" }, true],
    [{ children: [{ key: "deep-children" }], name: "deep-plain" }, true],
    [
      { children: [{ key: new Date() }], name: "deep-with-regular-object" },
      true,
    ],
    [{ constructor: { name: "Object2" } }, true],
    [JSON.parse("{}"), true],
    [new Proxy({}, {}), true],
    [new Proxy({}, { getPrototypeOf: () => Object.prototype }), true],
    [new Proxy({ key: "proxied_key" }, {}), true],
    [
      {
        *[Symbol.iterator]() {
          yield 1;
        },
      },
      true,
    ],
    [
      {
        [Symbol.toStringTag]: "string-tagged",
      },
      true,
    ],
  ] as const satisfies Expectations<true>;

  const invalidPlainObjects = [
    ["hello", false],
    [false, false],
    [undefined, false],
    [null, false],
    [10, false],
    [[], false],
    [Number.NaN, false],
    // functions and objects
    [() => "cool", false],
    [new (class Cls {})(), false],
    [new Intl.Locale("en"), false],
    [new (class extends Object {})(), false],
    [fnWithProto, false],
    // Symbols
    [Symbol("cool"), false],
    // Built-in classes
    [new Date(), false],
    [new Map(), false],
    [new Error(), false],
    [new Set(), false],
    [new Request("http://localhost"), false],
    [new Promise(() => {}), false],
    [Promise.resolve({}), false],
    [new Uint8Array([1, 2, 3]), false],
    [
      Object.create({}),
      false,
      {
        zodExpects: true, // bug in zod ?
      },
    ],
    [
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      Object.create(Object.create({})),
      false,
      {
        zodExpects: true, // bug in zod ?
      },
    ],
    [/(\d+)/, false],
    // eslint-disable-next-line prefer-regex-literals
    [new RegExp("/d+/"), false],
    [/d+/, false],
    // Template literals
    [`cool`, false],
    [String.raw`rawtemplate`, false],
    [
      // @ts-expect-error to allow testing crafted object
      new ObjectConstructor(),
      false,
      {
        zodExpects: true, // bug in zod ? or different approach
      },
    ],
    [
      new Proxy(new Date(), {
        get(target, _prop, _receiver) {
          return target;
        },
      }),
      false,
      {
        zodExpects: true, // bug in zod ? or different approach
      },
    ],
  ] as const satisfies Expectations<false>;

  const cases = [
    ...validPlainObjects,
    ...invalidPlainObjects,
  ] as Expectations<boolean>;

  it.each(cases)('when "%s" is given, should return %s', (v, expected) => {
    expect(isPlainObject(v)).toStrictEqual(expected);
  });

  it.skipIf(!isNodeLike)(
    "should return false when node Buffer is given",
    () => {
      expect(isPlainObject(Buffer.from("123123"))).toBe(false);
    }
  );

  describe("structuredClone", () => {
    it("should return true for a plain object passed to structuredClone", () => {
      const cloned = structuredClone({
        name: "plain",
        nested: { list: [1, 2, 3], date: new Date() },
      });

      expect(isPlainObject(cloned)).toBe(true);
      expect(isPlainObject(cloned.nested)).toBe(true);
    });

    it("should return true for a null-prototype object passed to structuredClone", () => {
      const cloned = structuredClone(Object.create(null) as object);

      expect(isPlainObject(cloned)).toBe(true);
    });

    it("should return true for a class instance passed to structuredClone", () => {
      class Foo {
        x = 1;
      }
      // structuredClone drops the prototype: the clone is a plain object
      const cloned = structuredClone(new Foo());

      expect(isPlainObject(cloned)).toBe(true);
    });

    it("should return false for non-plain values passed to structuredClone", () => {
      expect(isPlainObject(structuredClone(new Date()))).toBe(false);
      expect(isPlainObject(structuredClone(new Map()))).toBe(false);
      expect(isPlainObject(structuredClone([1, 2]))).toBe(false);
    });
  });

  describe("postMessage", () => {
    const receive = async (value: unknown): Promise<unknown> => {
      const { port1, port2 } = new MessageChannel();
      // oxlint-disable-next-line promise/avoid-new
      const received = new Promise<unknown>((resolve) => {
        port2.addEventListener(
          "message",
          (e) => {
            resolve(e.data);
          },
          { once: true }
        );
        port2.start();
      });
      port1.postMessage(value);
      const data = await received;
      port1.close();
      port2.close();
      return data;
    };

    it("should return true for a plain object received through postMessage", async () => {
      const data = (await receive({
        name: "plain",
        nested: { list: [1, 2, 3] },
      })) as { nested: unknown };

      expect(isPlainObject(data)).toBe(true);
      expect(isPlainObject(data.nested)).toBe(true);
    });

    it("should return true for a class instance received through postMessage (prototype is dropped)", async () => {
      class Foo {
        x = 1;
      }

      expect(isPlainObject(await receive(new Foo()))).toBe(true);
    });

    it("should return false for non-plain values received through postMessage", async () => {
      expect(isPlainObject(await receive(new Date()))).toBe(false);
      expect(isPlainObject(await receive(new Map()))).toBe(false);
      expect(isPlainObject(await receive([1, 2]))).toBe(false);
    });
  });

  describe("Allowed edge cases for static built-ins", () => {
    const javascriptStaticBuiltIn = [
      // Static built-in classes
      // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON
      [JSON, true],
      [Math, true],
      [Atomics, true],
      [Reflect, true],
    ] as const;

    it.each(javascriptStaticBuiltIn)(
      "should return true for static built-in classes",
      (buildInCls) => {
        // @ts-expect-error static built-in classes are rejected at typecheck
        expect(isPlainObject(buildInCls)).toBe(true);
      }
    );

    describe("globalThis edge case", () => {
      it.skipIf(!isBun)("BUN: should return true for globalThis", () => {
        expect(isPlainObject(globalThis)).toBe(true);
      });

      it.skipIf(isBun)("Not Bun: should return false for globalThis", () => {
        expect(isPlainObject(globalThis)).toBe(false);
      });
    });

    describe.skipIf(isBrowserLike)("process.env edge case", () => {
      it.skipIf(isCloudflareWorker || isBun)(
        "NodeJS, Deno and edge: should return false for process.env",
        () => {
          expect(isPlainObject(process.env)).toBe(false);
        }
      );

      it.skipIf(!(isCloudflareWorker || isBun))(
        "CLOUDFLARE or Bun: should return true for process.env",
        () => {
          expect(isPlainObject(process.env)).toBe(true);
        }
      );
    });
  });

  describe.skipIf(isCloudflareWorker)(
    "Compatibility with other libraries",
    () => {
      describe.skip("Compatibility with is-plain-obj", () => {
        it.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected) => {
            expect(isPlainObject(v)).toBe(isPlainObj(v));
          }
        );
      });

      describe("Compatibility with zod.util.isPlainObject", () => {
        it.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected, compatFlags) => {
            const { zodExpects } = compatFlags ?? {};

            expect(zodIsPlainObject(v)).toBe(zodExpects ?? isPlainObject(v));
          }
        );
      });

      describe.skip("Compatibility with es-toolkit/is-plain-object", async () => {
        const esToolkitIsPlainObject = await import("es-toolkit").then(
          (mod) => mod.isPlainObject
        );

        it.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected) => {
            expect(isPlainObject(v)).toBe(esToolkitIsPlainObject(v as object));
          }
        );
      });

      describe("Compatibility with redux/isPlainObject", () => {
        it.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected) => {
            expect(reduxIsPlainObject(v)).toBe(isPlainObject(v));
          }
        );

        it.skipIf(!isNodeLike)(
          "should support cross-realms - node:runInNewContext",
          async () => {
            const createSandbox = () => {
              return {
                basicRecord: null,
                objectNull: null,
                objectRecord: null,
                date: null,
              };
            };

            const runInNewContext = await import("node:vm").then(
              (mod) => mod.runInNewContext
            );

            expect(reduxIsPlainObject(runInNewContext("({})"))).toBe(true);

            const sandbox = createSandbox();
            runInNewContext("basicRecord = {}", sandbox);
            runInNewContext("objectNull = Object.create(null)", sandbox);
            runInNewContext("objectRecord = Object.create({})", sandbox);
            runInNewContext("date = new Date()", sandbox);

            expect(isPlainObject(sandbox.basicRecord)).toBe(true);
            expect(isPlainObject(sandbox.objectNull)).toBe(true);
            expect(isPlainObject(sandbox.objectRecord)).toBe(false);
            expect(isPlainObject(sandbox.date)).toBe(false);
          }
        );
      });

      describe("Compatibility with immer/isPlainObject", () => {
        it.skip.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected) => {
            expect(immerIsPlainObject(v)).toBe(isPlainObject(v));
          }
        );

        it.skipIf(!isNodeLike)(
          "should support cross-realms - node:runInNewContext",
          async () => {
            const runInNewContext = await import("node:vm").then(
              (mod) => mod.runInNewContext
            );

            expect(immerIsPlainObject(runInNewContext("({})"))).toBe(true);

            const sandbox = { fromAnotherRealm: false };
            runInNewContext("fromAnotherRealm = {}", sandbox);

            expect(isPlainObject(sandbox.fromAnotherRealm)).toBe(true);
          }
        );
      });

      describe.skip("Compatibility with jonschlinkert/is-plain-object", async () => {
        const jonschlinkertIsPlainObject = await import("is-plain-object").then(
          (mod) => mod.isPlainObject
        );

        it.each(cases)(
          'compat when "%s" is given, should return %s',
          (v, _expected) => {
            expect(isPlainObject(v)).toBe(jonschlinkertIsPlainObject(v));
          }
        );
      });
    }
  );
});

describe.skipIf(!isNodeLike || isCloudflareWorker)(
  "Support node:vm.runInNewContext",
  () => {
    test("should support vm", async () => {
      const runInNewContext = await import("node:vm").then(
        (mod) => mod.runInNewContext
      );

      expect(isPlainObject(runInNewContext("({})"))).toBe(true);
      expect(isPlainObject(runInNewContext("(false)"))).toBe(false);
      expect(isPlainObject(runInNewContext("(new Date())"))).toBe(false);
    });
  }
);
