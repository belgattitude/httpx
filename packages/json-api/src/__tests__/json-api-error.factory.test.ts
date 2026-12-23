import {
  HttpInternalServerError,
  HttpNotFound,
  HttpServiceUnavailable,
} from "@httpx/exception";

import { JsonApiErrorFactory } from "../json-api-error.factory";

const withProps = (message: string, props: Record<string, unknown>) =>
  Object.assign(new Error(message || undefined), props);

describe("JsonApiErrorFactory", () => {
  const { fromCatchVariable, fromHttpException } = JsonApiErrorFactory;

  it.each<[Error, number, string]>([
    [new HttpNotFound("Unknown user"), 404, "Unknown user"],
    [new HttpInternalServerError("Try later"), 500, "Try later"],
    [new HttpServiceUnavailable("Maintenance"), 503, "Maintenance"],
  ])("should keep the message of an HttpException: %s", (e, status, title) => {
    expect(fromHttpException(e)).toStrictEqual({ status, title });
    expect(fromCatchVariable(e)).toStrictEqual({ status, title });
  });

  it.each([
    new Error("connect ECONNREFUSED 10.0.0.3:5432"),
    new TypeError("x is not a function"),
    withProps("connect ECONNREFUSED 10.0.0.3:5432", { status: 500 }),
  ])("should not give the message of an unexpected error: %s", (e) => {
    const expected = { status: 500, title: "Server error" };

    expect(fromCatchVariable(e)).toStrictEqual(expected);
    expect(fromHttpException(e)).toStrictEqual(expected);
  });

  it("should give the message of an error with a client status", () => {
    expect(
      fromCatchVariable(withProps("Invalid email", { status: 422 }))
    ).toStrictEqual({ status: 422, title: "Invalid email" });
    expect(
      fromCatchVariable(withProps("Not here", { statusCode: 404 }))
    ).toStrictEqual({ status: 404, title: "Not here" });
    expect(fromCatchVariable(new Error("Invalid email"), 422)).toStrictEqual({
      status: 422,
      title: "Invalid email",
    });
  });

  it("should always have a title", () => {
    expect(fromCatchVariable(withProps("", {}), 400).title).not.toBe("");
    expect(fromCatchVariable("Oops")).toStrictEqual({
      status: 500,
      title: "Oops",
    });
    expect(fromCatchVariable({})).toStrictEqual({
      status: 500,
      title: "Unknown error (type of catched variable: object)",
    });
  });
});
