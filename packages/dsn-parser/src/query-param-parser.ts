import { isParsableNumber } from "./dsn-parser.util";

type ParseQueryParamsOptions = {
  parseBooleans?: boolean;
  parseNumbers?: boolean;
  setTrueForUndefinedValues?: boolean;
};

const defaultOptions = {
  parseBooleans: true,
  parseNumbers: true,
  setTrueForUndefinedValues: true,
};

export const parseQueryParams = (
  queryParams: string,
  options?: ParseQueryParamsOptions
): Record<string, boolean | null | number | string> => {
  const { parseBooleans, parseNumbers, setTrueForUndefinedValues } = {
    ...defaultOptions,
    ...options,
  };
  const defaultValue = setTrueForUndefinedValues ? true : null;
  const parts = queryParams.split("&").filter((v) => v.trim().length > 0);
  const entries: [string, boolean | null | number | string][] = [];
  for (const keyValuePair of parts) {
    // The value can contain some `=`, i.e. base64
    const [key, ...rest] = keyValuePair.split("=") as [string, ...string[]];
    const value = rest.join("=");
    let val;
    if (rest.length > 0) {
      if (parseNumbers && isParsableNumber(value)) {
        val = Number.parseInt(value, 10);
      } else {
        val =
          parseBooleans && ["false", "true"].includes(value)
            ? value === "true"
            : decodeURIComponent(value);
      }
    } else {
      val = defaultValue;
    }
    entries.push([key, val]);
  }
  // Object.fromEntries defines own properties (like the former spread), a "__proto__" key can't touch the prototype
  return Object.fromEntries(entries);
};
