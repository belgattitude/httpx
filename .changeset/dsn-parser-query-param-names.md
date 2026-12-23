---
"@httpx/dsn-parser": patch
---

Fix wrong host when the query contains an `@` and the name of its first param has other characters than letters, digits, `_`, `.` and `-`.

`redis://host:6379/0?filter[email]=a@b.com` was parsed with `b.com` as the host. The fix of 1.12.0 only covered simple names, i.e. `?email=a@b.com`.

As a consequence, an unencoded `?` followed by an `=` isn't supported anymore in passwords when there's no `?` or `@` in between, i.e. `p?s$s=word`. Put a placeholder in the dsn and set the real one with `overrides: { pass }`.
