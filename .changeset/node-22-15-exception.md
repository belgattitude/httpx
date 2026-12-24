---
"@httpx/exception": minor
---

New minimums: Node.js 22.15.0 and browsers that run ES2023.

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
