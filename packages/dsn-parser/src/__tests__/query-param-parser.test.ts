import { parseQueryParams } from "../query-param-parser";

describe("parseQueryParams", () => {
  it("should parse number, booleans and set true for undefined values", () => {
    const qp = "kNumeric=1&kTrue=true&kFalse=false&kUndefined&kString=hello";

    expect(
      parseQueryParams(qp, {
        parseBooleans: true,
        parseNumbers: true,
        setTrueForUndefinedValues: true,
      })
    ).toStrictEqual({
      kFalse: false,
      kNumeric: 1,
      kString: "hello",
      kTrue: true,
      kUndefined: true,
    });
  });

  it("should decode encore uri values", () => {
    expect(
      parseQueryParams(
        "kEncoded=%D1%88%D0%B5%D0%BB%D0%BB%D1%8B&kQuestion=test%3F"
      )
    ).toStrictEqual({
      kEncoded: "шеллы",
      kQuestion: "test?",
    });
  });

  it("should set null if setTrueForUndefinedValues is false", () => {
    expect(
      parseQueryParams("kUndefined", {
        setTrueForUndefinedValues: false,
      })
    ).toStrictEqual({
      kUndefined: null,
    });
  });

  it("should left number untouched if parseNumbers is false", () => {
    expect(
      parseQueryParams("kNumeric=1", {
        parseNumbers: false,
      })
    ).toStrictEqual({
      kNumeric: "1",
    });
  });

  it("should left boolean untouched if parseBooleans is false", () => {
    expect(
      parseQueryParams("kTrue=true&kFalse=false", {
        parseBooleans: false,
      })
    ).toStrictEqual({
      kFalse: "false",
      kTrue: "true",
    });
  });

  it("should keep the = of the values", () => {
    expect(parseQueryParams("token=YWJjZA==&a=b=1&empty=")).toStrictEqual({
      a: "b=1",
      empty: "",
      token: "YWJjZA==",
    });
  });

  it.each([
    ["0", 0],
    ["-12", -12],
    ["9007199254740991", 9_007_199_254_740_991],
  ])("should convert %s to a number", (value, expected) => {
    expect(parseQueryParams(`k=${value}`)).toStrictEqual({ k: expected });
  });

  it.each([
    "007",
    "-0",
    "1234567890123456789",
    "9007199254740993",
    "1.5",
    "+1",
  ])("should not convert %s to a number", (value) => {
    expect(parseQueryParams(`k=${value}`)).toStrictEqual({ k: value });
  });

  it("should honour default options", () => {
    const qp = "kNumeric=1&kTrue=true&kFalse=false&kUndefined&kString=hello";

    expect(
      parseQueryParams(qp, {
        parseBooleans: true,
        parseNumbers: true,
        setTrueForUndefinedValues: true,
      })
    ).toStrictEqual(parseQueryParams(qp));
  });
});
