---
"@httpx/dsn-parser": minor
---

Fix wrong host and password when the query contains an `@`.

`redis://user:pass@host/db?email=a@b.com` was parsed with `b.com` as the host and `pass@host/db?email=a` as the password. The same applied to converted jdbc urls having an `@` in the password.

As a consequence, `?name=` always starts the query: unencoded passwords containing a `?` followed by a name and `=` (i.e. `p?ss=word`) aren't supported anymore. Put a placeholder in the dsn and set the real one with `overrides: { pass }`.
