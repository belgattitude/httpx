---
"@httpx/dsn-parser": patch
---

Fix slow parsing of malformed dsn. A crafted dsn of 1,400 characters could take more than 50ms to be rejected, it's now immediate.

Hosts containing `?` or `@` are now rejected, i.e. `redis://host?`.
