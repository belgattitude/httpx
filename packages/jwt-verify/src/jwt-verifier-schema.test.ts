import type { StandardSchemaV1 } from "@standard-schema/spec";
import * as v from "valibot";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as z from "zod";

import { createFakeOidcProvider } from "../test/create-fake-oidc-provider";
import { SchemaValidationError } from "./error/schema-validation-error";
import { JwtVerifier } from "./jwt-verifier";

type AdminResult = StandardSchemaV1.Result<{ role: "admin" }>;

const validateAdmin = (payload: unknown): AdminResult =>
  (payload as { role?: string }).role === "admin"
    ? { value: { role: "admin" } }
    : { issues: [{ message: "Not an admin" }] };

const createSchema = (
  validate: (payload: unknown) => AdminResult | Promise<AdminResult>
): StandardSchemaV1<unknown, { role: "admin" }> => {
  return {
    "~standard": { version: 1, vendor: "test", validate },
  };
};

describe("JwtVerifier schema validation", () => {
  let provider: Awaited<ReturnType<typeof createFakeOidcProvider>>;

  beforeAll(async () => {
    provider = await createFakeOidcProvider();
    vi.stubGlobal("fetch", provider.fetch);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  describe("schema given to the constructor", () => {
    const schema = v.object({ role: v.literal("admin") });

    it("should be enforced by safeParse", async () => {
      const verifier = new JwtVerifier({ ...provider.options, schema });

      const rejected = await verifier.safeParse(
        await provider.signToken({ role: "guest" })
      );

      expect(rejected.error).toBeInstanceOf(SchemaValidationError);
      expect(rejected.data).toBeUndefined();

      const accepted = await verifier.safeParse(
        await provider.signToken({ role: "admin", other: 1 })
      );

      expect(accepted.error).toBeUndefined();
      expect(accepted.data?.payload).toStrictEqual({ role: "admin" });
    });

    it("should be overridden by the schema given to safeParse", async () => {
      const verifier = new JwtVerifier({ ...provider.options, schema });

      const { data, error } = await verifier.safeParse(
        await provider.signToken({ role: "guest" }),
        { schema: v.object({ role: v.literal("guest") }) }
      );

      expect(error).toBeUndefined();
      expect(data?.payload).toStrictEqual({ role: "guest" });
    });
  });

  it.each([null, undefined])(
    "should not return the unvalidated payload when the schema returns %s",
    async (value) => {
      const verifier = new JwtVerifier(provider.options);

      const { data, error } = await verifier.safeParse(
        await provider.signToken({ role: "guest" }),
        {
          schema: v.pipe(
            v.looseObject({}),
            v.transform(() => value)
          ),
        }
      );

      expect(error).toBeUndefined();
      expect(data?.payload).toBe(value);
      expect(data?.rawPayload).toMatchObject({ role: "guest" });
    }
  );

  describe("schema given to safeParse", () => {
    it.each([
      ["zod", z.object({ role: z.literal("admin") })],
      [
        "async zod",
        z.object({
          role: z.string().refine((role) => Promise.resolve(role === "admin")),
        }),
      ],
      ["valibot", v.object({ role: v.literal("admin") })],
      [
        "async valibot",
        v.objectAsync({
          role: v.pipeAsync(
            v.string(),
            v.checkAsync((role) => Promise.resolve(role === "admin"))
          ),
        }),
      ],
      ["a sync validator", createSchema(validateAdmin)],
      [
        "a validator returning a promise",
        createSchema((payload) => Promise.resolve(validateAdmin(payload))),
      ],
      [
        // i.e. promises of another realm, or when the global Promise is replaced
        "a validator returning a promise that isn't an instance of Promise",
        createSchema((payload) => {
          const promise = Promise.resolve(validateAdmin(payload));
          return {
            // oxlint-disable-next-line unicorn/no-thenable -- what's being tested
            then: promise.then.bind(promise),
          } as Promise<AdminResult>;
        }),
      ],
    ] satisfies [string, StandardSchemaV1][])(
      "should enforce the schema with %s",
      async (_, schema) => {
        const verifier = new JwtVerifier(provider.options);

        const rejected = await verifier.safeParse(
          await provider.signToken({ role: "guest" }),
          { schema }
        );

        expect(rejected.error).toBeInstanceOf(SchemaValidationError);
        expect(rejected.data).toBeUndefined();

        const accepted = await verifier.safeParse(
          await provider.signToken({ role: "admin", other: 1 }),
          { schema }
        );

        expect(accepted.error).toBeUndefined();
        expect(accepted.data?.payload).toStrictEqual({ role: "admin" });
        expect(accepted.data?.rawPayload).toMatchObject({ other: 1 });
      }
    );
  });
});
