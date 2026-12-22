import { DevalueSerializer } from "../devalue";

describe("DevalueSerializer", () => {
  it("round-trips typed array views with a shared backing buffer", () => {
    const serializer = new DevalueSerializer();
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const data = { bytes, view: bytes.subarray(1, 3) };

    const decoded = serializer.deserialize<typeof data>(
      serializer.serialize(data)
    );

    expect(decoded).toStrictEqual(data);
    expect(decoded.view.byteOffset).toBe(1);
    expect(decoded.view.buffer).toBe(decoded.bytes.buffer);
  });
});
