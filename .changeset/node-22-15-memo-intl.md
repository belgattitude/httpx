---
"@httpx/memo-intl": minor
---

New minimums: Node.js 22.15.0 and browsers that run ES2023.

|                   | Before  | Now     |
| ----------------- | ------- | ------- |
| Node.js           | 22.12.0 | 22.15.0 |
| Chrome            | 103     | 116     |
| Edge              | 119     | 156     |
| Firefox           | 115     | 121     |
| Safari            | 16.6    | 17.6    |
| Safari on iOS     | 16.6    | 16.6    |
| JavaScript syntax | ES2022  | ES2023  |

Its `.browserslistrc` is now the same as the other packages. It was `> 0.10%`, with `Firefox ESR` and `not ios <= 15.6`, and covered about 94% of users. It now covers about 91%: Chrome 103 to 115, Edge 119 to 155, Firefox 115 to 120 and Safari 16.6 to 17.5 are no longer supported.

The `.browserslistrc` is `> 0.15%, last 2 versions, firefox > 121, not dead, not ios < 16.4, not chrome < 111`. The build targets `node22.15` and the oldest version of each browser, and es-check verifies the published files only use ES2023 syntax. Apps that support older browsers can transpile the package, for example with `transpilePackages` in Next.js: see [Build and targets](https://belgattitude.github.io/httpx/build-targets).

Sizes, minified and brotlied (size-limit), mostly from the updated build tools. They change by -13 B over all the measured imports:

| Import           | Before | After  | Change |
| ---------------- | ------ | ------ | ------ |
| Everything (ESM) | 1146 B | 1136 B | -10 B  |
| MIntl (ESM)      | 1036 B | 1033 B | -3 B   |
