import { exportJWK, generateKeyPair, type JWTPayload, SignJWT } from "jose";
import * as v from "valibot";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expectTypeOf,
  vi,
} from "vitest";

import { NotATokenError } from "./error/not-a-token-error";
import { SchemaValidationError } from "./error/schema-validation-error";
import { JwtVerifier } from "./jwt-verifier";

describe("JWTVerifier", () => {
  describe("safeParse", () => {
    const verifier = new JwtVerifier({
      authorityHost: "https://login.microsoftonline.com",
      tenantId: "common",
    });

    it("should return NotATokenError if token is empty", async () => {
      const { data, error } = await verifier.safeParse("");

      expect(data).toBeUndefined();
      expect(error).toBeInstanceOf(TypeError);
      expect(error).toBeInstanceOf(NotATokenError);
      expect(error?.type).toBe("not-a-token");

      if (error) {
        expectTypeOf(data).toBeUndefined();
      }
      if (data) {
        expectTypeOf(error).toBeUndefined();
      }
    });
  });

  describe("payload schema policy", () => {
    const authorityHost = "https://issuer.example";
    const tenantId = "test";
    const issuer = `${authorityHost}/${tenantId}/v2.0`;
    const jwksUri = `${authorityHost}/keys`;
    const verifier = new JwtVerifier({
      authorityHost,
      tenantId,
      audience: "test-api",
      schema: v.object({ department: v.string() }),
    });
    let token: string;
    let jwk: Awaited<ReturnType<typeof exportJWK>>;

    beforeAll(async () => {
      const { privateKey, publicKey } = await generateKeyPair("RS256");
      jwk = await exportJWK(publicKey);
      token = await new SignJWT({ sub: "test-user" })
        .setProtectedHeader({ alg: "RS256" })
        .setIssuer(issuer)
        .setAudience("test-api")
        .sign(privateKey);
    });

    beforeEach(() => {
      vi.stubGlobal("fetch", (input: RequestInfo | URL) => {
        const url = input instanceof Request ? input.url : String(input);
        if (url === `${issuer}/.well-known/openid-configuration`) {
          return Promise.resolve(Response.json({ issuer, jwks_uri: jwksUri }));
        }
        if (url === jwksUri) {
          return Promise.resolve(Response.json({ keys: [jwk] }));
        }
        throw new Error(`Unexpected fetch: ${url}`);
      });
    });

    afterEach(() => vi.unstubAllGlobals());

    it("requires the configured claim when call options are omitted", async () => {
      const { data, error } = await verifier.safeParse(token);

      expect(error).toBeInstanceOf(SchemaValidationError);
      expect(data).toBeUndefined();
    });

    it("requires the configured claim when call options are empty", async () => {
      const { data, error } = await verifier.safeParse(token, {});

      expect(error).toBeInstanceOf(SchemaValidationError);
      expect(data).toBeUndefined();
    });

    it("uses the schema supplied for a single call", async () => {
      const { data, error } = await verifier.safeParse(token, {
        schema: v.object({ sub: v.string() }),
      });

      expect(error).toBeUndefined();
      expect(data?.payload).toStrictEqual({ sub: "test-user" });
    });
  });

  describe("type tests", () => {
    const verifier = new JwtVerifier({
      authorityHost: "https://login.microsoftonline.com",
      tenantId: "common",
    });

    it("should correctly infer return type when no schema is provided", async () => {
      const { data } = await verifier.safeParse("some-token");
      if (data) {
        expectTypeOf(data.payload).toEqualTypeOf<JWTPayload>();
      }
    });

    it("should correctly infer return types based on provided schema", async () => {
      const { data } = await verifier.safeParse("some-token", {
        schema: v.object({
          oid: v.string(),
        }),
      });
      if (data) {
        expectTypeOf(data.payload).toEqualTypeOf<
          {
            oid: string;
          } & JWTPayload
        >();
      }
    });
  });
});
