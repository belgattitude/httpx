/**
 * Whether Uint8Array.fromBase64 / toBase64 are available (node 25+, bun,
 * deno, chrome 140+, firefox 133+, safari 18.2+).
 */
export const hasNativeBase64 = (): boolean =>
  typeof Uint8Array.fromBase64 === "function" &&
  typeof Uint8Array.prototype.toBase64 === "function";
