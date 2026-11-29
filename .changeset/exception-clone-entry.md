---
"@httpx/exception": minor
---

Add the `@httpx/exception/clone` entry point: `cloneWithErrors`, `postMessageWithErrors` and `reviveMessageData` to keep `HttpException` (and native errors) classes through `structuredClone` and `postMessage`.

`structuredClone` only keeps `name`, `message`, `stack` and `cause` of an `Error`: the prototype, `statusCode` and other fields are lost, so `instanceof` fails. When the value is an `Error` the helpers go through the serializer, any other value keeps the native behavior. Errors nested in other values are not inspected.

```typescript
import {
  cloneWithErrors,
  postMessageWithErrors,
  reviveMessageData,
} from "@httpx/exception/clone";

const cloned = cloneWithErrors(new HttpNotFound());
cloned instanceof HttpNotFound; // 👈 true

const { port1, port2 } = new MessageChannel();
port2.onmessage = (event) => {
  reviveMessageData(event) instanceof HttpNotFound; // 👈 true
};
postMessageWithErrors(port1, new HttpNotFound());
```

Causes that are not errors (ie: `{ code: "ECONNRESET" }`) are kept, as with native `structuredClone`, and objects shaped like the internal envelope are returned untouched.
