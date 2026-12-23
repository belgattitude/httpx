---
"@httpx/xcache": patch
---

Require devalue 5.9.3 or later within 5.x (was 5.4.2), or 6.x. Previous 5.x versions have known vulnerabilities when parsing or serializing untrusted data: [CVE-2026-22774](https://github.com/advisories?query=CVE-2026-22774), [CVE-2026-22775](https://github.com/advisories?query=CVE-2026-22775), [CVE-2026-30226](https://github.com/advisories?query=CVE-2026-30226), [CVE-2026-42570](https://github.com/advisories?query=CVE-2026-42570) and [CVE-2026-92708](https://github.com/advisories?query=CVE-2026-92708).

This only concerns `@httpx/xcache/devalue`: devalue is an optional peer dependency.
