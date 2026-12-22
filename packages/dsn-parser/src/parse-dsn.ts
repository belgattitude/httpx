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

const driverPrefix = /^[\w+-]{1,40}:\/\//;
const userPrefix = /^[^/:]{0,200}/;
const passwordPrefix = /^.{0,200}/;
const suffixRegexp =
  /^(?::(?<port>\d+)?)?(?:\/(?<db>[\w#$.@-]+))?(?:\?(?<params>.{1,1000}))?$/;

const parseComponents = (dsn: string) => {
  const prefix = driverPrefix.exec(dsn)?.[0];
  if (prefix === undefined) {
    return undefined;
  }
  const body = dsn.slice(prefix.length);
  const userLimit = userPrefix.exec(body)?.[0].length ?? 0;
  const passStart = body[userLimit] === ":" ? userLimit + 1 : Infinity;
  const passLimit =
    passStart === Infinity
      ? 0
      : passStart +
        (passwordPrefix.exec(body.slice(passStart))?.[0].length ?? 0);

  let hostBoundary = body.length;
  let validHostBoundary = true;
  let queryBoundary = Infinity;
  let queryLength = 0;
  let query = false;
  let database = false;
  let portBody = true;

  // Scan each suffix once. Remember whether a colon, slash or question mark
  // can end the host, so credential separators never trigger a second scan.
  for (let i = body.length - 1; i >= 0; i--) {
    const char = body.charAt(i);
    const pathHere = char === "/" && database;
    const queryHere = char === "?" && queryLength > 0 && queryLength <= 1000;
    if (char === ":" || char === "/") {
      hostBoundary = i;
      validHostBoundary = char === ":" ? portBody : pathHere;
      queryBoundary = Infinity;
    } else {
      let end = queryBoundary;
      if (end - i > 200) {
        end = validHostBoundary && hostBoundary - i <= 200 ? hostBoundary : 0;
      }
      const separator = i - 1;
      // Preserve the greedy password and username, then try without credentials.
      if (
        end > 0 &&
        (i === 0 ||
          (body[separator] === "@" &&
            (separator <= userLimit ||
              (separator >= passStart && separator <= passLimit))))
      ) {
        const hasPassword = i > passStart;
        const userEnd = hasPassword ? passStart - 1 : separator;
        return {
          driver: prefix.slice(0, -3),
          user: userEnd > 0 ? body.slice(0, userEnd) : undefined,
          pass: hasPassword ? body.slice(passStart, separator) : undefined,
          host: body.slice(i, end),
          ...suffixRegexp.exec(body.slice(end))?.groups,
        };
      }
      if (queryHere) {
        queryBoundary = i;
      }
    }
    database =
      /[\w#$.@-]/.test(char) && (database || query || i + 1 === body.length);
    portBody = queryHere || pathHere || (/\d/.test(char) && portBody);
    query = queryHere;
    queryLength = /[\r\n\u2028\u2029]/.test(char) ? Infinity : queryLength + 1;
  }

  return undefined;
};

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
  const components = parseComponents(dsn);
  if (!components) {
    return createErrorResult("PARSE_ERROR");
  }
  const parsed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(components)) {
    if (typeof value === "string") {
      switch (key) {
        case "driver": {
          parsed.driver = lowercaseDriver ? value.toLowerCase() : value;
          break;
        }
        case "port": {
          parsed.port = Number.parseInt(value, 10);
          break;
        }
        case "params": {
          parsed.params = parseQueryParams(value);
          break;
        }
        default: {
          parsed[key] = value;
        }
      }
    }
  }
  const val = removeUndefined(
    mergeDsnOverrides(parsed as ParsedDsn, overrides)
  ) as ParsedDsn;
  if (
    val?.port !== undefined &&
    Boolean(val.port) &&
    !isValidNetworkPort(val.port)
  ) {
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
