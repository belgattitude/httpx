import { describe, expect, it } from "vitest";

import type { HttpExceptionParams } from "../../types/HttpExceptionParams";
import { HttpException } from "../HttpException";

describe("HttpException", () => {
  it("should be instance of Error", () => {
    const exception = new HttpException(500);

    expect(exception).toBeInstanceOf(Error);
  });

  it("should be instance of HttpException", () => {
    const exception = new HttpException(500);

    expect(exception).toBeInstanceOf(HttpException);
  });

  it('should default message to "Http exception"', () => {
    const exception = new HttpException(500);

    expect(exception.message).toBe("Http exception");
  });

  it("should have native error properties", () => {
    const exception = new HttpException(500, { message: "test" });

    expect(exception.name).toBe("HttpException");
    expect(exception.message).toBe("test");
    expect(exception.stack).toStrictEqual(expect.any(String));
    expect(exception.cause).toBeUndefined();
  });

  it("should persist statusCode and params", () => {
    const params: HttpExceptionParams = {
      code: "NETWORK_UNAVAILABLE",
      errorId: "nanoid()",
      message: "msg",
      method: "PUT",
      url: "http://localhost",
    };
    const exception = new HttpException(500, params);

    expect(exception.url).toStrictEqual(params.url);
    expect(exception.errorId).toStrictEqual(params.errorId);
    expect(exception.message).toStrictEqual(params.message);
    expect(exception.code).toStrictEqual(params.code);
    expect(exception.method).toStrictEqual(params.method);
    expect(exception.statusCode).toBe(500);
  });

  it("should support sending a cause", () => {
    let exception: HttpException;
    const errorCause = new Error("Origin error");
    try {
      throw errorCause;
    } catch (error) {
      exception = new HttpException(500, {
        cause: error as Error,
      });
    }

    expect(exception.cause).toStrictEqual(errorCause);
    expect((exception.cause as unknown as Error).message).toBe("Origin error");
  });

  describe("structuredClone", () => {
    it("should keep instanceof working on the original exception", () => {
      const exception = new HttpException(500, { message: "boom" });
      structuredClone(exception);

      expect(exception).toBeInstanceOf(HttpException);
      expect(exception.statusCode).toBe(500);
    });

    it("should not be recognized as an HttpException once cloned", () => {
      // structuredClone only keeps name, message, stack and cause of an Error:
      // prototype, statusCode and the (non-enumerable) brand are dropped
      const exception = new HttpException(500, { message: "boom" });
      const cloned = structuredClone(exception);

      expect(cloned).toBeInstanceOf(Error);
      expect(cloned).not.toBeInstanceOf(HttpException);
      expect(cloned.message).toBe("boom");
      expect(cloned.statusCode).toBeUndefined();
    });

    it("should lose name, code, url and other custom properties once cloned", () => {
      const exception = new HttpException(500, {
        code: "ERR_CODE",
        errorId: "id-1",
        message: "boom",
        method: "PUT",
        url: "http://localhost",
      });
      const cloned = structuredClone(exception);

      expect(exception.name).toBe("HttpException");
      expect(cloned.name).toBe("Error");
      expect(cloned.message).toBe("boom");
      expect(cloned.code).toBeUndefined();
      expect(cloned.errorId).toBeUndefined();
      expect(cloned.method).toBeUndefined();
      expect(cloned.url).toBeUndefined();
    });
  });
});
