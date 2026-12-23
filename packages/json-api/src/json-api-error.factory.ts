import { type HttpException, isHttpException } from "@httpx/exception";

import type { JsonApiError } from "./json-api-response.types";

export class JsonApiErrorFactory {
  /**
   * Create a json-api error from a caught value, see fromHttpException.
   */
  static readonly fromCatchVariable = (
    error: unknown,
    defaultHttpStatus = 500
  ): JsonApiError => {
    const e =
      typeof error === "string" || error instanceof Error
        ? error
        : `Unknown error (type of catched variable: ${typeof error})`;
    return JsonApiErrorFactory.fromHttpException(e, defaultHttpStatus);
  };

  /**
   * Create a json-api error from an exception.
   *
   * The title is the message of an HttpException, or the given string. For the
   * other errors, it's their message with a status below 500, and "Server
   * error" otherwise: their message isn't meant for the client.
   */
  static readonly fromHttpException = (
    exception: Error | HttpException | string,
    /** fallback http status if it can't be inferred from exception */
    defaultHttpStatus = 500
  ): JsonApiError => {
    if (typeof exception === "string") {
      return {
        status: defaultHttpStatus,
        title: exception,
      };
    }
    if (isHttpException(exception)) {
      return {
        status: exception.statusCode,
        title: exception.message,
      };
    }
    const { status, statusCode } = exception as Partial<
      Record<"status" | "statusCode", number>
    >;
    const httpStatus = status ?? statusCode ?? defaultHttpStatus;
    return {
      status: httpStatus,
      // The message of an unexpected error can contain internal details, ie:
      // the address of a database
      title:
        httpStatus < 500 && exception.message !== ""
          ? exception.message
          : "Server error",
    };
  };
}
