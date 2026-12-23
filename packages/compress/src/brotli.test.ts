import {
  BrotliCompressor,
  BrotliDecompressor,
  isBrotliSupported,
} from "./brotli";
import { loadNodeZlib } from "./codec-utils";

const supported = await isBrotliSupported();
const zlib = await loadNodeZlib();
const nativeSupported = typeof zlib?.brotliDecompress === "function";

describe("brotli", () => {
  it("isBrotliSupported returns a boolean", () => {
    expect(supported).toBeTypeOf("boolean");
  });

  describe.skipIf(!nativeSupported)("node:zlib fallback", () => {
    it("limits output in the node:zlib fallback", async () => {
      const input = new Uint8Array(32_768);
      const bin = await new BrotliCompressor().toUint8Array(input);
      vi.stubGlobal("DecompressionStream", undefined);
      try {
        await expect(
          new BrotliDecompressor({
            maxOutputLength: input.byteLength - 1,
          }).fromUint8Array(bin)
        ).rejects.toMatchObject({ code: "ERR_BUFFER_TOO_LARGE" });
        await expect(
          new BrotliDecompressor({
            maxOutputLength: input.byteLength,
          }).fromUint8Array(bin)
        ).resolves.toStrictEqual(input);
        await expect(
          new BrotliDecompressor({ maxOutputLength: false }).fromUint8Array(bin)
        ).resolves.toStrictEqual(input);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe.skipIf(!supported)("when supported", () => {
    const longString = `😊-abcdef-éàù-012345/?=`.repeat(1000);

    it("limits output with the runtime's preferred backend", async () => {
      const input = new Uint8Array(32_768);
      const bin = await new BrotliCompressor().toUint8Array(input);

      await expect(
        new BrotliDecompressor({
          maxOutputLength: input.byteLength - 1,
        }).fromUint8Array(bin)
      ).rejects.toThrow(/Decompressed output exceeds|larger than/);
      await expect(
        new BrotliDecompressor({ maxOutputLength: false }).fromUint8Array(bin)
      ).resolves.toStrictEqual(input);
    });

    it.each(["base64", "base64_urlsafe"] as const)(
      "roundtrips strings with %s",
      async (encoding) => {
        const compressed = await new BrotliCompressor().toEncodedString(
          longString,
          { encoding }
        );

        expect(compressed.length).toBeLessThan(longString.length / 15);
        await expect(
          new BrotliDecompressor().fromEncodedString(compressed, { encoding })
        ).resolves.toBe(longString);
      }
    );

    it("roundtrips Uint8Array", async () => {
      const input = new TextEncoder().encode(longString);
      const bin = await new BrotliCompressor().toUint8Array(input);

      await expect(
        new BrotliDecompressor().fromUint8Array(bin)
      ).resolves.toStrictEqual(input);
    });

    it("rejects invalid data", async () => {
      await expect(
        new BrotliDecompressor().fromUint8Array(new Uint8Array([1, 2, 3, 4]))
      ).rejects.toBeInstanceOf(Error);
    });

    it("rejects unsupported encodings", async () => {
      await expect(
        new BrotliCompressor().toEncodedString("a", {
          encoding: "hex" as never,
        })
      ).rejects.toThrow(/Unsupported string encoding/);
    });

    describe("quality option", () => {
      // deterministic pseudo random words, compresses ~3x like real text
      // (a periodic synthetic text is not monotonic across qualities in node)
      const words = [
        "lorem",
        "ipsum",
        "dolor",
        "sit",
        "amet",
        "the",
        "quick",
        "brown",
        "fox",
        "😊",
        "éàù",
        "café",
        "文字",
      ];
      const text = (() => {
        let state = 42;
        const random = () => {
          state = (state * 16_807) % 2_147_483_647;
          return (state - 1) / 2_147_483_646;
        };
        const parts: string[] = [];
        for (let i = 0; i < 5000; i++) {
          parts.push(
            `${words[Math.floor(random() * words.length)]} ${random() < 0.3 ? Math.floor(random() * 1e6) : ""}`
          );
        }
        return parts.join(" ");
      })();
      const textBytes = new TextEncoder().encode(text);

      // Quality 11 is slow (a loaded CI runner can take seconds on big input),
      // so the text is kept small and the references are computed only once.
      let maxQualityOutput: Uint8Array;
      let minQualityOutput: Uint8Array;

      beforeAll(async () => {
        maxQualityOutput = await new BrotliCompressor({
          quality: 11,
        }).toUint8Array(text);
        minQualityOutput = await new BrotliCompressor({
          quality: 0,
        }).toUint8Array(text);
      }, 30_000);

      it("roundtrips and compresses more at a higher quality", async () => {
        const low = await new BrotliCompressor({ quality: 1 }).toUint8Array(
          text
        );

        expect(maxQualityOutput.length).toBeLessThan(low.length);
        await expect(
          new BrotliDecompressor().fromUint8Array(maxQualityOutput)
        ).resolves.toStrictEqual(textBytes);
      });

      it("works with toEncodedString", async () => {
        const compressed = await new BrotliCompressor({
          quality: 5,
        }).toEncodedString(text);

        await expect(
          new BrotliDecompressor().fromEncodedString(compressed)
        ).resolves.toBe(text);
      });

      it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws a TypeError for non-integer quality %s",
        (quality) => {
          expect(() => new BrotliCompressor({ quality })).toThrow(
            /Invalid brotli quality/
          );
        }
      );

      it.each([12, 1000, 2_147_483_648, 4_294_967_296])(
        "clamps quality %s to the max quality (no 32-bit wrapping)",
        async (quality) => {
          const compressed = await new BrotliCompressor({
            quality,
          }).toUint8Array(text);

          expect(compressed).toStrictEqual(maxQualityOutput);
        }
      );

      it.each([-1, -2_147_483_649, -4_294_967_296])(
        "clamps quality %s to the min quality",
        async (quality) => {
          const compressed = await new BrotliCompressor({
            quality,
          }).toUint8Array(text);

          expect(compressed).toStrictEqual(minQualityOutput);
        }
      );
    });
  });
});
