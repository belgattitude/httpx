import { describe, expect, it } from "vitest";

import {
  createMd5Hasher,
  md5FromChunks,
} from "../src/ecmascript/md5-chunks-ecmascript";
import { md5 } from "../src/ecmascript/md5-ecmascript";
import { createResumableMd5Hasher } from "../src/ecmascript/md5-hasher-ecmascript";

const encoder = new TextEncoder();

/** Deterministic pseudo random generator (Park-Miller) */
const createRandom = (seed: number) => {
  let state = seed;
  return (): number => {
    state = (state * 16_807) % 2_147_483_647;
    return state / 2_147_483_647;
  };
};

/** Split bytes at random positions */
const split = (bytes: Uint8Array, random: () => number): Uint8Array[] => {
  const chunks: Uint8Array[] = [];
  let pos = 0;
  while (pos < bytes.length) {
    const size = Math.floor(random() * 150);
    chunks.push(bytes.subarray(pos, pos + size));
    pos += size;
  }
  return chunks;
};

// Lengths around the 64-byte block and the 56-byte padding limits
const texts = [
  ...[0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 127, 128, 129, 1000].map((n) =>
    "a".repeat(n)
  ),
  "Hello: 🌍🚀✨🦄".repeat(20),
  "日本語テスト Привет мир".repeat(50),
];

describe("createMd5Hasher (ecmascript)", () => {
  it("should give the same hash as md5() for any split", () => {
    const random = createRandom(42);
    for (const text of texts) {
      const bytes = encoder.encode(text);
      for (let round = 0; round < 5; round++) {
        const hasher = createMd5Hasher();
        for (const chunk of split(bytes, random)) {
          hasher.update(chunk);
        }

        expect(hasher.digest()).toBe(md5(text));
      }
    }
  });

  it("should return the known hashes", () => {
    expect(createMd5Hasher().digest()).toBe("d41d8cd98f00b204e9800998ecf8427e");
    expect(
      createMd5Hasher()
        .update(new Uint8Array([1, 2]))
        .update(new Uint8Array([3]))
        .digest()
    ).toBe("5289df737df57326fcdd22597afb1fac");
  });

  it("should keep hashing after a digest", () => {
    const hasher = createMd5Hasher().update(encoder.encode("hello"));

    expect(hasher.digest()).toBe(md5("hello"));
    expect(hasher.digest()).toBe(md5("hello"));

    hasher.update(encoder.encode(" world"));

    expect(hasher.digest()).toBe(md5("hello world"));
  });

  it("should throw when the input is not a Uint8Array", () => {
    const hasher = createMd5Hasher();
    // @ts-expect-error to test the runtime check

    expect(() => hasher.update("hello")).toThrow(TypeError);
  });
});

describe("createResumableMd5Hasher", () => {
  it("should resume from any exported state", () => {
    const random = createRandom(7);
    for (const text of texts) {
      const chunks = split(encoder.encode(text), random);
      let hasher = createResumableMd5Hasher();
      for (const chunk of chunks) {
        hasher.update(chunk);
        // also survives a JSON round trip
        const json = JSON.stringify([...hasher.exportState()]);
        hasher = createResumableMd5Hasher(
          Uint8Array.from(JSON.parse(json) as number[])
        );
      }

      expect(hasher.digest()).toBe(md5(text));
    }
  });

  it("should export 24 bytes plus the pending ones", () => {
    const hasher = createResumableMd5Hasher();

    expect(hasher.exportState()).toHaveLength(24);

    hasher.update(new Uint8Array(70));

    expect(hasher.exportState()).toHaveLength(24 + 6);
  });

  it("should reject invalid states", () => {
    const valid = createResumableMd5Hasher()
      .update(new Uint8Array(10))
      .exportState();
    const invalid = [
      new Uint8Array(0),
      new Uint8Array(23),
      valid.subarray(0, -1),
      Uint8Array.from([...valid, 0]),
    ];
    for (const state of invalid) {
      expect(() => createResumableMd5Hasher(state)).toThrow(
        "Invalid md5 state"
      );
    }

    // @ts-expect-error to test the runtime check
    expect(() => createResumableMd5Hasher([1, 2])).toThrow(TypeError);
  });
});

describe("md5FromChunks (ecmascript)", () => {
  const text = "Hello: 🌍🚀✨🦄".repeat(30);
  const chunks = split(encoder.encode(text), createRandom(1));

  it("should hash an array", async () => {
    await expect(md5FromChunks(chunks)).resolves.toBe(md5(text));
  });

  it("should hash an async generator", async () => {
    async function* generate() {
      for (const chunk of chunks) {
        await Promise.resolve();
        yield chunk;
      }
    }

    await expect(md5FromChunks(generate())).resolves.toBe(md5(text));
  });

  it("should hash a ReadableStream", async () => {
    const stream = new Blob([encoder.encode(text)]).stream();

    await expect(md5FromChunks(stream)).resolves.toBe(md5(text));
  });

  it("should hash a ReadableStream without async iterator (safari)", async () => {
    const stream = new Blob([encoder.encode(text)]).stream();
    const reader = { getReader: () => stream.getReader() };

    await expect(
      md5FromChunks(reader as unknown as ReadableStream<Uint8Array>)
    ).resolves.toBe(md5(text));
  });
});

describe("md5FromChunks with a ReadableStream without async iterator", () => {
  /** A stream, read through a Safari-like object without async iterator */
  const createSource = (chunks: unknown[], close = true) => {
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
    } as unknown as ReadableStream<Uint8Array>;
    return { cancelled, source, stream };
  };

  it("should release the reader lock", async () => {
    const { source, stream } = createSource([encoder.encode("hello")]);

    await expect(md5FromChunks(source)).resolves.toBe(md5("hello"));
    expect(stream.locked).toBe(false);
  });

  it("should cancel the stream and keep the error of an invalid chunk", async () => {
    const { cancelled, source, stream } = createSource(
      [encoder.encode("hello"), "not bytes", encoder.encode("world")],
      false
    );

    await expect(md5FromChunks(source)).rejects.toThrow(
      "Expected a Uint8Array"
    );
    expect(cancelled).toHaveLength(1);
    expect(cancelled[0]).toBeInstanceOf(TypeError);
    expect(stream.locked).toBe(false);
  });

  it("should reject a string source with a clear error", async () => {
    await expect(
      md5FromChunks("hello" as unknown as Uint8Array[])
    ).rejects.toThrow("Expected a Uint8Array");
  });
});
