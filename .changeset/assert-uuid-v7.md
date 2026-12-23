---
"@httpx/assert": minor
---

Fix valid uuid v7 being rejected by `isUuid`, `isUuidV7` and `assertUuid`.

`assertUuidV7` is now available. It was in the documentation, but not exported.

`isUuid(value)` and `assertUuid(value)`, without version, now accept a v7 as documented. Give a version to only accept this one, i.e. `isUuid(value, 4)`.
