---
"@httpx/jwt-verify": patch
---

Fix the `schema` given to the `JwtVerifier` constructor being ignored. It's documented as the default for all `safeParse()` calls but was never applied: **tokens that don't match it were accepted**. They're now rejected with a `SchemaValidationError`. The `schema` given to `safeParse()` wasn't affected, and still overrides the default.

```typescript
const verifier = new JwtVerifier({
  authorityHost: "https://login.microsoftonline.com",
  tenantId: "00000000-0000-0000-0000-000000000000",
  audience: "api://my-app",
  schema: v.object({ role: v.literal("admin") }), // was ignored
});
```

Also fix `data.payload` being the unvalidated payload when a schema returns `null` or `undefined` (i.e. from a transform): it's now what the schema returned. The payload of the token stays available in `data.rawPayload`.
