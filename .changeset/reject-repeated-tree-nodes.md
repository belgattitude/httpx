---
"@httpx/treeu": patch
---

Fix `FlatTreeWsMapper.fromTreeNodesOrThrow()` never ending, until the memory is exhausted, when the tree has a cycle. Duplicate ids are now detected while walking the tree, and throw the same `Duplicate unique id` error as before.

It's also much faster on large trees: 200,000 nodes are converted in 50ms rather than several seconds.
