# @httpx/exception

## 4.3.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 47.5 kB | 28.1 kB | -41%   |
  | Download         | 40.2 kB | 34.4 kB | -14%   |
  
  The code is the same, and the size of your bundles doesn't change.

## 4.3.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: Node.js 22.15.0 and browsers that run ES2023.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.14.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -287 B over all the measured imports:
  
  | Import | Before | After | Change |
  | --- | --- | --- | --- |
  | ESM (import everything *) | 1747 B | 1718 B | -29 B |
  | ESM (only HttpException exception) | 439 B | 435 B | -4 B |
  | ESM (only HttpClientException exception) | 454 B | 447 B | -7 B |
  | ESM (only HttpNotFound exception) | 491 B | 483 B | -8 B |
  | ESM (2 client exceptions: HttpNotFound + HttpRequestTimeout) | 504 B | 500 B | -4 B |
  | ESM (6 client exceptions: NotFound + RequestTimeout + HttpConflict...) | 563 B | 558 B | -5 B |
  | ESM (1 client and 1 server exception) | 525 B | 521 B | -4 B |
  | ESM (only isHttpException) | 483 B | 488 B | +5 B |
  | ESM (only createHttpException) | 1141 B | 1120 B | -21 B |
  | ESM (createHttpException + isHttpException) | 1178 B | 1158 B | -20 B |
  | ESM (createHttpException + isHttpException + isHttpClientException ) | 1185 B | 1164 B | -21 B |
  | ESM serializer ({ toJson }) | 1048 B | 1014 B | -34 B |
  | ESM serializer ({ fromJson }) | 1679 B | 1663 B | -16 B |
  | ESM all serializer ({ fromJson, toJson, convertToSerializable, createFromSerializable }) | 2101 B | 2075 B | -26 B |
  | ESM clone ({ cloneWithErrors }) | 2306 B | 2264 B | -42 B |
  | ESM all clone ({ cloneWithErrors, postMessageWithErrors, reviveMessageData }) | 2337 B | 2293 B | -44 B |
  | ESM experimental ({ tryOrFail }) | 1257 B | 1250 B | -7 B |

## 4.2.3

### Patch Changes

- [#3089](https://github.com/belgattitude/httpx/pull/3089) [`33a9101`](https://github.com/belgattitude/httpx/commit/33a9101ad5657224395481ba659db99e3729865e) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix the serializer examples in the README: the deserialized exception is a new instance of the same class, not the same object.

## 4.2.2

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts

## 4.2.1

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change

## 4.2.0

### Minor Changes

- [#2969](https://github.com/belgattitude/httpx/pull/2969) [`a532016`](https://github.com/belgattitude/httpx/commit/a53201605a3befe4ea63e367a200d3715421b12f) Thanks [@belgattitude](https://github.com/belgattitude)! - Add the `@httpx/exception/clone` entry point: `cloneWithErrors`, `postMessageWithErrors` and `reviveMessageData` to keep `HttpException` (and native errors) classes through `structuredClone` and `postMessage`.
  
  `structuredClone` only keeps `name`, `message`, `stack` and `cause` of an `Error`: the prototype, `statusCode` and other fields are lost, so `instanceof` fails. When the value is an `Error` the helpers go through the serializer, any other value keeps the native behavior. Errors nested in other values are not inspected.
  
  ```typescript
  import {
    cloneWithErrors,
    postMessageWithErrors,
    reviveMessageData,
  } from "@httpx/exception/clone";
  
  const cloned = cloneWithErrors(new HttpNotFound());
  cloned instanceof HttpNotFound; // 👈 true
  
  const { port1, port2 } = new MessageChannel();
  port2.onmessage = (event) => {
    reviveMessageData(event) instanceof HttpNotFound; // 👈 true
  };
  postMessageWithErrors(port1, new HttpNotFound());
  ```
  
  Causes that are not errors (ie: `{ code: "ECONNRESET" }`) are kept, as with native `structuredClone`, and objects shaped like the internal envelope are returned untouched.

- [#2969](https://github.com/belgattitude/httpx/pull/2969) [`a532016`](https://github.com/belgattitude/httpx/commit/a53201605a3befe4ea63e367a200d3715421b12f) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `AggregateError` support to the serializer (`convertToSerializable`, `createFromSerializable`, `toJson`, `fromJson`): its `errors` and `cause` are preserved. Elements of `errors` that are not errors are serialized as an `Error` carrying their message.

## 4.1.0

### Minor Changes

- [#2848](https://github.com/belgattitude/httpx/pull/2848) [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21) Thanks [@belgattitude](https://github.com/belgattitude)! - ESM only (drop CJS).
  
  CommonJS code can still load it with `require()` on node >= 22.12 (see [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require)), bun and bundlers. The package already requires node >= 22.14.
  
  **Packaging changes**
  
  - Dist files are now `.js` / `.d.ts` (were `.mjs` / `.cjs`, `.d.ts` / `.d.cts`), only reachable through the `exports` map.
  - The `main`, `module`, `types` and `typesVersions` fields are removed: typescript projects still using `moduleResolution: "node"` (node10) can't resolve `@httpx/exception/serializer` and `@httpx/exception/experimental` types anymore, use `"bundler"`, `"node16"` or `"nodenext"`.
  - Runtimes without `require(esm)` support (ie: jest in CJS mode) must use a dynamic `import()`.
  
  Exceptions keep the same `Symbol.for("@httpx/exception-v4")` brand: `instanceof` and the typeguards still recognize exceptions created by a 4.0.0 copy, and the other way around.

- [#2848](https://github.com/belgattitude/httpx/pull/2848) [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21) Thanks [@belgattitude](https://github.com/belgattitude)! - Lighter bundles and faster construction.
  
  The class hierarchy has been reworked: the `HttpException` constructor now does all the work once (default message, params, brand), concrete exceptions are reduced to their status and name. Constructing an exception doesn't allocate a throwaway `Error` anymore to detect `cause` support.
  
  | Import (webpack, brotli) |  4.0.0 |  4.1.0 |    Δ |
  | ------------------------ | -----: | -----: | ---: |
  | `HttpNotFound`           |  644 B |  516 B | -20% |
  | `HttpException`          |  572 B |  470 B | -18% |
  | `isHttpException`        |  606 B |  508 B | -16% |
  | `createHttpException`    | 1697 B | 1167 B | -31% |
  | everything               | 2217 B | 1773 B | -20% |
  | `toJson`                 | 1171 B | 1037 B | -11% |
  | `fromJson`               | 2261 B | 1673 B | -26% |
  | `tryOrFail`              | 1824 B | 1286 B | -29% |
  
  - `toJson` / `convertToSerializable` don't bundle `HttpUnprocessableEntity` anymore.
  - Tree-shaking of unused exception classes is now checked on CI for rolldown (vite, tsdown...) and webpack.
  
  **Behavior changes**
  
  - `cause` is now set through the native `Error` option: like with native errors it is not an enumerable own property anymore (ie: absent from `Object.keys()` and spreads), the same applies to `SerializerError`.
  - Exception instances don't have an own `cause: undefined` property anymore when no cause is given.

### Patch Changes

- [#2848](https://github.com/belgattitude/httpx/pull/2848) [`d726f51`](https://github.com/belgattitude/httpx/commit/d726f5102b84f1bb960d81a6eeb88f265800bc21) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix subclassing, `URIError` deserialization and `HttpUnprocessableEntity` string messages.
  
  - Extending an exception in userland now keeps the subclass prototype (methods and `instanceof` were lost):
  
    ```typescript
    class MyNotFound extends HttpNotFound {
      hint() {
        return "check the url";
      }
    }
    const e = new MyNotFound();
    e instanceof MyNotFound; // 👉 true (was false)
    e.hint(); // 👉 "check the url" (was a TypeError)
    ```
  
  - `fromJson(toJson(new URIError()))` now returns a `URIError` (was a plain `Error`).
  - `new HttpUnprocessableEntity("Invalid form")` now keeps the message (was replaced by the default "Unprocessable entity").

## 4.0.0

### Major Changes

- [#2836](https://github.com/belgattitude/httpx/pull/2836) [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae) Thanks [@belgattitude](https://github.com/belgattitude)! - Harden deserialization and typeguards, require node >= 22.14.
  
  See the [UPGRADE.md](https://github.com/belgattitude/httpx/blob/main/packages/exception/UPGRADE.md) for details.
  
  **Breaking changes**
  
  - Requires node >= 22.14 (node 20 has reached end-of-life), dist files target `node22` / `es2022`.
  - `isHttpException`, `isHttpClientException` and `isHttpServerException` now require a numeric `statusCode`, even when `checkStatusCode` is `false` (ie: `new HttpException("404")` is not an http exception anymore).
  - `fromJson` never throws: unexpected payloads (ie: `null`, a number, an unknown `__type`, an invalid `cause`) now return a `SerializerError` instead of throwing a `TypeError` or an `Error`.
  - `createFromSerializable` throws a `SerializerError` (instead of an `Error` or a `TypeError`) on unexpected payloads.
  - Nested error causes deeper than 10 levels are dropped when (de-)serializing (prevents stack overflows on crafted payloads or cyclic causes).
  
  **Fixes**
  
  - Unserializing an error named after an inherited object key (ie: `constructor`, `toString`, `__proto__`) now falls back to `Error` (was returning a `String` object or throwing a `TypeError`).

### Minor Changes

- [#2836](https://github.com/belgattitude/httpx/pull/2836) [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae) Thanks [@belgattitude](https://github.com/belgattitude)! - Support `instanceof` across multiple copies of the same major version (ie: esm + cjs builds loaded side by side, duplicated installs).
  
  Exceptions are now branded with a global `Symbol.for("@httpx/exception-v{major}")` symbol (non-enumerable, not serialized) and `HttpException[Symbol.hasInstance]` falls back to it when the regular prototype check fails. Typeguards (`isHttpException`, `isHttpClientException`, `isHttpServerException`), the serializer and `tryOrFail` benefit from it.
  
  ```typescript
  import { HttpNotFound, isHttpException } from "@httpx/exception";
  const { HttpNotFound: CjsHttpNotFound } = require("@httpx/exception");
  
  const e = new CjsHttpNotFound();
  e instanceof HttpNotFound; // 👉 true (was false)
  isHttpException(e); // 👉 true (was false)
  ```
  
  Exceptions from a different major version are intentionally not recognized. Bundle size increases by ~170b (compressed).

### Patch Changes

- [#2836](https://github.com/belgattitude/httpx/pull/2836) [`1a4c058`](https://github.com/belgattitude/httpx/commit/1a4c0580bfc5f4eaf7fe65f8dcfda8e279702fae) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove official support for the Vercel edge-runtime.
  
  It is still expected to work, but compatibility is not enforced on CI anymore (`test-unit-edge` removed).

## 3.2.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23

## 3.2.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

## 3.1.12

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

## 3.1.11

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

## 3.1.10

### Patch Changes

- [#2706](https://github.com/belgattitude/httpx/pull/2706) [`b60879c`](https://github.com/belgattitude/httpx/commit/b60879c47ef0fae9cd59f692995655b7e86761f5) Thanks [@belgattitude](https://github.com/belgattitude)! - Relint codebase

## 3.1.9

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

## 3.1.8

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 3.1.7

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

## 3.1.6

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

## 3.1.5

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

## 3.1.4

### Patch Changes

- [`cc363ff`](https://github.com/belgattitude/httpx/commit/cc363ff36a48aece196423ee61f59a3c6cee48db) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, maintenance release to rebuild with latest esbuild.

## 3.1.3

### Patch Changes

- [#2463](https://github.com/belgattitude/httpx/pull/2463) [`1a75006`](https://github.com/belgattitude/httpx/commit/1a75006e9a544360299320ce84ca5ce5e68caf22) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.9 (no code change)

## 3.1.2

### Patch Changes

- [#2418](https://github.com/belgattitude/httpx/pull/2418) [`6915894`](https://github.com/belgattitude/httpx/commit/691589482047c4ffb48a3e66c5d4a18a15b4d0d2) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.28.8

## 3.1.1

### Patch Changes

- [#2391](https://github.com/belgattitude/httpx/pull/2391) [`d67652c`](https://github.com/belgattitude/httpx/commit/d67652c6bc1c5cee3ccc8ef6c3d70fcd3f9877c4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.25.6

## 3.1.0

### Minor Changes

- [#2371](https://github.com/belgattitude/httpx/pull/2371) [`8bc68fd`](https://github.com/belgattitude/httpx/commit/8bc68fd67eac8f1335ee61907562399818e23b3b) Thanks [@belgattitude](https://github.com/belgattitude)! - Drop node 18.x, require node 20.x, add node 24.x to CI

## 3.0.15

### Patch Changes

- [#2290](https://github.com/belgattitude/httpx/pull/2290) [`a795daa`](https://github.com/belgattitude/httpx/commit/a795daa611f33942410777ddf7f561cf5e122028) Thanks [@belgattitude](https://github.com/belgattitude)! - Update esbuild to 0.25.5

## 3.0.14

### Patch Changes

- [#2243](https://github.com/belgattitude/httpx/pull/2243) [`54a79d9`](https://github.com/belgattitude/httpx/commit/54a79d9c530da590f634011ece54e83755ca6d6a) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with tsup 8.5.0, includes a fix for cjs in certain usages

## 3.0.13

### Patch Changes

- [#2226](https://github.com/belgattitude/httpx/pull/2226) [`8548046`](https://github.com/belgattitude/httpx/commit/8548046e58bed76f2e54c709acf92817316783a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest tsup, esbuild 0.25.4

## 3.0.12

### Patch Changes

- [#1872](https://github.com/belgattitude/httpx/pull/1872) [`6b5c38e`](https://github.com/belgattitude/httpx/commit/6b5c38eda03d541c62a1cdf9ba298be5b75087e1) Thanks [@belgattitude](https://github.com/belgattitude)! - Updated browserslist baseline for 2025

  For most users there won't be any change.
  Still around 95% on [browserslist](https://browserslist.dev/?q=ZGVmYXVsdHMsIGNocm9tZSA%2BPSA5NiwgZmlyZWZveCA%2BPSAxMDUsIGVkZ2UgPj0gMTEzLCBzYWZhcmkgPj0gMTUsIGlvcyA%2BPSAxNSwgb3BlcmEgPj0gMTAzLCBub3QgZGVhZA%3D%3D).

  ```
  defaults
  chrome >= 96
  firefox >= 105
  edge >= 113
  safari >= 15
  ios >= 15
  opera >= 103
  not dead
  ```

## 3.0.11

### Patch Changes

- [#1546](https://github.com/belgattitude/httpx/pull/1546) [`bdf9e19`](https://github.com/belgattitude/httpx/commit/bdf9e19d11bc66b9b7279da8f292a889f0acbffa) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure CI tests on Clouflare workers and latest chrome (playwright)

## 3.0.10

### Patch Changes

- [#1418](https://github.com/belgattitude/httpx/pull/1418) [`366520a`](https://github.com/belgattitude/httpx/commit/366520abbc4c8161fc42bc241f73338d262d8045) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactor based on linter updates

## 3.0.9

### Patch Changes

- [#1375](https://github.com/belgattitude/httpx/pull/1375) [`36733f0`](https://github.com/belgattitude/httpx/commit/36733f06ef1278a362933c0c4c56e7d6ea9bceca) Thanks [@belgattitude](https://github.com/belgattitude)! - Support typescript "exactOptionalPropertyTypes". See [typescript blog](https://devblogs.microsoft.com/typescript/announcing-typescript-4-4/#exact-optional-property-types)

## 3.0.8

### Patch Changes

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add git url prefix in package.json

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove unecessary default condition from exports

- [#1369](https://github.com/belgattitude/httpx/pull/1369) [`b39a71c`](https://github.com/belgattitude/httpx/commit/b39a71c3e6e2b26003c4d496ab32e7f68af7d5e7) Thanks [@belgattitude](https://github.com/belgattitude)! - Add publint after arethetypeswrong checks

## 3.0.7

### Patch Changes

- [#1335](https://github.com/belgattitude/httpx/pull/1335) [`f6d0479`](https://github.com/belgattitude/httpx/commit/f6d04791f94b43db7335cf1665e60e57e2a89345) Thanks [@belgattitude](https://github.com/belgattitude)! - Minor internal fix to HttpUnprocessableEntity

## 3.0.6

### Patch Changes

- [#1154](https://github.com/belgattitude/httpx/pull/1154) [`6a52be7`](https://github.com/belgattitude/httpx/commit/6a52be772efd39c8270f26993d718b180d726539) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using esbuild 0.20.2

## 3.0.5

### Patch Changes

- [#990](https://github.com/belgattitude/httpx/pull/990) [`a006c93`](https://github.com/belgattitude/httpx/commit/a006c93fe9b34d09c642f68669028353b986b218) Thanks [@belgattitude](https://github.com/belgattitude)! - Minor refactors and readme updates

## 3.0.4

### Patch Changes

- [#971](https://github.com/belgattitude/httpx/pull/971) [`ab3767f`](https://github.com/belgattitude/httpx/commit/ab3767fb70810e6a9d36a6467c6acc2708008796) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix classname mangling

## 3.0.3

### Patch Changes

- [#916](https://github.com/belgattitude/httpx/pull/916) [`8ab0e1a`](https://github.com/belgattitude/httpx/commit/8ab0e1aa4d3fae9a897c89cd34c5cd386395c9ac) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix README documentation regarding helpers

## 3.0.2

### Patch Changes

- [`28687e1`](https://github.com/belgattitude/httpx/commit/28687e16e42019d3d9f7fb1d5d6180a87a2b3324) Thanks [@belgattitude](https://github.com/belgattitude)! - Release with npm provenance

## 3.0.1

### Patch Changes

- [#877](https://github.com/belgattitude/httpx/pull/877) [`e329bcd`](https://github.com/belgattitude/httpx/commit/e329bcd54a5daa4eafb8a9e95117eb2bc07cad1a) Thanks [@belgattitude](https://github.com/belgattitude)! - Add npm provenance to releases

## 3.0.0

### Major Changes

- [#873](https://github.com/belgattitude/httpx/pull/873) [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69) Thanks [@belgattitude](https://github.com/belgattitude)! - Stack traces won't be serialized anymore by default as they
  might contain sensitive information in production.

  For development or logging, it's possible to opt-in stack serialization selectively in
  `convertToSerializable`, `createFromSerializable`, `toJson` and `fromJson` functions thanks
  to the `SerializerParams.includeStack` param.

  ```typescript
  import { fromJson, toJson } from "@httpx/exception";

  const json = toJson(new HttpException(500), {
    includeStack: process.env.NODE_ENV === "development",
  });

  const e = fromJson(json, {
    includeStack: process.env.NODE_ENV === "development",
  });
  ```

- [#865](https://github.com/belgattitude/httpx/pull/865) [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove deprecated `errors` param from `HttpBadRequest`, use `issues` in `HttpUnprocessableEntity` instead

- [#865](https://github.com/belgattitude/httpx/pull/865) [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove deprecated `errors` params from `HttpUnprocessableEntity`, use `issues` instead

- [#865](https://github.com/belgattitude/httpx/pull/865) [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove deprecated type `HttpStatusCode`, use `HttpErrorStatusCode` instead.

- [#865](https://github.com/belgattitude/httpx/pull/865) [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove deprecated type `ValidationError`, use `HttpValidationIssue` instead.

### Minor Changes

- [#865](https://github.com/belgattitude/httpx/pull/865) [`a1b3c9f`](https://github.com/belgattitude/httpx/commit/a1b3c9f8dff302b1524c51dd7621f7774a807c14) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce typical usage bundle size to 400b-660b range

- [#873](https://github.com/belgattitude/httpx/pull/873) [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `SerializerParams.includeStack` to `toJson` and `fromJson` serialization functions.

- [#873](https://github.com/belgattitude/httpx/pull/873) [`62332de`](https://github.com/belgattitude/httpx/commit/62332deb1c9d1b66d6a366602d60df23eb62ea69) Thanks [@belgattitude](https://github.com/belgattitude)! - Add `SerializerParams.includeStack` to `convertToSerializable` and `createFromSerializable` serialization functions.

### Patch Changes

- [#870](https://github.com/belgattitude/httpx/pull/870) [`5ea92c1`](https://github.com/belgattitude/httpx/commit/5ea92c121c8eed646c3a75a432baf1c2eee1ce44) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix cause support in SerializerError on env that doesn't support Error.cause

- [#875](https://github.com/belgattitude/httpx/pull/875) [`b6e2941`](https://github.com/belgattitude/httpx/commit/b6e2941134fcc3de7cde6666067f202f8b6de408) Thanks [@belgattitude](https://github.com/belgattitude)! - Update to rollup 4.9.4

- [#869](https://github.com/belgattitude/httpx/pull/869) [`c65e11a`](https://github.com/belgattitude/httpx/commit/c65e11a310a704d5b22f7df8e6de866efd525d80) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix missing export of isObjectWithErrorStatusCode

## 2.6.4

### Patch Changes

- [#858](https://github.com/belgattitude/httpx/pull/858) [`76fd8dc`](https://github.com/belgattitude/httpx/commit/76fd8dc1500125534033845029144ddc091a74a7) Thanks [@belgattitude](https://github.com/belgattitude)! - Release with no changes

## 2.6.3

### Patch Changes

- [`b418b0b`](https://github.com/belgattitude/httpx/commit/b418b0b8dc914abe3dda3a9893bd0cba1db87560) Thanks [@belgattitude](https://github.com/belgattitude)! - Release unreleased patches

- [#854](https://github.com/belgattitude/httpx/pull/854) [`f01defc`](https://github.com/belgattitude/httpx/commit/f01defc16e0f539cb8bbadd95ef2ab25ea1c1601) Thanks [@belgattitude](https://github.com/belgattitude)! - Add doc for nested errors

## 2.6.2

### Patch Changes

- [#850](https://github.com/belgattitude/httpx/pull/850) [`e17f083`](https://github.com/belgattitude/httpx/commit/e17f0836c4759c0fec29b2beb0c5c46b55a045a4) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix potential cyclic imports

## 2.6.1

### Patch Changes

- [#834](https://github.com/belgattitude/httpx/pull/834) [`9d4dd98`](https://github.com/belgattitude/httpx/commit/9d4dd980ea57b99f4697191ac5b2d8d55adcb406) Thanks [@belgattitude](https://github.com/belgattitude)! - Add missing doc for nested errors

- [#832](https://github.com/belgattitude/httpx/pull/832) [`321957a`](https://github.com/belgattitude/httpx/commit/321957a9eced15ff132c2ab18789bc4bcde9ff95) Thanks [@belgattitude](https://github.com/belgattitude)! - esbuild updated to 0.19.11 to fix a potential typeScript-specific class transform edge case

## 2.6.0

### Minor Changes

- [#815](https://github.com/belgattitude/httpx/pull/815) [`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1) Thanks [@belgattitude](https://github.com/belgattitude)! - Deprecate the type `HttpStatusCode`, use `HttpErrorStatusCode` instead

  HttpErrorStatusCode is less ambiguous ad HttpStatusCode could be understood
  as HttpStatusCode could represent all http statuses. The type is exported
  but there's very few chances an regular user would be impacted.

- [#815](https://github.com/belgattitude/httpx/pull/815) [`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1) Thanks [@belgattitude](https://github.com/belgattitude)! - Add new types: HttpErrorStatusCode and HttpErrorStatusCodeOrNumber

  Improves the typescript experience by allowing typescript to suggest assigned
  status codes in `createException` and `HttpException`, `HttpClientException`,
  `HttpServerException` constructors. Arbitray numbers can still be used.

- [#815](https://github.com/belgattitude/httpx/pull/815) [`77cd15b`](https://github.com/belgattitude/httpx/commit/77cd15b89fb3d88f1f60babffdaf76e8fa516bf1) Thanks [@belgattitude](https://github.com/belgattitude)! - Add new typeguards: isErrorWithErrorStatusCode and isObjectWithErrorStatusCode

  Those typeguards can be used in specific circumstances when an originating
  error has a statusCode field which indicates by convention the preferred status
  to send.

  ```typescript
  import {
    isErrorWithErrorStatusCode,
    createHttpException,
  } from "@httpx/exception";

  try {
    throw new (class extends Error {
      statusCode = 400;
    })();
  } catch (e) {
    if (isErrorWithErrorStatusCode(e)) {
      throw createException(e.statusCode, "Something wrong happened");
    }
  }
  ```

  ```typescript
  const noSuchUser = {
    statusCode: 404,
  } satisfies ObjectWithStatusCode;

  class NoSuchItem extends DomainError implements ObjectWithStatusCode {
    statusCode: 404;
  }

  if (isObjectWithErrorStatusCode(noSuchUser)) {
    throw createException(e.statusCode, "Nothing");
  }
  ```

## 2.5.7

### Patch Changes

- [#788](https://github.com/belgattitude/httpx/pull/788) [`b004243`](https://github.com/belgattitude/httpx/commit/b004243a97cca2df472e97114cfdf1cbd03cb1a6) Thanks [@belgattitude](https://github.com/belgattitude)! - Add toc in readme

## 2.5.6

### Patch Changes

- [#787](https://github.com/belgattitude/httpx/pull/787) [`39ec1d5`](https://github.com/belgattitude/httpx/commit/39ec1d525d63db3d9e0400689e73f9c32eed91ed) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix README doc links

## 2.5.5

### Patch Changes

- [#781](https://github.com/belgattitude/httpx/pull/781) [`4e2b795`](https://github.com/belgattitude/httpx/commit/4e2b795a69914f22d01a5137ce38e9fb39e40ed7) Thanks [@belgattitude](https://github.com/belgattitude)! - Ensure compat for Chrome 96+, Firefox 90+, Edge 91+, Safari 15+ and Opera 77+

## 2.5.4

### Patch Changes

- [#778](https://github.com/belgattitude/httpx/pull/778) [`d76a2f9`](https://github.com/belgattitude/httpx/commit/d76a2f9692fcc1083ebdfff3342b91fa30179a6f) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce bundle size of createException (-20b)

## 2.5.3

### Patch Changes

- [#724](https://github.com/belgattitude/httpx/pull/724) [`8d02a2a`](https://github.com/belgattitude/httpx/commit/8d02a2a516aaf42ff5e002889938c6282c862b47) Thanks [@belgattitude](https://github.com/belgattitude)! - Optimize code thanks to eslint unicorn plugin

## 2.5.2

### Patch Changes

- [#719](https://github.com/belgattitude/httpx/pull/719) [`bae6ce0`](https://github.com/belgattitude/httpx/commit/bae6ce05a85822b0ec4658b679e82ce4efa9222f) Thanks [@belgattitude](https://github.com/belgattitude)! - Upgrade tsup to 7.3 and build with esbuild 0.19.3

## 2.5.1

### Patch Changes

- [#677](https://github.com/belgattitude/httpx/pull/677) [`92343d2`](https://github.com/belgattitude/httpx/commit/92343d2ef30678cfdb0edd29b8fc2a492b91ec58) Thanks [@belgattitude](https://github.com/belgattitude)! - Add tupleson tests and improve docs

## 2.5.0

### Minor Changes

- [#675](https://github.com/belgattitude/httpx/pull/675) [`a6a63e1`](https://github.com/belgattitude/httpx/commit/a6a63e174af87f04eaf105a6e45c2ef56fc64ade) Thanks [@belgattitude](https://github.com/belgattitude)! - Add support for HttpUnprocessableEntity.issues in serializer.

  ```typescript
  import { fromJson, toJson } from "@httpx/exception/serializer";

  const e422 = new HttpUnprocessableEntity({
    message: "Validation failed",
    issues: [
      {
        message: "Invalid address",
        path: ["addresses", 0, "line1"],
        code: "empty_string",
      },
    ],
  });

  const json = toJson(e422);
  const js = fromJson(json);

  expect((js as HttpUnprocessableEntity).issues).toStrictEqual(e422.issues);
  expect(js).toStrictEqual(e422);
  ```

### Patch Changes

- [#675](https://github.com/belgattitude/httpx/pull/675) [`a6a63e1`](https://github.com/belgattitude/httpx/commit/a6a63e174af87f04eaf105a6e45c2ef56fc64ade) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix createHttpException that wasn't allowing issues on HttpUnprocessableEntity

  ```typescript
  const e422 = createHttpException(422, {
    message: "Validation failed",
    issues: [
      {
        message: "Invalid address",
        path: ["addresses", 0, "line1"],
        code: "empty_string",
      },
    ],
  });
  ```

## 2.4.0

### Minor Changes

- [#672](https://github.com/belgattitude/httpx/pull/672) [`9d1d248`](https://github.com/belgattitude/httpx/commit/9d1d2484828906559f192ab337b645032c257518) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce bundle size by using class names rather than strings

  Importing all exceptions (excluding utilities, typeguards...) now top at 1Kb

  Example based on ESM (min+gzip)

  | Scenario                    | Size   |
  | --------------------------- | ------ |
  | one exception               | ~ 450b |
  | all exceptions              | < 1kb  |
  | everything (typeguards,...) | 1.7kb  |

## 2.3.0

### Minor Changes

- [#667](https://github.com/belgattitude/httpx/pull/667) [`6872abb`](https://github.com/belgattitude/httpx/commit/6872abbc7d51eca4eae85e66fadef334ef16763d) Thanks [@belgattitude](https://github.com/belgattitude)! - Minimum node version is 18.12. Move to es2022.

- [#667](https://github.com/belgattitude/httpx/pull/667) [`6872abb`](https://github.com/belgattitude/httpx/commit/6872abbc7d51eca4eae85e66fadef334ef16763d) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce drastically bundle size (use es2022)

  Importing a single exception starts at 377 bytes, subsequent ones will add less than 50 bytes in average.
  Importing all exceptions (excluding typeguards...) will top at 1400 bytes.

  Code should be faster too.

  > PS: if you use exceptions outside of nodejs and need to support legacy browsers
  > a lot of frameworks allows to transpile modules (ie nextjs).

  ```
  ✔ Adding to empty webpack project

    ESM (import everything *)
    Package size is 395 B less than limit
    Size limit: 2.46 kB
    Size:       2.06 kB with all dependencies, minified and gzipped

    ESM (only HttpNotFound exception)
    Package size is 965 B less than limit
    Size limit: 1.42 kB
    Size:       450 B   with all dependencies, minified and gzipped

    ESM (two exceptions: HttpNotFound + HttpInternalServerError)
    Package size is 935 B less than limit
    Size limit: 1.44 kB
    Size:       505 B   with all dependencies, minified and gzipped

    ESM (only isHttpException)
    Package size is 1.03 kB less than limit
    Size limit: 1.41 kB
    Size:       377 B   with all dependencies, minified and gzipped

    ESM (only createHttpException)
    Package size is 571 B less than limit
    Size limit: 2 kB
    Size:       1.43 kB with all dependencies, minified and gzipped

    ESM ({ toJson })
    Package size is 1.11 kB less than limit
    Size limit: 1.89 kB
    Size:       779 B   with all dependencies, minified and gzipped

    ESM ({ fromJson })
    Package size is 607 B less than limit
    Size limit: 2.5 kB
    Size:       1.89 kB with all dependencies, minified and gzipped

    CJS (require everything *)
    Package size is 416 B less than limit
    Size limit: 3.05 kB
    Size:       2.63 kB with all dependencies, minified and gzipped

    CJS (only isHttpException)
    Package size is 598 B less than limit
    Size limit: 2.5 kB
    Size:       1.9 kB with all dependencies, minified and gzipped

  ```

## 2.2.0

### Minor Changes

- [`81311de`](https://github.com/belgattitude/httpx/commit/81311de622f84fadc381394f840318cbd542a68e) Thanks [@belgattitude](https://github.com/belgattitude)! - Deprecate ValidationError type in favour of HttpValidationIssue

  ```typescript
  // @deprecated errors
  // const errors: ValidationError[] = [

  // becomes
  const issues: HttpValidationIssue[] = [
    {
      message: "Invalid email",
      path: "email",
      code: "invalid_email",
    },
    {
      message: "Invalid address",
      path: ["addresses", 0, "line1"],
      code: "empty_string",
    },
  ];

  const e422 = new HttpUnprocessableEntity({
    // @deprecated name
    // errors: errors,

    // becomes issues
    issues: [],
  });
  ```

## 2.1.1

### Patch Changes

- [#589](https://github.com/belgattitude/httpx/pull/589) [`6eab016`](https://github.com/belgattitude/httpx/commit/6eab0169ccb0049da158fd9e24a645011a84e275) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix serializer type export for older projects

## 2.1.0

### Minor Changes

- [#532](https://github.com/belgattitude/httpx/pull/532) [`cfe1808`](https://github.com/belgattitude/httpx/commit/cfe180848a01e94ff475c2d27bdf1c9d3c007a2f) Thanks [@belgattitude](https://github.com/belgattitude)! - Lint with typescript/eslint v6 strict

## 2.0.0

### Major Changes

- [#512](https://github.com/belgattitude/httpx/pull/512) [`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753) Thanks [@belgattitude](https://github.com/belgattitude)! - Minimum to node 16.12 / es2018 and modern browsers (>1%)

  Possibly a breaking change for some users relying on older browsers.

### Minor Changes

- [#512](https://github.com/belgattitude/httpx/pull/512) [`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753) Thanks [@belgattitude](https://github.com/belgattitude)! - Reduce global file size by transpiling for node 16 and modern browsers.

### Patch Changes

- [#512](https://github.com/belgattitude/httpx/pull/512) [`58ea021`](https://github.com/belgattitude/httpx/commit/58ea021a8126622b1b37d1045c48d1fa45029753) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix type exports in some circumstances (masquerading as esm)

## 1.8.3

### Patch Changes

- [#482](https://github.com/belgattitude/httpx/pull/482) [`5337e61`](https://github.com/belgattitude/httpx/commit/5337e6135a41497341c6a3b1653a9641508d4142) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve typecheck strictness

## 1.8.2

### Patch Changes

- [#467](https://github.com/belgattitude/httpx/pull/467) [`99d6881`](https://github.com/belgattitude/httpx/commit/99d68810d753cb1b724251e7c4dd35f0cd11ce93) Thanks [@belgattitude](https://github.com/belgattitude)! - Add syncpack to align package.json fields

- [#465](https://github.com/belgattitude/httpx/pull/465) [`245ed6b`](https://github.com/belgattitude/httpx/commit/245ed6b7bea0ce6d1f0a711614a4ef8480679ecb) Thanks [@belgattitude](https://github.com/belgattitude)! - Dev dependencies updated to latest

## 1.8.1

### Patch Changes

- [`42cdf63`](https://github.com/belgattitude/httpx/commit/42cdf637c3d95b85f29e003016f33ac5c554667a) Thanks [@belgattitude](https://github.com/belgattitude)! - Minor perf by extracting regexp into an hoisted var

## 1.8.0

### Minor Changes

- [#402](https://github.com/belgattitude/httpx/pull/402) [`6b945d3`](https://github.com/belgattitude/httpx/commit/6b945d3c32198199bb0fdc3adae097e3d056c5cc) Thanks [@belgattitude](https://github.com/belgattitude)! - Add field error validation support for 422 HttpUnprocessableEntity

  Example:

  ```typescript
  import { HttpUnprocessableEntity } from "@httpx/exception";

  const e422 = new HttpUnprocessableEntity({
    errors: [
      {
        message: "Invalid email",
        path: "email",
        code: "invalid_email",
      },
      {
        message: "Invalid address",
        path: ["addresses", 0, "line1"],
        code: "empty_string",
      },
    ],
  });

  console.log(e422.errors);
  ```

### Patch Changes

- [#404](https://github.com/belgattitude/httpx/pull/404) [`f4c2780`](https://github.com/belgattitude/httpx/commit/f4c2780b694aaca96dee7730df47e9e70e39cd6b) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix cyclic type import and use latest rollup to build

## 1.7.2

### Patch Changes

- [#309](https://github.com/belgattitude/httpx/pull/309) [`67321bc`](https://github.com/belgattitude/httpx/commit/67321bc51e1937f5159daee99567ee9c530eabb2) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix missing serializer export for commonjs (esm worked)

## 1.7.1

### Patch Changes

- [#143](https://github.com/belgattitude/httpx/pull/143) [`7ccae63`](https://github.com/belgattitude/httpx/commit/7ccae636ebabd1ca16b519a3965e8e61d9faa16a) Thanks [@belgattitude](https://github.com/belgattitude)! - No changes, just the build with latest rollup/babel

## 1.7.0

### Minor Changes

- [#31](https://github.com/belgattitude/httpx/pull/31) [`167c216`](https://github.com/belgattitude/httpx/commit/167c216e7c5d6a209e17b17fa4ddb6db584bacd3) Thanks [@belgattitude](https://github.com/belgattitude)! - Support ValidationError in HttpBadRequest

  In some circumstances you might find useful to append the validation errors to
  `HttpBadRequest`. Here's a quick example:

  ```typescript
  const e400 = new HttpBadRequest({
    errors: [
      {
        message: "Invalid email",
        path: "email",
        code: "invalid_email",
      },
      {
        message: "Invalid address",
        path: ["addresses", 0, "line1"],
        code: "empty_string",
      },
    ],
  });
  console.log(e400.errors);
  ```

## 1.6.2

### Patch Changes

- [#28](https://github.com/belgattitude/httpx/pull/28) [`3ddb181`](https://github.com/belgattitude/httpx/commit/3ddb181783b6e3822005172070a0e3d1219c141b) Thanks [@belgattitude](https://github.com/belgattitude)! - Increase legacy browsers usage (+ include latest babel upstream fixes)

## 1.6.1

### Patch Changes

- [#14](https://github.com/belgattitude/httpx/pull/14) [`be9dd3f`](https://github.com/belgattitude/httpx/commit/be9dd3f7fdc19f2c60616d3313b9a6c1084d5a5a) Thanks [@belgattitude](https://github.com/belgattitude)! - Missing npm description field

## 1.6.0

### Minor Changes

- [#10](https://github.com/belgattitude/httpx/pull/10) [`6f94a9f`](https://github.com/belgattitude/httpx/commit/6f94a9f7c40490127f6b5166318a7882869b19d8) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix release

## 1.5.0

### Minor Changes

- [#5](https://github.com/belgattitude/httpx/pull/5) [`b51c863`](https://github.com/belgattitude/httpx/commit/b51c8634021b4226792e417433c50359283aed9e) Thanks [@belgattitude](https://github.com/belgattitude)! - Rename package to @httpx/exception

  The `@belgattitude/http-exception` package have been renamed to `@httpx/exception`.

## 1.4.0

> Before v1.5.0 the `@httpx/exception` package was named `@belgattitude/http-exception
> and lived in https://github.com/begattitude/http-exception repository.

### Minor Changes

- [#141](https://github.com/belgattitude/http-exception/pull/141) [`57574ed`](https://github.com/belgattitude/http-exception/commit/57574ed858cdb207812e2035778a30c726d5a458) Thanks [@belgattitude](https://github.com/belgattitude)! - Upgrapde to rollup v3

## 1.3.4

### Patch Changes

- [#118](https://github.com/belgattitude/http-exception/pull/118) [`2bea0d6`](https://github.com/belgattitude/http-exception/commit/2bea0d630a5629ebbde12165f59dd48208e01c6f) Thanks [@belgattitude](https://github.com/belgattitude)! - Bundle with rollup v3.0.0

## 1.3.3

### Patch Changes

- [#96](https://github.com/belgattitude/http-exception/pull/96) [`5b964fd`](https://github.com/belgattitude/http-exception/commit/5b964fde6165254596d955e559bacf0eb0d1112d) Thanks [@belgattitude](https://github.com/belgattitude)! - Disable minification to allow patching (patch-package...)

## 1.3.2

### Patch Changes

- [#91](https://github.com/belgattitude/http-exception/pull/91) [`9498cb2`](https://github.com/belgattitude/http-exception/commit/9498cb269dbcf2fd43946209198fda16684be3db) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove hardcoded string in supportsCause function

## 1.3.1

### Patch Changes

- [#87](https://github.com/belgattitude/http-exception/pull/87) [`a8fbdd2`](https://github.com/belgattitude/http-exception/commit/a8fbdd26842243b87096c209994afc317d1f9810) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix potential issue with cause that could be undefined

## 1.3.0

### Minor Changes

- [#75](https://github.com/belgattitude/http-exception/pull/75) [`89d2dd8`](https://github.com/belgattitude/http-exception/commit/89d2dd85531122eaa39ec531a5b4f2aa36f8dff2) Thanks [@belgattitude](https://github.com/belgattitude)! - Added `method`, `code` and `errorId` params.

  | Name    | Type      | Description                                   |
  | ------- | --------- | --------------------------------------------- |
  | url     | `string?` | url on which the error happened               |
  | method  | `string?` | http method used to load the url              |
  | code    | `string?` | Custom code (ie: 'AbortError', 'E-1234'...)   |
  | errorId | `string?` | Unique error identifier (ie: uuid, nanoid...) |

  ```typescript
  const err = new HttpRequestTimeout({
    url: "https://api.dev/user/belgattitude",
    method: "GET",
    code: "NETWORK_FAILURE",
    errorId: nanoid(), // can be shared by frontend/server
  });
  console.log(err.url, err.method, err.code, err.errorId);
  ```

### Patch Changes

- [#71](https://github.com/belgattitude/http-exception/pull/71) [`f3c423f`](https://github.com/belgattitude/http-exception/commit/f3c423f24ab9bad8c51510e20b941597fff6acc2) Thanks [@belgattitude](https://github.com/belgattitude)! - Improved documenation and website live

## 1.2.0

### Minor Changes

- [#67](https://github.com/belgattitude/http-exception/pull/67) [`7208e7b`](https://github.com/belgattitude/http-exception/commit/7208e7bafc06f5db02902bcdd83233b9d4d4d854) Thanks [@belgattitude](https://github.com/belgattitude)! - Export convertToSerializable and createFromSerializable

  ```typescript
  import {
    convertToSerializable,
    createFromSerializable,
  } from "@httpx/exception/serializer";

  const serializableObject = convertToSerializable(new HttpForbidden());
  const exception = createFromSerializable(serializableObject);
  ```

### Patch Changes

- [#56](https://github.com/belgattitude/http-exception/pull/56) [`bddd84a`](https://github.com/belgattitude/http-exception/commit/bddd84a00d07d1c9619d4a929e6da52f51bf7208) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial documentation and updated examples

## 1.1.0

### Minor Changes

- [#33](https://github.com/belgattitude/http-exception/pull/33) [`67be0fb`](https://github.com/belgattitude/http-exception/commit/67be0fbbb1acafa2c12a8c5a45b30f8b79ad3c4c) Thanks [@belgattitude](https://github.com/belgattitude)! - Add HttpException json serializer.

  Two new methods `fromJson` and `toJson` exported from `@httpx/exception/serializer`.

  HttpException can be serialized to json and vice-versa. It can be useful in ssr frameworks such as
  [nextjs](https://nextjs.org/) whenever a server error should be shared within the browser context (see also
  the excellent [superjson](https://github.com/blitz-js/superjson#recipes)).

  Serialization supports the [Error.cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause)
  but totally ignores it the runtime (node or browser) does not support it (or without polyfills).

  Additionally, you can pass any native errors (`Error`, `EvalError`, `RangeError`, `ReferenceError`, `SyntaxError`, `TypeError`, `URIError`)
  as well as a custom one (the later will be transformed to the base type Error). That was necessary to support the cause param.

  | Method                                                              |
  | ------------------------------------------------------------------- |
  | **toJson**(HttpException &#124; NativeError &#124; Error): string   |
  | **fromJson**(string): HttpException &#124; NativeError &#124; Error |

  ```typescript
  import {
    HttpForbidden,
    HttpUnavailableForLegalReasons,
  } from "@httpx/exception";
  import { fromJson, toJson } from "@httpx/exception/serializer";

  const e = new HttpForbidden({
    url: "https://www.cool.me",
    /*
      cause: new HttpUnavailableForLegalReasons({
          cause: new Error('example with cause')
      }),
       */
  });

  const json = toJson(e);
  const exception = fromJson(json); // e === exception
  ```

## 1.0.2

### Patch Changes

- [#51](https://github.com/belgattitude/http-exception/pull/51) [`421b36d`](https://github.com/belgattitude/http-exception/commit/421b36d949f06aa43daa9b3d77da2429a6bb5e1e) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix `Error.cause` on node < 16.9 and browsers that don't support for it.
  - **Browser** currently 89% support: [caniuse#error.cause](https://caniuse.com/mdn-javascript_builtins_error_error_options_cause_parameter) - (89% supports it as of sept 2022)
  - **Node** from 16.9.0 as per [mdn](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause#browser_compatibility).

  The strategy used can be summarized as:

  > If the browser or the node runtime does not support Error.cause parameter in the
  > constructor, it will simply be discarded.
  > ie:
  >
  > ```
  > const err = new HttpNotFound({cause: new Error()});
  > console.log(err.cause) -> undefined if no support
  > console.log(err.cause) -> Error cause if supported
  > ```

  To enable older browser or previous node versions, there's 2 polyfills that should
  do the job
  - [error-cause-polyfill](https://github.com/ehmicky/error-cause-polyfill)
  - [error-cause](https://github.com/es-shims/error-cause)

## 1.0.1

### Patch Changes

- [#40](https://github.com/belgattitude/http-exception/pull/40) [`d1ed899`](https://github.com/belgattitude/http-exception/commit/d1ed89948229de00ca3e119365269a1850fbf575) Thanks [@belgattitude](https://github.com/belgattitude)! - Support for older browser (class / spread transform)

## 1.0.0

### Major Changes

- [#31](https://github.com/belgattitude/http-exception/pull/31) [`662db5f`](https://github.com/belgattitude/http-exception/commit/662db5f34c81527593e4ebc748fc1c144362f9c9) Thanks [@belgattitude](https://github.com/belgattitude)! - Coverage at 100% and last fixes

### Patch Changes

- [#28](https://github.com/belgattitude/http-exception/pull/28) [`c76dd69`](https://github.com/belgattitude/http-exception/commit/c76dd69b8aea2436304737e2bcfa23aaa4dd6a27) Thanks [@belgattitude](https://github.com/belgattitude)! - Squeeze out 450 bytes for full import

- [#25](https://github.com/belgattitude/http-exception/pull/25) [`c153ff8`](https://github.com/belgattitude/http-exception/commit/c153ff82d16851bdf2b39a5f2367515a0fffc305) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve build

## 0.1.10-canary.1

### Patch Changes

- [#28](https://github.com/belgattitude/http-exception/pull/28) [`c76dd69`](https://github.com/belgattitude/http-exception/commit/c76dd69b8aea2436304737e2bcfa23aaa4dd6a27) Thanks [@belgattitude](https://github.com/belgattitude)! - Squeeze out 450 bytes for full import

## 0.1.10-canary.0

### Patch Changes

- [#25](https://github.com/belgattitude/http-exception/pull/25) [`c153ff8`](https://github.com/belgattitude/http-exception/commit/c153ff82d16851bdf2b39a5f2367515a0fffc305) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve build

## 0.1.9

### Patch Changes

- [#18](https://github.com/belgattitude/http-exception/pull/18) [`6a81535`](https://github.com/belgattitude/http-exception/commit/6a81535f70d0c7635c8a1539db94c8409b4ce083) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve tree-shaking

- [#20](https://github.com/belgattitude/http-exception/pull/20) [`633b1e0`](https://github.com/belgattitude/http-exception/commit/633b1e0f925c6cfcf7dc48e21132fcede103c0db) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve tree-shaking commonjs

## 0.1.9-canary.1

### Patch Changes

- [#20](https://github.com/belgattitude/http-exception/pull/20) [`633b1e0`](https://github.com/belgattitude/http-exception/commit/633b1e0f925c6cfcf7dc48e21132fcede103c0db) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve tree-shaking commonjs

## 0.1.9-canary.0

### Patch Changes

- [#18](https://github.com/belgattitude/http-exception/pull/18) [`6a81535`](https://github.com/belgattitude/http-exception/commit/6a81535f70d0c7635c8a1539db94c8409b4ce083) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve tree-shaking

## 0.1.8

### Patch Changes

- [#16](https://github.com/belgattitude/http-exception/pull/16) [`cdf3333`](https://github.com/belgattitude/http-exception/commit/cdf3333887c480c01c638714bd49843d8d30e385) Thanks [@belgattitude](https://github.com/belgattitude)! - Add sourcemaps to published dist

## 0.1.7

### Patch Changes

- [#14](https://github.com/belgattitude/http-exception/pull/14) [`3fe82d8`](https://github.com/belgattitude/http-exception/commit/3fe82d8ce626ba693f0079a9523194ba78b2a437) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal package in cjs to help dual packaging

## 0.1.6

### Patch Changes

- [`76f7fea`](https://github.com/belgattitude/http-exception/commit/76f7feaaa1f5eaf3f728ead69055c8b882b6ff54) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove browser field

## 0.1.5

### Patch Changes

- [#11](https://github.com/belgattitude/http-exception/pull/11) [`6168b27`](https://github.com/belgattitude/http-exception/commit/6168b279201255281afd2b3e5e9863368c670ea5) Thanks [@belgattitude](https://github.com/belgattitude)! - Publish with browser field

## 0.1.4

### Patch Changes

- [`281a688`](https://github.com/belgattitude/http-exception/commit/281a688450f58546cdf429e5e33e312e791f0db0) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-publish with module to test bundlephobia

## 0.1.3

### Patch Changes

- [`1b493ad`](https://github.com/belgattitude/http-exception/commit/1b493add604758e455d72b9a1b94c991ed67b651) Thanks [@belgattitude](https://github.com/belgattitude)! - Rework publishing

## 0.1.2

### Patch Changes

- [#6](https://github.com/belgattitude/http-exception/pull/6) [`0be9b73`](https://github.com/belgattitude/http-exception/commit/0be9b73c8f6641cf26c1356726c46d2b81be31bd) Thanks [@belgattitude](https://github.com/belgattitude)! - Improve publication and examples

## 0.1.1

### Patch Changes

- [#4](https://github.com/belgattitude/http-exception/pull/4) [`06204b2`](https://github.com/belgattitude/http-exception/commit/06204b20b9b06d2924d618f2d241ed68eac87931) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix publication
