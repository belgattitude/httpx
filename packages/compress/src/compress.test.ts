import { describe } from "vitest";

import type { SupportedCompressionAlgorithm } from "./compression-algorithm";
import { Compressor } from "./compressor";
import {
  type DecompressorOptions,
  getMaxOutputLength,
} from "./decompression-limit";
import { Decompressor } from "./decompressor";
import type { SupportedStringEncodings } from "./string-encodings";

const compressionAlgorithms = [
  ["gzip"],
  ["deflate"],
] as const satisfies SupportedCompressionAlgorithm[][];

const encodingAlgorithms = [
  ["base64"],
  ["base64_urlsafe"],
] as const satisfies SupportedStringEncodings[][];

describe.each(compressionAlgorithms)(
  'Tests with algorithm "%s"',
  (algorithm) => {
    const longString = `😊-abcdef-éàù-012345/?=`.repeat(1000);
    const longStringSize = longString.length;

    it("enforces the expanded byte limit for binary and encoded input", async () => {
      const bytes = new TextEncoder().encode(longString).byteLength;
      const compressor = new Compressor(algorithm);
      const binary = await compressor.toUint8Array(longString);
      const encoded = await compressor.toEncodedString(longString);
      const tooSmall = new Decompressor(algorithm, {
        maxOutputLength: bytes - 1,
      });

      await expect(tooSmall.fromUint8Array(binary)).rejects.toThrow(
        /Decompressed output exceeds/
      );
      await expect(tooSmall.fromEncodedString(encoded)).rejects.toThrow(
        /Decompressed output exceeds/
      );
      await expect(
        new Decompressor(algorithm, {
          maxOutputLength: bytes,
        }).fromEncodedString(encoded)
      ).resolves.toBe(longString);
      await expect(
        new Decompressor(algorithm, {
          maxOutputLength: false,
        }).fromEncodedString(encoded)
      ).resolves.toBe(longString);
    });

    describe.each(encodingAlgorithms)(
      'Compress & Decompress string with encoding "%s"',
      (encoding) => {
        describe("Compressor.toEncodedString", () => {
          it("should compress the long string by at least 15 times", async () => {
            const comp = new Compressor(algorithm);
            const compressed = await comp.toEncodedString(longString, {
              encoding,
            });

            expect(compressed.length).toBeGreaterThan(50);
            expect(compressed.length).toBeLessThan(longStringSize / 15);
          });
        });

        describe("Decompressor.fromEncodedString", () => {
          it("should decompress a compressed string", async () => {
            const comp = new Compressor(algorithm);
            const compressed = await comp.toEncodedString(longString, {
              encoding,
            });
            const decomp = new Decompressor(algorithm);
            const decompressed = await decomp.fromEncodedString(compressed);

            expect(decompressed).toStrictEqual(longString);
          });
        });
      }
    );
  }
);

describe("Decompressor options", () => {
  it.each([
    [undefined, 209_715_200],
    [{}, 209_715_200],
    [{ maxOutputLength: 10 }, 10],
    [{ maxOutputLength: false }, Infinity],
    [{ maxOutputLength: Infinity }, Infinity],
  ] satisfies [DecompressorOptions | undefined, number][])(
    "resolves the output limit of %j to %s",
    (options, expected) => {
      expect(getMaxOutputLength(options)).toBe(expected);
    }
  );

  it("decompresses inputs larger than a slice", async () => {
    // random bytes don't compress: the input is more than 3 slices
    const data = new Uint8Array(200_000);
    for (let i = 0; i < data.length; i += 50_000) {
      crypto.getRandomValues(data.subarray(i, i + 50_000));
    }
    const compressed = await new Compressor("gzip").toUint8Array(data);

    expect(compressed.byteLength).toBeGreaterThan(196_608);
    await expect(
      new Decompressor("gzip").fromUint8Array(compressed)
    ).resolves.toStrictEqual(data);
  });

  it.each([0, -1, Number.NaN, "abc" as unknown as number])(
    "rejects an invalid output limit (%s)",
    (maxOutputLength) => {
      expect(() => new Decompressor("gzip", { maxOutputLength })).toThrow(
        RangeError
      );
    }
  );
});
