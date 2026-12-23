---
"@httpx/hash": patch
---

Document that xxHash64 collisions can be crafted on purpose (#3082).

Knowing a string, another one with the same hash can be found in a fraction of a second, with any implementation of xxHash64. It matters for a cache key with a part typed by a user, such as a search text: another user could craft a text that gives the same key, and get the cached data of the first one.

- If a part of a cache key comes from a user, compare the original string on a match, or use a cryptographic hash such as SHA-256.
- A secret seed doesn't prevent it.

No code change: the hashes are right, it's how xxHash64 works. See the "Crafted collisions" section of the README.
