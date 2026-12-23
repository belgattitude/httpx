---
"@httpx/json-api": patch
---

Fix `title` being `undefined` in the errors created by `JsonApiErrorFactory` from any other error than an `HttpException`, i.e. `new Error("...")`.

With a status below 500, the title is the message of the error. Otherwise it's `Server error`: the message of an unexpected error can contain internal details, i.e. the address of a database. The message of an `HttpException` is always used, as before.
