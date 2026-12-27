describe("createWeakEtag module initialization", () => {
  it("should defer random namespace creation until the first ETag", async () => {
    let inRequest = false;
    const getRandomValues = vi.fn<(values: Uint32Array) => Uint32Array>(
      (values) => {
        if (!inRequest) {
          throw new Error(
            "Randomness is unavailable during module initialization"
          );
        }
        return values.fill(1);
      }
    );

    vi.stubGlobal("crypto", { getRandomValues });
    try {
      const { createWeakEtag } = await import("./http-utils");

      expect(getRandomValues).not.toHaveBeenCalled();

      inRequest = true;

      expect(createWeakEtag("key", {})).toMatch(/^W\//);
      expect(createWeakEtag("other-key", {})).toMatch(/^W\//);
      expect(getRandomValues).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
