import { loadNodeZlib } from "./codec-utils";
import { isZstdSupported, ZstdCompressor, ZstdDecompressor } from "./zstd";

const supported = await isZstdSupported();
const zlib = await loadNodeZlib();
const nativeSupported = typeof zlib?.zstdDecompress === "function";

describe("zstd", () => {
  it("isZstdSupported returns a boolean", () => {
    expect(supported).toBeTypeOf("boolean");
  });

  describe.skipIf(!nativeSupported)("node:zlib fallback", () => {
    it("limits output in the node:zlib fallback", async () => {
      const input = new Uint8Array(32_768);
      const bin = await new ZstdCompressor().toUint8Array(input);
      vi.stubGlobal("DecompressionStream", undefined);
      try {
        await expect(
          new ZstdDecompressor({
            maxOutputLength: input.byteLength - 1,
          }).fromUint8Array(bin)
        ).rejects.toMatchObject({ code: "ERR_BUFFER_TOO_LARGE" });
        await expect(
          new ZstdDecompressor({
            maxOutputLength: input.byteLength,
          }).fromUint8Array(bin)
        ).resolves.toStrictEqual(input);
        await expect(
          new ZstdDecompressor({ maxOutputLength: false }).fromUint8Array(bin)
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
      const bin = await new ZstdCompressor().toUint8Array(input);

      await expect(
        new ZstdDecompressor({
          maxOutputLength: input.byteLength - 1,
        }).fromUint8Array(bin)
      ).rejects.toThrow(/Decompressed output exceeds|larger than/);
      await expect(
        new ZstdDecompressor({ maxOutputLength: false }).fromUint8Array(bin)
      ).resolves.toStrictEqual(input);
    });

    it.each(["base64", "base64_urlsafe"] as const)(
      "roundtrips strings with %s",
      async (encoding) => {
        const compressed = await new ZstdCompressor().toEncodedString(
          longString,
          { encoding }
        );

        expect(compressed.length).toBeLessThan(longString.length / 15);
        await expect(
          new ZstdDecompressor().fromEncodedString(compressed, { encoding })
        ).resolves.toBe(longString);
      }
    );

    it("roundtrips Uint8Array and emits the zstd magic number", async () => {
      const input = new TextEncoder().encode(longString);
      const bin = await new ZstdCompressor().toUint8Array(input);

      expect(bin.slice(0, 4)).toStrictEqual(
        new Uint8Array([0x28, 0xb5, 0x2f, 0xfd])
      );
      await expect(
        new ZstdDecompressor().fromUint8Array(bin)
      ).resolves.toStrictEqual(input);
    });

    describe("level option", () => {
      // pseudo random but compressible text, so levels give different sizes
      const text = Array.from(
        { length: 10_000 },
        (_, i) => `w${(i * 7919) % 1013} ${i % 97}`
      ).join(" ");

      // Compressed once, the max level is slow
      let max: Uint8Array;
      let min: Uint8Array;

      beforeAll(async () => {
        max = await new ZstdCompressor({ level: 22 }).toUint8Array(text);
        min = await new ZstdCompressor({ level: -131_072 }).toUint8Array(text);
      });

      it("roundtrips with a level and compresses more at a higher level", async () => {
        const low = await new ZstdCompressor({ level: 1 }).toUint8Array(text);
        const high = await new ZstdCompressor({ level: 19 }).toUint8Array(text);

        expect(high.length).toBeLessThan(low.length);
        await expect(
          new ZstdDecompressor().fromUint8Array(high)
        ).resolves.toStrictEqual(new TextEncoder().encode(text));
      });

      it("works with toEncodedString", async () => {
        const compressed = await new ZstdCompressor({
          level: 5,
        }).toEncodedString(text);

        await expect(
          new ZstdDecompressor().fromEncodedString(compressed)
        ).resolves.toBe(text);
      });

      it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws a TypeError for non-integer level %s",
        (level) => {
          expect(() => new ZstdCompressor({ level })).toThrow(
            /Invalid zstd level/
          );
        }
      );

      it("gives the input size to zstd, to not allocate for a huge input", () => {
        // Frame header descriptor: size of the content size field, single segment
        // oxlint-disable-next-line no-bitwise -- flags
        expect(max[4]! & 0b1110_0000).not.toBe(0);
      });

      it("compresses an empty input", async () => {
        const compressed = await new ZstdCompressor({ level: 22 }).toUint8Array(
          ""
        );

        await expect(
          new ZstdDecompressor().fromUint8Array(compressed)
        ).resolves.toHaveLength(0);
      });

      it.each([1000, 2_147_483_647, 2_147_483_648, 4_294_967_296])(
        "clamps level %s to the max level (no 32-bit wrapping)",
        async (level) => {
          expect(max.length).toBeLessThan(min.length);

          const compressed = await new ZstdCompressor({
            level,
          }).toUint8Array(text);

          expect(compressed).toStrictEqual(max);
        }
      );

      it.each([-131_073, -2_147_483_649, -4_294_967_296])(
        "clamps level %s to the min level",
        async (level) => {
          const compressed = await new ZstdCompressor({
            level,
          }).toUint8Array(text);

          expect(compressed).toStrictEqual(min);
        }
      );

      it("treats level 0 as the zstd default level (3)", async () => {
        const def = await new ZstdCompressor({ level: 3 }).toUint8Array(text);
        const zero = await new ZstdCompressor({ level: 0 }).toUint8Array(text);

        expect(zero).toStrictEqual(def);
      });
    });

    it("rejects invalid data", async () => {
      await expect(
        new ZstdDecompressor().fromUint8Array(new Uint8Array([1, 2, 3]))
      ).rejects.toThrow(/./);
    });

    it("rejects unsupported encodings", async () => {
      await expect(
        new ZstdCompressor().toEncodedString("a", {
          encoding: "hex" as never,
        })
      ).rejects.toThrow(/Unsupported string encoding/);
    });
  });
});
