---
"@httpx/exception": minor
---

Add `AggregateError` support to the serializer (`convertToSerializable`, `createFromSerializable`, `toJson`, `fromJson`): its `errors` and `cause` are preserved. Elements of `errors` that are not errors are serialized as an `Error` carrying their message.
