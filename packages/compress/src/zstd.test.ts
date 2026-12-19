import { isZstdSupported, ZstdCompressor, ZstdDecompressor } from "./zstd";

const supported = await isZstdSupported();

describe("zstd", () => {
  it("isZstdSupported returns a boolean", () => {
    expect(supported).toBeTypeOf("boolean");
  });

  describe.skipIf(!supported)("when supported", () => {
    const longString = `😊-abcdef-éàù-012345/?=`.repeat(1000);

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
        { length: 30_000 },
        (_, i) => `w${(i * 7919) % 1013} ${i % 97}`
      ).join(" ");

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

      it("clamps an out-of-range level", async () => {
        const compressed = await new ZstdCompressor({
          level: 1000,
        }).toUint8Array(text);
        await expect(
          new ZstdDecompressor().fromUint8Array(compressed)
        ).resolves.toStrictEqual(new TextEncoder().encode(text));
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
