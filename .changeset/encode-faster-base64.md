---
"@httpx/encode": minor
---

Faster base64 decoding and encoding, same api, options and validation rules.

- Node: decoding no longer scans the input with a regexp when no alphabet is specified, `Buffer` validates it through the decoded length (1.5x-2x faster on node 22-24, up to 1.8x on small inputs with node 25+). base64url encoding is native on node 22-24 (up to 2x).
- Native `Uint8Array.fromBase64` (node 25+, bun, deno, browsers): base64url input is no longer rewritten to the standard alphabet before decoding (up to 1.5x faster).
- Pure js (browsers without the native api): single pass decoder with inline validation (1.5x-3x faster) and an encoder writing 2 characters at a time (1.2x-1.4x faster).
- Browsers without the native api now use the pure js decoder, faster than the previous `atob()` based one.
- `Base64Atob` (`@httpx/encode/base64/base64.atob`) is deprecated, use `Base64` or `Base64Purejs` (faster on every runtime). It will be removed in the next major version.
