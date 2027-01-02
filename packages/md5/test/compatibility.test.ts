import { createHash, randomBytes } from "node:crypto";

import { md5 as npmHashWasmMd5 } from "hash-wasm";
import SparkMd5 from "spark-md5";

import { createMd5Hasher as createMd5HasherEcma } from "../src/ecmascript/md5-chunks-ecmascript.ts";
import { md5 as md5Ecma } from "../src/ecmascript/md5-ecmascript.ts";
import { createResumableMd5Hasher } from "../src/ecmascript/md5-hasher-ecmascript.ts";
import {
  createMd5Hasher as createMd5HasherNode,
  md5FromChunks as md5FromChunksNode,
} from "../src/nodejs/md5-chunks-nodejs.ts";
import { md5 as md5Node } from "../src/nodejs/md5-nodejs.ts";

describe("md5 (ecmascript) string and bytes paths compared to node:crypto", () => {
  // short ascii strings are hashed as is, others are encoded to bytes
  const units = ["a", "é", "世", "🌍", "\uD800", "\uDFFF", "a\uD83D"];
  const lengths = [0, 1, 55, 56, 63, 64, 65, 66, 127, 128, 129, 1000, 5000];

  it.each(units)("with %j repeated", (unit) => {
    for (const length of lengths) {
      const text = unit.repeat(length);

      expect(md5Ecma(text)).toBe(md5Node(text));
    }
  });

  it("with ascii and a non-ascii character at any position", () => {
    // 63 + 1: every string stays in the short string path (<= 64)
    const ascii = "x".repeat(63);
    for (let pos = 0; pos <= ascii.length; pos++) {
      const text = `${ascii.slice(0, pos)}é${ascii.slice(pos)}`;

      expect(md5Ecma(text)).toBe(md5Node(text));
      expect(md5Ecma(ascii.slice(0, pos))).toBe(md5Node(ascii.slice(0, pos)));
    }
  });
});

describe("md5 hashers compared to node:crypto", () => {
  // random bytes, including invalid utf-8, around the block sizes (<= 64k for
  // getRandomValues in cloudflare workers)
  const inputs = [0, 1, 55, 56, 63, 64, 65, 200, 4096, 65_003].map((n) =>
    randomBytes(n)
  );
  const hashers = {
    ecmascript: createMd5HasherEcma,
    nodejs: createMd5HasherNode,
    resumable: () => createResumableMd5Hasher(),
  };

  it.each(Object.entries(hashers))("%s hasher", (_name, create) => {
    for (const bytes of inputs) {
      const expected = createHash("md5").update(bytes).digest("hex");
      for (const chunkSize of [1, 7, 64, 1000]) {
        const hasher = create();
        for (let pos = 0; pos < bytes.length; pos += chunkSize) {
          hasher.update(bytes.subarray(pos, pos + chunkSize));
        }

        expect(hasher.digest()).toBe(expected);
      }
    }
  });

  it("nodejs hasher should keep hashing after a digest", () => {
    const hasher = createMd5HasherNode().update(Buffer.from("hello"));

    expect(hasher.digest()).toBe(md5Node("hello"));

    hasher.update(Buffer.from(" world"));

    expect(hasher.digest()).toBe(md5Node("hello world"));
    // @ts-expect-error to test the runtime check
    expect(() => hasher.update("hello")).toThrow(TypeError);
  });

  it("nodejs md5FromChunks", async () => {
    const bytes = randomBytes(10_000);

    await expect(
      md5FromChunksNode([bytes.subarray(0, 333), bytes.subarray(333)])
    ).resolves.toBe(createHash("md5").update(bytes).digest("hex"));
  });
});

const isCloudflare =
  typeof navigator !== "undefined" &&
  navigator.userAgent === "Cloudflare-Workers";

describe("compatibility with other libraries", () => {
  // Some cases, ascii, utf-8, utf-16, emojis
  const md5Seeds = [
    "", // empty string
    "123456", // number only
    "1. hello", // ascii
    "2. Hello 世界",
    "3. Привет мир",
    "4. Émojis: 🌍🚀✨🦄",
    "5. 한국어",
  ].map((text) => {
    return {
      text,
      md5_rfc1321: md5Node(text),
    };
  });

  describe("npm:spark-md5", () => {
    it.each(md5Seeds)(
      "sparkM5 md5 hash with %s",
      ({ text, md5_rfc1321: md5 }) => {
        // const sparkMd5 = new SparkMd5();
        expect(SparkMd5.hash(text)).toBe(md5);
      }
    );
  });

  describe("httpx/md5 - rfc1321 pure js", () => {
    it.each(md5Seeds)(
      "ecmascript md5 hash with %s",
      ({ text, md5_rfc1321: md5 }) => {
        expect(md5Ecma(text)).toBe(md5);
      }
    );
  });

  describe("httpx/md5 - rfc1321 native nodejs", () => {
    it.each(md5Seeds)(
      "native nodejs md5 hash with %s",
      ({ text, md5_rfc1321: md5 }) => {
        expect(md5Node(text)).toBe(md5);
      }
    );
  });

  // hash-wasm doesn't work on cloudflare
  describe.skipIf(isCloudflare)("npm:hash-wasm", () => {
    it.each(md5Seeds)(
      "hash-wasm md5 hash with %s",
      async ({ text, md5_rfc1321: md5 }) => {
        // const sparkMd5 = new SparkMd5();
        await expect(npmHashWasmMd5(text)).resolves.toBe(md5);
      }
    );
  });
});

describe.skipIf(isCloudflare)(
  "md5 hashers with a Uint8Array from another realm",
  () => {
    test("should accept it, and reject other typed arrays", async () => {
      const { runInNewContext } = await import("node:vm");
      const foreign = runInNewContext(
        "new Uint8Array([1, 2, 3])"
      ) as Uint8Array;
      const expected = createHash("md5")
        .update(Buffer.from([1, 2, 3]))
        .digest("hex");

      expect(foreign instanceof Uint8Array).toBe(false);

      for (const create of [
        createMd5HasherEcma,
        createMd5HasherNode,
        createResumableMd5Hasher,
      ]) {
        expect(create().update(foreign).digest()).toBe(expected);
        // @ts-expect-error to test the runtime check
        expect(() => create().update(new Int8Array(3))).toThrow(TypeError);
        expect(() =>
          // @ts-expect-error to test the runtime check
          create().update(new DataView(new ArrayBuffer(3)))
        ).toThrow(TypeError);
      }

      const state = createResumableMd5Hasher().update(foreign).exportState();
      const foreignState = runInNewContext(
        `new Uint8Array([${state.join(",")}])`
      ) as Uint8Array;

      expect(createResumableMd5Hasher(foreignState).digest()).toBe(expected);
    });
  }
);
