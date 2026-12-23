import type {
  ParsedDsn,
  ParseDsnOptions,
  ParserResult,
} from "./dsn-parser.type";
import {
  createErrorResult,
  isNonEmptyString,
  isValidNetworkPort,
  mergeDsnOverrides,
  removeUndefined,
} from "./dsn-parser.util";
import { parseQueryParams } from "./query-param-parser";

// - The host excludes `?` and `@`, otherwise malformed dsn trigger excessive backtracking
// - The user and password can't contain `?name=`, whatever the characters
//   of the name (i.e. `?filter[mail]=`), otherwise an `@` in the query
//   would be taken for the end of the credentials, and what follows for the host
const dsnRegexp =
  /^(?<driver>[\w+-]{1,40}):\/\/((?<user>((?!\?[^?@=]+=)[^/:]){1,200})?(:(?<pass>((?!\?[^?@=]+=).){0,200}))?@)?(?<host>[^/:?@]{1,200}?)(:(?<port>\d+)?)?(\/(?<db>[\w#$.@-]+))?(\?(?<params>.{1,1000}))?$/;

const defaultOptions = {
  lowercaseDriver: false,
  overrides: {},
} as const satisfies ParseDsnOptions;

export const parseDsn = (
  dsn: unknown,
  options?: ParseDsnOptions
): ParserResult => {
  if (!isNonEmptyString(dsn)) {
    return createErrorResult(
      typeof dsn === "string" ? "EMPTY_DSN" : "INVALID_ARGUMENT"
    );
  }
  const opts = { ...defaultOptions, ...options };
  // oxlint-disable-next-line typescript/no-useless-default-assignment -- js callers may pass `overrides: undefined`
  const { lowercaseDriver, overrides = {} } = opts;
  const matches = dsnRegexp.exec(dsn);
  if (!matches?.groups) {
    return createErrorResult("PARSE_ERROR");
  }
  const parsed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(matches.groups)) {
    if (typeof value === "string") {
      parsed[key] = value;
      if (key === "driver" && lowercaseDriver) {
        parsed[key] = value.toLowerCase();
      }
      if (key === "port") {
        parsed[key] = Number.parseInt(value, 10);
      }
      if (key === "params") {
        try {
          parsed[key] = parseQueryParams(value);
        } catch {
          // Malformed percent-encoding, i.e. `?name=%zz`
          return createErrorResult("PARSE_ERROR");
        }
      }
    }
  }
  const val = removeUndefined(
    mergeDsnOverrides(parsed as ParsedDsn, overrides)
  ) as ParsedDsn;
  // oxlint-disable-next-line typescript/no-non-null-assertion -- not undefined after Boolean()
  if (Boolean(val.port) && !isValidNetworkPort(val.port!)) {
    return createErrorResult(
      "INVALID_PORT",
      `Invalid port: ${val.port as unknown as number}`
    );
  }
  return {
    success: true,
    value: val,
  };
};
