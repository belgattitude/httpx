import {
  createChunkDecoder,
  createChunkEncoder,
  decodeChunks,
  encodeChunks,
} from "../src/base64/base64.chunks";
import { Base64Purejs } from "../src/base64/base64.purejs";
import type {
  Base64DecodeOptions,
  Base64EncodeOptions,
} from "../src/base64/base64.types";
import {
  base64DecodeChunks,
  base64EncodeChunks,
  createBase64ChunkDecoder,
  createBase64ChunkEncoder,
} from "../src/index";
import * as IndexDefault from "../src/index";
import * as IndexBrowser from "../src/index.browser";
import * as IndexDefaultEntry from "../src/index.default";
import * as IndexNode20 from "../src/index.node20";
import * as IndexUint8 from "../src/index.uint8";
import { isUint8ArrayBase64Supported, testRealms } from "./test-realms";

// Seeded, reproducible pseudo random numbers (Park-Miller, exact in doubles)
const createRandom = (seed: number) => {
  let state = seed;
  return (max: number): number => {
    state = (state * 16_807) % 2_147_483_647;
    return Math.floor((state / 2_147_483_647) * max);
  };
};

/** Split an array or a string at random positions, empty parts included */
const split = <T extends Uint8Array | string>(
  input: T,
  random: (max: number) => number
): T[] => {
  const parts: T[] = [];
  let pos = 0;
  while (pos < input.length) {
    const size = random(8);
    parts.push(input.slice(pos, pos + size) as T);
    pos += size;
  }
  return parts;
};

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

const concat = (parts: Uint8Array[]): Uint8Array => {
  const output = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
};

/** The value, or "error" when it throws */
const outcome = (fn: () => string): string => {
  try {
    return fn();
  } catch {
    return "error";
  }
};

const encodeOptions: Base64EncodeOptions[] = [
  {},
  { alphabet: "base64url" },
  { omitPadding: true },
  { alphabet: "base64url", omitPadding: true },
];

const decodeOptions: Base64DecodeOptions[] = [
  {},
  { alphabet: "base64" },
  { alphabet: "base64url" },
  { lastChunkHandling: "strict" },
  { lastChunkHandling: "stop-before-partial" },
];

const random = createRandom(42);
const byteInputs = Array.from({ length: 300 }, (_, i) =>
  Uint8Array.from({ length: i % 40 }, () => random(256))
);

// Valid base64 and corrupted variants: whitespace, misplaced padding,
// invalid characters, mixed alphabets, missing padding...
const noise = [" ", "\n", "=", "==", "$", "é", "Ł", "-", "_", "+", "/"];
const textInputs = byteInputs.flatMap((bytes) => {
  const valid = Base64Purejs.fromUint8Array(bytes);
  const at = random(valid.length + 1);
  const mutated =
    valid.slice(0, at) +
    noise[random(noise.length)]! +
    valid.slice(at + random(2));
  return [valid, valid.replace(/[=]+$/, ""), mutated];
});

describe.each(testRealms)("chunked base64 with %s", (_name, base64) => {
  describe("createChunkEncoder", () => {
    it.each(encodeOptions)(
      "should match fromUint8Array for any split (%o)",
      (options) => {
        for (const bytes of byteInputs) {
          const encoder = createChunkEncoder(base64, options);
          let output = "";
          for (const part of split(bytes, random)) {
            output += encoder.update(part);
          }
          output += encoder.end();

          expect(output).toBe(base64.fromUint8Array(bytes, options));
        }
      }
    );

    it("should resume from any exported state", () => {
      for (const bytes of byteInputs) {
        let encoder = createChunkEncoder(base64);
        let output = "";
        for (const part of split(bytes, random)) {
          output += encoder.update(part);
          encoder = createChunkEncoder(base64, {
            state: encoder.exportState(),
          });
        }
        output += encoder.end();

        expect(output).toBe(base64.fromUint8Array(bytes));
      }
    });

    it("should be reusable after end()", () => {
      const encoder = createChunkEncoder(base64);
      encoder.update(new Uint8Array([1]));

      expect(encoder.end()).toBe("AQ==");
      expect(encoder.exportState()).toHaveLength(0);
      expect(encoder.update(new Uint8Array([1, 2, 3]))).toBe("AQID");
      expect(encoder.end()).toBe("");
    });
  });

  describe("createChunkDecoder", () => {
    it.each(decodeOptions)(
      "should match toUint8Array for any split, errors included (%o)",
      (options) => {
        for (const text of textInputs) {
          const expected = outcome(() =>
            toHex(base64.toUint8Array(text, options))
          );
          const actual = outcome(() => {
            const decoder = createChunkDecoder(base64, options);
            const parts = split(text, random).map((part) =>
              decoder.update(part)
            );
            return toHex(concat([...parts, decoder.end()]));
          });

          expect({ text, actual }).toStrictEqual({ text, actual: expected });
        }
      }
    );

    it("should resume from any exported state", () => {
      for (const text of textInputs) {
        const expected = outcome(() => toHex(base64.toUint8Array(text)));
        const actual = outcome(() => {
          let decoder = createChunkDecoder(base64);
          const parts: Uint8Array[] = [];
          for (const part of split(text, random)) {
            parts.push(decoder.update(part));
            decoder = createChunkDecoder(base64, {
              state: decoder.exportState(),
            });
          }
          return toHex(concat([...parts, decoder.end()]));
        });

        expect({ text, actual }).toStrictEqual({ text, actual: expected });
      }
    });

    it("should wait for end() to decode the padded group", () => {
      const decoder = createChunkDecoder(base64);

      expect(decoder.update("+/")).toHaveLength(0);
      expect(decoder.update("8=")).toHaveLength(0);
      expect(decoder.exportState()).toBe("+/8=");
      expect([...decoder.end()]).toStrictEqual([0xfb, 0xff]);
    });

    it("should throw on data after the padding", () => {
      const decoder = createChunkDecoder(base64);
      decoder.update("Zg==");

      expect(() => decoder.update("Zg")).toThrow(/Invalid Base64 input/);
    });
  });
});

describe("index exports", () => {
  const bytes = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);
  const text = Base64Purejs.fromUint8Array(bytes);

  it("createBase64ChunkEncoder and createBase64ChunkDecoder", () => {
    const encoder = createBase64ChunkEncoder({ alphabet: "base64url" });
    const encoded = encoder.update(bytes) + encoder.end();

    expect(encoded).toBe(
      Base64Purejs.fromUint8Array(bytes, { alphabet: "base64url" })
    );

    const decoder = createBase64ChunkDecoder();

    expect([...concat([decoder.update(encoded), decoder.end()])]).toStrictEqual(
      [...bytes]
    );
  });

  it("base64EncodeChunks with an array, a generator and a ReadableStream", async () => {
    async function* generate() {
      for (const part of split(bytes, random)) {
        await Promise.resolve();
        yield part;
      }
    }
    const stream = new Blob([bytes]).stream();

    await expect(base64EncodeChunks(split(bytes, random))).resolves.toBe(text);
    await expect(base64EncodeChunks(generate())).resolves.toBe(text);
    await expect(base64EncodeChunks(stream)).resolves.toBe(text);
  });

  it("base64DecodeChunks with a ReadableStream of text", async () => {
    const stream = new Blob([text])
      .stream()
      .pipeThrough(new TextDecoderStream());
    const decoded = await base64DecodeChunks(stream);

    expect([...decoded]).toStrictEqual([...bytes]);
  });

  it("should read a ReadableStream without async iterator (safari)", async () => {
    const stream = new Blob([bytes]).stream();
    const source = { getReader: () => stream.getReader() };

    await expect(
      encodeChunks(
        Base64Purejs,
        source as unknown as ReadableStream<Uint8Array>
      )
    ).resolves.toBe(text);
    await expect(
      decodeChunks(Base64Purejs, ["Zg", "=="])
    ).resolves.toStrictEqual(new Uint8Array([0x66]));
  });

  it("should validate the inputs and states", () => {
    // @ts-expect-error to test the runtime check
    expect(() => createBase64ChunkEncoder().update("abc")).toThrow(TypeError);
    // @ts-expect-error to test the runtime check
    expect(() => createBase64ChunkDecoder().update([1])).toThrow(TypeError);
    expect(() =>
      createBase64ChunkEncoder({ state: new Uint8Array(3) })
    ).toThrow(TypeError);
    expect(() => createBase64ChunkDecoder({ state: "Zm9vY" })).toThrow(
      TypeError
    );
  });
});

const isCloudflare =
  typeof navigator !== "undefined" &&
  navigator.userAgent === "Cloudflare-Workers";
const isNode =
  typeof process !== "undefined" &&
  typeof process.versions?.node === "string" &&
  !isCloudflare;

describe.runIf(typeof globalThis.Buffer === "function")(
  "chunk encoder with a reused Buffer",
  () => {
    test("should copy the pending bytes", async () => {
      const buffer = Buffer.from([1]);
      async function* generate() {
        yield buffer;
        await Promise.resolve();
        // Buffer.slice() returns a view: a kept view would now see 2
        buffer[0] = 2;
        yield buffer;
      }

      await expect(base64EncodeChunks(generate())).resolves.toBe("AQI=");
    });
  }
);

describe.runIf(isNode)(
  "chunk encoder with a Uint8Array from another realm",
  () => {
    test("should accept it, as input and as state", async () => {
      const { runInNewContext } = await import("node:vm");
      const foreign = runInNewContext(
        "new Uint8Array([1, 2, 3, 4])"
      ) as Uint8Array;
      const state = runInNewContext("new Uint8Array([1])") as Uint8Array;

      expect(foreign instanceof Uint8Array).toBe(false);

      const encoder = createBase64ChunkEncoder();

      expect(encoder.update(foreign) + encoder.end()).toBe("AQIDBA==");
      expect(createBase64ChunkEncoder({ state }).end()).toBe("AQ==");
    });
  }
);

describe("chunk encoder inputs", () => {
  it("should reject other typed arrays and views", () => {
    const encoder = createBase64ChunkEncoder();
    for (const input of [
      new Int8Array(3),
      new Uint8ClampedArray(3),
      new DataView(new ArrayBuffer(3)),
      { [Symbol.toStringTag]: "Uint8Array", length: 3 },
    ]) {
      // @ts-expect-error to test the runtime check
      expect(() => encoder.update(input)).toThrow(TypeError);
    }
  });
});

const entries: [string, typeof IndexDefault][] = [
  ["index", IndexDefault],
  ["index.browser", IndexBrowser],
  ["index.default", IndexDefaultEntry],
  ...(typeof globalThis.Buffer === "function"
    ? [["index.node20", IndexNode20] as [string, typeof IndexDefault]]
    : []),
  ...(isUint8ArrayBase64Supported
    ? [["index.uint8", IndexUint8] as [string, typeof IndexDefault]]
    : []),
];

describe.each(entries)("chunk functions exported by %s", (_name, entry) => {
  const bytes = Uint8Array.from({ length: 100 }, (_, i) => i);
  const text = Base64Purejs.fromUint8Array(bytes);

  it("should encode and decode", async () => {
    const encoder = entry.createBase64ChunkEncoder();
    const decoder = entry.createBase64ChunkDecoder();

    expect(encoder.update(bytes) + encoder.end()).toBe(text);
    expect([...concat([decoder.update(text), decoder.end()])]).toStrictEqual([
      ...bytes,
    ]);
    await expect(entry.base64EncodeChunks([bytes])).resolves.toBe(text);
    await expect(entry.base64DecodeChunks([text])).resolves.toStrictEqual(
      bytes
    );
  });
});

describe("chunk sources", () => {
  /** A stream, read through a Safari-like object without async iterator */
  const createSource = <T>(chunks: unknown[], close = true) => {
    const cancelled: unknown[] = [];
    const stream = new ReadableStream({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(chunk);
        }
        if (close) {
          controller.close();
        }
      },
      cancel(reason) {
        cancelled.push(reason);
      },
    });
    const source = {
      getReader: () => stream.getReader(),
    } as unknown as ReadableStream<T>;
    return { cancelled, source, stream };
  };

  it("a string is an iterable of characters", async () => {
    await expect(base64DecodeChunks("Zg==")).resolves.toStrictEqual(
      new Uint8Array([0x66])
    );
  });

  it("the reader lock is released", async () => {
    const { source, stream } = createSource<string>(["Zg", "=="]);

    await expect(base64DecodeChunks(source)).resolves.toStrictEqual(
      new Uint8Array([0x66])
    );
    expect(stream.locked).toBe(false);
  });

  it("an invalid chunk cancels the stream, with the original error", async () => {
    const { cancelled, source, stream } = createSource<Uint8Array>(
      [
        new Uint8Array([1]),
        "not bytes",
        // left open: workerd doesn't cancel a closed stream, even with queued chunks
        new Uint8Array([2]),
      ],
      false
    );

    await expect(base64EncodeChunks(source)).rejects.toThrow(
      "Expected a Uint8Array"
    );
    expect(cancelled).toHaveLength(1);
    expect(cancelled[0]).toBeInstanceOf(TypeError);
    expect(stream.locked).toBe(false);
  });
});
