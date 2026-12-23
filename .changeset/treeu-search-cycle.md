---
"@httpx/treeu": patch
---

Fix `DfsTreeSearch.findOne()` never ending when the tree has a cycle and no node matches before it. The search is also faster on large trees.
