---
"@httpx/md5": minor
---

`md5()` is faster on long and unicode strings in browsers and other runtimes without `node:crypto`. The hashes are the same.

Strings longer than 64 characters or with non-ascii characters are now encoded to utf-8 bytes before hashing, instead of being converted to a binary string. Pure js, Node 26, compared to v1.2:

| String  | 8 chars | 64 chars | 690 chars |  4kB | 1MB |
| ------- | ------: | -------: | --------: | ---: | --: |
| ascii   |     ~1x |     1.1x |      1.7x | 6.6x | 15x |
| unicode |    1.3x |       3x |      5.3x | 5.9x | 10x |

- Ascii strings up to 64 characters are still hashed without encoding them, at about the same speed.
- `import { md5 }` is slightly smaller: ~1.27kB in browsers (was ~1.28kB).
