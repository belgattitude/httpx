---
"@httpx/dsn-parser": minor
---

Fix values being lost or changed:

- Query params are no longer cut at their second `=`: `?token=YWJjZA==` was parsed as `YWJjZA`.
- `overrides` also apply to the fields missing in the dsn, i.e. a password from another env variable. They were ignored.
- Query params are only converted to numbers when it doesn't change them. `007` was `7`, and the integers above `Number.MAX_SAFE_INTEGER` were rounded. They're now strings.
- `convertJdbcToDsn` encodes the special characters of the values. A password such as `a&b=c` was split in two params.

Stricter validation:

- The port `0`, in the dsn or in `overrides`, and an `overrides.port` set to `NaN` are now an `INVALID_PORT`.
- Whitespace in the host is now a `PARSE_ERROR`.
- The message of `INVALID_PORT` doesn't contain the port anymore. When the host is missing, i.e. `redis://user:12345678`, it was the password.
