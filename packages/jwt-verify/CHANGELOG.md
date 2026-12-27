# @httpx/jwt-verify

## 0.6.2

### Patch Changes

- Updated dependencies [[`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea), [`b1db7be`](https://github.com/belgattitude/httpx/commit/b1db7be731008793a3dd26e4321921ac024e68ea)]:
  - @httpx/lru@0.22.0

## 0.6.1

### Patch Changes

- [#3103](https://github.com/belgattitude/httpx/pull/3103) [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove the JSDoc from the JavaScript files. It stays in the types (`.d.ts`), so your editor still shows it.
  
  |                  | Before  | After   | Change |
  | ---------------- | ------- | ------- | ------ |
  | JavaScript files | 9.3 kB  | 6.8 kB  | -27%   |
  | Download         | 15.5 kB | 15.2 kB | -2%    |
  
  The code is the same, and the size of your bundles doesn't change.
- Updated dependencies [[`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7), [`510d9a6`](https://github.com/belgattitude/httpx/commit/510d9a6d8eb6b0cd7313d68cd4014a599799f7f7)]:
  - @httpx/lru@0.21.1
  - @httpx/plain-object@2.5.1

## 0.6.0

### Minor Changes

- [#3098](https://github.com/belgattitude/httpx/pull/3098) [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19) Thanks [@belgattitude](https://github.com/belgattitude)! - New minimums: browsers that run ES2023. Node.js 22.15.0 stays required.
  
  |                   | Before  | Now     |
  | ----------------- | ------- | ------- |
  | Node.js           | 22.15.0 | 22.15.0 |
  | Chrome            | 109     | 116     |
  | Edge              | 156     | 156     |
  | Firefox           | 153     | 121     |
  | Safari            | 26.6    | 17.6    |
  | Safari on iOS     | 18.5    | 16.6    |
  | JavaScript syntax | ES2022  | ES2023  |
  
  Chrome 109 and 110 are no longer supported. That's about 0.5% of users, Chrome 109 being the last version for Windows 7 and 8. Older Firefox, Safari and iOS versions are supported instead, and the browsers cover about 91% of users, from about 88%.
  
  The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).
  
  Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -64 B over all the measured imports:
  
  | Import                                | Before  | After   | Change |
  | ------------------------------------- | ------- | ------- | ------ |
  | import { JwtVerifier } (ESM)          | 16195 B | 16154 B | -41 B  |
  | import { OidcDiscoveryFetcher } (ESM) | 10188 B | 10165 B | -23 B  |

### Patch Changes

- Updated dependencies [[`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19), [`1eb38e7`](https://github.com/belgattitude/httpx/commit/1eb38e75c0d45f7568e16ebb3ca82904aa7b4b19)]:
  - @httpx/lru@0.21.0
  - @httpx/plain-object@2.5.0

## 0.5.0

### Minor Changes

- [#3087](https://github.com/belgattitude/httpx/pull/3087) [`a76231b`](https://github.com/belgattitude/httpx/commit/a76231bda9a7f03a25227d8a9dd04108c57a42f9) Thanks [@belgattitude](https://github.com/belgattitude)! - Require Node.js 22.15.0 or later.
  
  `ky` 2, used to fetch the OIDC discovery document, already requires Node.js 22: the previous `>=20.9.0` in `engines` was wrong. Node.js 20 is end-of-life, and the CI tests Node.js 22, 24 and 26.
  
  Also fix the bundle sizes in the README: ~16.2kB for `JwtVerifier` and ~10.2kB for `OidcDiscoveryFetcher`. Most of it comes from `ky` (~9.6kB) and, in `JwtVerifier`, from `jose` (~6.3kB). See [#3086](https://github.com/belgattitude/httpx/issues/3086).

## 0.4.10

### Patch Changes

- Updated dependencies [[`7856762`](https://github.com/belgattitude/httpx/commit/785676205d1136054279c310be8057d6da26b0ee)]:
  - @httpx/lru@0.20.0

## 0.4.9

### Patch Changes

- [#3055](https://github.com/belgattitude/httpx/pull/3055) [`ec64cf9`](https://github.com/belgattitude/httpx/commit/ec64cf9094a07b6ee418cd0bc6948016c75b2e65) Thanks [@coderabbitai](https://github.com/apps/coderabbitai)! - Fix `safeParse()` skipping the schema validation when the schema is async and its result isn't an instance of the global `Promise` (i.e. promises of another realm, or a polyfill replacing `Promise`). The token was accepted with its unvalidated payload.
  
  Sync and async schemas of zod and valibot weren't affected in a standard environment. The verification of the signature, the issuer, the expiry and the audience (when configured) is unchanged.

- [#3066](https://github.com/belgattitude/httpx/pull/3066) [`88452d4`](https://github.com/belgattitude/httpx/commit/88452d44ef5aac43d378a4572b47cb6d91518201) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix the `schema` given to the `JwtVerifier` constructor being ignored. It's documented as the default for all `safeParse()` calls but was never applied: **tokens that don't match it were accepted**. They're now rejected with a `SchemaValidationError`. The `schema` given to `safeParse()` wasn't affected, and still overrides the default.
  
  ```typescript
  const verifier = new JwtVerifier({
    authorityHost: "https://login.microsoftonline.com",
    tenantId: "00000000-0000-0000-0000-000000000000",
    audience: "api://my-app",
    schema: v.object({ role: v.literal("admin") }), // was ignored
  });
  ```
  
  Also fix `data.payload` being the unvalidated payload when a schema returns `null` or `undefined` (i.e. from a transform): it's now what the schema returned. The payload of the token stays available in `data.rawPayload`.
- Updated dependencies [[`37b65b8`](https://github.com/belgattitude/httpx/commit/37b65b833ef15ae075ef0316896f691cc368c268)]:
  - @httpx/lru@0.19.1

## 0.4.8

### Patch Changes

- Updated dependencies [[`062e642`](https://github.com/belgattitude/httpx/commit/062e6426d00615687412f30b0c1c534dae1626f7)]:
  - @httpx/lru@0.19.0

## 0.4.7

### Patch Changes

- [#3005](https://github.com/belgattitude/httpx/pull/3005) [`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142) Thanks [@belgattitude](https://github.com/belgattitude)! - Build updated with typescript 7.1 dts
- Updated dependencies [[`cc49267`](https://github.com/belgattitude/httpx/commit/cc49267c234264d00aafe3112d1cbd276b7f7142)]:
  - @httpx/lru@0.18.2
  - @httpx/plain-object@2.4.2

## 0.4.6

### Patch Changes

- [#2988](https://github.com/belgattitude/httpx/pull/2988) [`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuilt with latest toolchain (oxc, tsup). No code change
- Updated dependencies [[`c09b06e`](https://github.com/belgattitude/httpx/commit/c09b06ead5244a41f2cc1e3aefd713cd4b7fc751)]:
  - @httpx/lru@0.18.1
  - @httpx/plain-object@2.4.1

## 0.4.5

### Patch Changes

- Updated dependencies [[`299eff1`](https://github.com/belgattitude/httpx/commit/299eff171833d5e7cc2caa2f1bd88e3251eb875d), [`0d7f260`](https://github.com/belgattitude/httpx/commit/0d7f2604474774f76cb4d175c21f326365497b2c)]:
  - @httpx/lru@0.18.0

## 0.4.4

### Patch Changes

- Updated dependencies [[`e0d02c4`](https://github.com/belgattitude/httpx/commit/e0d02c480f436187c9be5202ba2fc8738b7987cd)]:
  - @httpx/lru@0.17.0

## 0.4.3

### Patch Changes

- [#2888](https://github.com/belgattitude/httpx/pull/2888) [`e817184`](https://github.com/belgattitude/httpx/commit/e817184ff2d55342ab7be0bb76f31f9d5082cca6) Thanks [@belgattitude](https://github.com/belgattitude)! - Update dependencies to latest
  
  | Package           | From      | To        |
  | ----------------- | --------- | --------- |
  | `@azure/identity` | `4.14.0`  | `4.14.1`  |
  | `jose`            | `^6.2.13` | `^6.2.14` |

## 0.4.2

### Patch Changes

- Updated dependencies [[`18951cb`](https://github.com/belgattitude/httpx/commit/18951cb6240c7b364607a93e963f13bc3c65c11a)]:
  - @httpx/lru@0.16.0

## 0.4.1

### Patch Changes

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Bump runtime dependencies (jose ^6.2.12, ky ^2.2.0, uint8array-extras ^1.6.0)

- [#2824](https://github.com/belgattitude/httpx/pull/2824) [`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal refactors (stricter boolean checks, loops instead of forEach/reduce), build with tsdown 0.23
- Updated dependencies [[`b7c59da`](https://github.com/belgattitude/httpx/commit/b7c59da21e2be424292aaab104acddeb111a0007)]:
  - @httpx/lru@0.15.1

## 0.4.0

### Minor Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Remove tests on node 20 from the CI matrix

### Patch Changes

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest rolldown / tsdown

  ```
  tsdown v0.22.14 powered by rolldown v1.2.3
  targets chrome109 edge149 firefox121 ios16.6 opera127 safari18.5
  ```

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Minimum version for jose updated to "^6.2.8"

- [#2808](https://github.com/belgattitude/httpx/pull/2808) [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7) Thanks [@belgattitude](https://github.com/belgattitude)! - Internal: move tsconfig aliases to source exports

- Updated dependencies [[`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7), [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7), [`7231f1f`](https://github.com/belgattitude/httpx/commit/7231f1f0dd23aaa833e43ce736ae94947e5205b7)]:
  - @httpx/plain-object@2.2.0
  - @httpx/lru@0.15.0

## 0.3.3

### Patch Changes

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - No code change, rebuild with latest tsdown

- [#2797](https://github.com/belgattitude/httpx/pull/2797) [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458) Thanks [@belgattitude](https://github.com/belgattitude)! - Tested on node 26.x

- Updated dependencies [[`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458), [`a284cdc`](https://github.com/belgattitude/httpx/commit/a284cdc5455b519abd7dcd4eb7ec3f024fdc4458)]:
  - @httpx/plain-object@2.1.12
  - @httpx/lru@0.14.1

## 0.3.2

### Patch Changes

- Updated dependencies [[`4536b07`](https://github.com/belgattitude/httpx/commit/4536b07f768df9b391af9872e2a7ef17e7031474)]:
  - @httpx/lru@0.14.0

## 0.3.1

### Patch Changes

- [#2724](https://github.com/belgattitude/httpx/pull/2724) [`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild using latest tsdown 0.22 and rolldown v1 (no code change)

- Updated dependencies [[`ebcef3c`](https://github.com/belgattitude/httpx/commit/ebcef3c78563dafe3f5a95717277b6a4a0d1adac), [`bf7d1ae`](https://github.com/belgattitude/httpx/commit/bf7d1ae5a8038d0207f7cb390e799f1c07ebf8ef)]:
  - @httpx/plain-object@2.1.11
  - @httpx/lru@0.13.4

## 0.3.0

### Minor Changes

- [#2682](https://github.com/belgattitude/httpx/pull/2682) [`67ff436`](https://github.com/belgattitude/httpx/commit/67ff436f418a04412a23e493c7187fff6fda2a3a) Thanks [@belgattitude](https://github.com/belgattitude)! - Update to ky 2.0

### Patch Changes

- Updated dependencies [[`67ff436`](https://github.com/belgattitude/httpx/commit/67ff436f418a04412a23e493c7187fff6fda2a3a)]:
  - @httpx/plain-object@2.1.9

## 0.2.2

### Patch Changes

- [#2675](https://github.com/belgattitude/httpx/pull/2675) [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5) Thanks [@belgattitude](https://github.com/belgattitude)! - Update jose and azure identity to latest versions

- Updated dependencies [[`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5), [`dfd7d10`](https://github.com/belgattitude/httpx/commit/dfd7d10aab8aad19f7cab0dd2f7253cabc6f36e5)]:
  - @httpx/lru@0.13.2

## 0.2.1

### Patch Changes

- [#2673](https://github.com/belgattitude/httpx/pull/2673) [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48) Thanks [@belgattitude](https://github.com/belgattitude)! - Re-enable cloudflare tests in CI

- Updated dependencies [[`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48), [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48), [`c33262d`](https://github.com/belgattitude/httpx/commit/c33262d028d0b5ce5ff2dd64e8e6bd6a0eb74d48)]:
  - @httpx/plain-object@2.1.8
  - @httpx/lru@0.13.1

## 0.2.0

### Minor Changes

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - jwt-verify is now built with tsdown rather than tsup

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - Upgrade minimal version of jose to be ^6.1.3

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - Add OidcDiscoveryFetcher

  OIDC Discovery Fetcher can be used to safely fetch and validate OIDC configurations.

  ```typescript
  import { OidcDiscoveryFetcher } from "@httpx/jwt-verify";

  const fetchOptions = {
    // See options below
  };

  const fetcher = new OidcDiscoveryFetcher(
    // Optional default fetch options for all calls
    fetchOptions
  );

  // Any oidc discovery url
  const oidcDiscoveryUrl =
    "https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration";

  const { data, error } = await fetcher.safeFetch(
    oidcDiscoveryUrl,
    // optional to override fetch options for this call
    fetchOptions
  );

  if (data) {
    console.log("Discovery Payload:", data);
  }

  if (error) {
    // FetchError | InvalidOidcConfigError
    console.error("Error fetching OIDC configuration:", error);
  }
  ```

  #### FetcherOptions

  By default, the fetcher uses the following options:

  ```typescript
  const fetchOptions = {
    // These are the default options, you can customize them as needed
    // in the constructor or in safeFetch
    timeoutMs: 30_000,
    retry: {
      limit: 3,
      methods: ["get", "head", "options", "trace"],
      statusCodes: [408, 413, 429, 500, 502, 503, 504],
      afterStatusCodes: [413, 429, 503],
      maxRetryAfter: Number.POSITIVE_INFINITY,
      retryOnTimeout: true,
      delay: (attemptCount) => 0.3 * 2 ** (attemptCount - 1) * 1000,
    },
  };
  ```

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - Export type TypedError

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - Move standard/spec to peerDependencies

- [#2661](https://github.com/belgattitude/httpx/pull/2661) [`6b7fa57`](https://github.com/belgattitude/httpx/commit/6b7fa572f8f93322521312f85c8a5d94c02756fd) Thanks [@belgattitude](https://github.com/belgattitude)! - Updated browserslist configuration to `defaults, > 0.26%, last 2 versions, Firefox ESR, not dead`

## 0.1.7

### Patch Changes

- Updated dependencies [[`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748), [`4878acb`](https://github.com/belgattitude/httpx/commit/4878acb749b803060d052c5d501102b0ccab9748)]:
  - @httpx/lru@0.13.0

## 0.1.6

### Patch Changes

- [#2652](https://github.com/belgattitude/httpx/pull/2652) [`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due to a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`2cbe861`](https://github.com/belgattitude/httpx/commit/2cbe861ea41bd5a7b4d0542c4c891aa67570395b)]:
  - @httpx/lru@0.12.4

## 0.1.5

### Patch Changes

- [#2650](https://github.com/belgattitude/httpx/pull/2650) [`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

  PS: due a failing ci action, the correct changes can be found in [#2648](https://github.com/belgattitude/httpx/pull/2648)

- Updated dependencies [[`a30cf76`](https://github.com/belgattitude/httpx/commit/a30cf7699e9950315ebc4002a9f387929935da75)]:
  - @httpx/lru@0.12.3

## 0.1.4

### Patch Changes

- [#2648](https://github.com/belgattitude/httpx/pull/2648) [`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee) Thanks [@belgattitude](https://github.com/belgattitude)! - Rebuild with latest esbuild 0.27.1

  See upstream fixes: [esbuild v0.27.1 release notes](https://github.com/evanw/esbuild/releases/tag/v0.27.1)

- Updated dependencies [[`680e368`](https://github.com/belgattitude/httpx/commit/680e368baa2b618e609fe7374ca373002b2680ee)]:
  - @httpx/lru@0.12.2

## 0.1.3

### Patch Changes

- [#2643](https://github.com/belgattitude/httpx/pull/2643) [`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c) Thanks [@belgattitude](https://github.com/belgattitude)! - Enable CI for bun latest on CI (bun 1.3.3)

- Updated dependencies [[`52f8075`](https://github.com/belgattitude/httpx/commit/52f8075465f567f5b231a2a4b45c7a84c924089c)]:
  - @httpx/lru@0.12.1

## 0.1.2

### Patch Changes

- Updated dependencies [[`6c2486e`](https://github.com/belgattitude/httpx/commit/6c2486e082cdeacee0969a359213570aef512a04)]:
  - @httpx/lru@0.12.0

## 0.1.1

### Patch Changes

- [#2578](https://github.com/belgattitude/httpx/pull/2578) [`999b4c9`](https://github.com/belgattitude/httpx/commit/999b4c9fe17b6ee15adc46226102a95a279ad033) Thanks [@belgattitude](https://github.com/belgattitude)! - Fix issue with return types

## 0.1.0

### Minor Changes

- [#2570](https://github.com/belgattitude/httpx/pull/2570) [`7fb189d`](https://github.com/belgattitude/httpx/commit/7fb189df071320e5b53f950d4176866c3ad6eb06) Thanks [@belgattitude](https://github.com/belgattitude)! - Initial @httpx/jwt-verify package
