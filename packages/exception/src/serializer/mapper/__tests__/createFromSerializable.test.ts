import { describe, expect, it } from "vitest";

import { HttpException } from "../../../base";
import { HttpBadRequest, HttpUnprocessableEntity } from "../../../client";
import { isHttpException } from "../../../typeguards/isHttpException";
import { convertToSerializable } from "../convertToSerializable";
import { createFromSerializable } from "../createFromSerializable";

describe("createFromSerializable", () => {
  describe("when an http exception is given", () => {
    const httpExceptions: [label: string, error: HttpException][] = [
      ["simple", new HttpException(500)],
      ["withMsg", new HttpException(500, "msg")],
      [
        "withFullParams",
        new HttpException(500, {
          code: "NETWORK_UNAVAILABLE",
          errorId: "nanoid()",
          message: "msg",
          method: "PUT",
          url: "http://localhost",
        }),
      ],
      [
        "withCause",
        new HttpException(500, {
          cause: new HttpException(500, "msg"),
        }),
      ],
      [
        "HttpBadRequest",
        new HttpBadRequest({
          cause: new EvalError(),
          message: "msg",
          url: "http://",
        }),
      ],
    ];

    it.each(httpExceptions)(
      "should give the same after serialization (%s)",
      (label, err) => {
        const converted = createFromSerializable(convertToSerializable(err));

        expect(converted).toStrictEqual(err);
        expect((converted as HttpException)?.url).toStrictEqual(err.url);
        expect((converted as HttpException)?.method).toStrictEqual(err.method);
        expect((converted as HttpException)?.errorId).toStrictEqual(
          err.errorId
        );
        expect((converted as HttpException)?.code).toStrictEqual(err.code);
      }
    );
  });

  it("deserialize issues of HttpUnprocessableEntity", () => {
    const e422 = new HttpUnprocessableEntity({
      issues: [
        {
          code: "invalid_email",
          message: "Invalid email",
          path: "email",
        },
        {
          code: "empty_string",
          message: "Invalid address",
          path: ["addresses", 0, "line1"],
        },
      ],
      message: "Validation failed",
    });

    const converted = createFromSerializable(convertToSerializable(e422));

    expect(converted).toStrictEqual(e422);
    expect((converted as HttpUnprocessableEntity)?.issues).toStrictEqual(
      e422.issues
    );
  });

  describe("when native error is given", () => {
    const natives: [label: string, err: Error][] = [
      ["ErrorSimpleRange", new RangeError()],
      ["ErrorSimple", new Error()],
      ["ErrorSimpleRange", new RangeError()],
      ["ErrorSimpleEval", new EvalError()],
      ["ErrorMsg", new Error("msg")],
      [
        "ErrorMsg",
        new Error("msg", {
          cause: new Error("msg"),
        }),
      ],
    ];

    it.each(natives)(
      "should give the same after serialization (%s)",
      (label, err) => {
        const converted = createFromSerializable(convertToSerializable(err));

        expect(converted).toStrictEqual(err);
      }
    );

    it.each([
      Error,
      EvalError,
      RangeError,
      ReferenceError,
      SyntaxError,
      TypeError,
      URIError,
    ])("should restore the native error class (%o)", (errorCls) => {
      const converted = createFromSerializable(
        convertToSerializable(new errorCls("msg"))
      );

      expect(converted).toBeInstanceOf(errorCls);
      expect(converted.constructor).toBe(errorCls);
      expect(converted.name).toBe(errorCls.name);
    });
  });

  describe("when non native error is given", () => {
    class NonNativeError extends Error {
      constructor(
        message: string,
        params?: {
          cause?: Error;
        }
      ) {
        super(message, params);
        Object.setPrototypeOf(this, NonNativeError.prototype);
        this.name = "NonNativeError";
      }
    }

    it("should fallback to default Error", () => {
      const e = new NonNativeError("msg", {
        cause: new Error("cause"),
      });
      const converted = createFromSerializable(convertToSerializable(e));

      expect(converted).toBeInstanceOf(Error);
      expect(converted.name).toBe("Error");
      expect(converted.message).toStrictEqual(e.message);
      expect(converted.cause).toStrictEqual(e.cause);
    });
  });

  describe("when a non error is given", () => {
    it("switch to build-in Error with custom message", () => {
      const e = new Date() as unknown as Error;
      const converted = createFromSerializable(convertToSerializable(e));

      expect(converted.name).toBe("Error");
      expect(converted.message).toBe(
        `Can't serialize error at runtime. Received 'object'`
      );
    });
  });

  describe("testing includeStack param", () => {
    type CaseParams = {
      err: HttpException | Error;
      includeStack: boolean | undefined;
      expectedReturnType: "undefined" | "string";
    };
    const createCase = ({
      err,
      includeStack,
      expectedReturnType,
    }: CaseParams): [label: string, params: CaseParams] => {
      const exceptionType = isHttpException(err)
        ? "HttpException"
        : "NativeError";
      return [
        `{ includeStack: ${includeStack} } with '${exceptionType}' should return '${expectedReturnType}'`,
        {
          err,
          includeStack,
          expectedReturnType,
        },
      ];
    };

    const eachCases: ReturnType<typeof createCase>[] = [
      createCase({
        err: new HttpException(500),
        includeStack: undefined,
        expectedReturnType: "undefined",
      }),
      createCase({
        err: new HttpException(500),
        includeStack: false,
        expectedReturnType: "undefined",
      }),
      createCase({
        err: new HttpException(500),
        includeStack: true,
        expectedReturnType: "string",
      }),
      createCase({
        err: new Error("Err !"),
        includeStack: undefined,
        expectedReturnType: "undefined",
      }),
      createCase({
        err: new Error("Err !"),
        includeStack: false,
        expectedReturnType: "undefined",
      }),
      createCase({
        err: new Error("Err !"),
        includeStack: true,
        expectedReturnType: "string",
      }),
    ] as const satisfies ReturnType<typeof createCase>[];

    describe("when initial error has a stack", () => {
      it.each(eachCases)('"%s"', (_label, caseParams) => {
        const { includeStack, err, expectedReturnType } = caseParams;
        const serialized = convertToSerializable(err, {
          includeStack: true,
        });
        const converted = createFromSerializable(serialized, {
          includeStack,
        });
        const { stack } = converted;

        expect(stack).toBeTypeOf(expectedReturnType);
      });
    });

    describe("when initial error has an undefined stack", () => {
      it.each(eachCases)('"%s"', (_label, caseParams) => {
        const { includeStack, err, expectedReturnType } = caseParams;
        const serialized = convertToSerializable(err, {
          includeStack: false,
        });
        const converted = createFromSerializable(serialized, {
          includeStack,
        });
        const { stack } = converted;

        expect(stack).toBeTypeOf(expectedReturnType);
      });
    });
  });

  describe("when the serializable form went through structuredClone", () => {
    it("should revive an instanceof working exception", () => {
      const original = new HttpUnprocessableEntity({
        code: "ERR_CODE",
        message: "msg",
        url: "http://localhost",
      });
      const cloned = structuredClone(convertToSerializable(original));
      const revived = createFromSerializable(cloned);

      expect(revived).toBeInstanceOf(HttpUnprocessableEntity);
      expect(revived).toBeInstanceOf(HttpException);
      expect(revived).toBeInstanceOf(Error);
      expect(isHttpException(revived)).toBe(true);
      expect((revived as HttpException).statusCode).toBe(422);
      expect((revived as HttpException).message).toBe("msg");
      expect((revived as HttpException).code).toBe("ERR_CODE");
      expect((revived as HttpException).url).toBe("http://localhost");
    });
  });

  describe("when the serializable form is sent through a MessageChannel", () => {
    it("should revive an instanceof working exception", async () => {
      const { port1, port2 } = new MessageChannel();
      const original = new HttpUnprocessableEntity({
        code: "ERR_CODE",
        message: "msg",
      });
      // oxlint-disable-next-line promise/avoid-new
      const received = new Promise<unknown>((resolve) => {
        port2.addEventListener(
          "message",
          (e) => {
            resolve(e.data);
          },
          { once: true }
        );
        port2.start();
      });
      port1.postMessage(convertToSerializable(original));
      const revived = createFromSerializable(
        (await received) as ReturnType<typeof convertToSerializable>
      );
      port1.close();
      port2.close();

      expect(revived).toBeInstanceOf(HttpUnprocessableEntity);
      expect(revived).toBeInstanceOf(HttpException);
      expect(isHttpException(revived)).toBe(true);
      expect((revived as HttpException).statusCode).toBe(422);
      expect((revived as HttpException).code).toBe("ERR_CODE");
    });
  });

  describe("AggregateError", () => {
    it("should round-trip an AggregateError with its errors and cause", () => {
      const original = new AggregateError(
        [new HttpBadRequest(), new TypeError("bad"), "plain string"],
        "many",
        { cause: new RangeError("root") }
      );
      const revived = createFromSerializable(
        structuredClone(convertToSerializable(original))
      ) as AggregateError;

      expect(revived).toBeInstanceOf(AggregateError);
      expect(revived.message).toBe("many");
      expect(revived.cause).toBeInstanceOf(RangeError);
      expect(revived.errors).toHaveLength(3);
      expect(revived.errors[0]).toBeInstanceOf(HttpBadRequest);
      expect(revived.errors[1]).toBeInstanceOf(TypeError);
      expect((revived.errors[2] as Error).message).toBe("plain string");
    });

    it("should revive an AggregateError without errors", () => {
      const revived = createFromSerializable({
        __type: "NativeError",
        message: "none",
        name: "AggregateError",
      }) as AggregateError;

      expect(revived).toBeInstanceOf(AggregateError);
      expect(revived.errors).toStrictEqual([]);
    });
  });
});
