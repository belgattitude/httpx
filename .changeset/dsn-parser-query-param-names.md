---
"@httpx/dsn-parser": minor
---

Fix wrong host when the query contains an `@` and the name of its first param has other characters than letters, digits, `_`, `.` and `-`.

With the query `?filter[email]=a@b.com`, the host was `b.com`. The fix of 1.12.0 only covered simple names, i.e. `?email=a@b.com`. A name containing an `@` is still ambiguous, encode it as `%40`.

When the start of the dsn can be a username or a host, i.e. `u?x:y=1@host`, the result is a `PARSE_ERROR` rather than a guess.

As a consequence, an unencoded `?` followed by a name and an `=` isn't supported anymore in the credentials, i.e. the password `p?s$s=word`, or a username such as `u?x` when the password contains an `=`. Put a placeholder in the dsn and set the real value with `overrides: { user, pass }`.

Also, `parseDsn` and `isParsableDsn` don't throw a `URIError` anymore when a query param has a malformed encoding, i.e. `?name=%zz`. The result is a `PARSE_ERROR`.
