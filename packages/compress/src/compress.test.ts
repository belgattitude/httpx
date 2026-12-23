import { describe } from "vitest";

import type { SupportedCompressionAlgorithm } from "./compression-algorithm";
import { Compressor } from "./compressor";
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
  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2_147_483_648])(
    "rejects an invalid output limit (%s)",
    (maxOutputLength) => {
      expect(() => new Decompressor("gzip", { maxOutputLength })).toThrow(
        RangeError
      );
    }
  );
});
