import {
  type ErrorReasons,
  errorReasons,
  type ParsedDsn,
  type ParseDsnOptions,
  type ParserErrorResult,
} from "./dsn-parser.type";

export const createErrorResult = (
  reason: ErrorReasons,
  msg?: string
): ParserErrorResult => {
  return {
    message: msg ?? errorReasons[reason],
    reason,
    success: false,
  };
};

export const isNonEmptyString = (
  value: unknown,
  trim = true
): value is string =>
  typeof value === "string" && (trim ? value.trim() : value).length > 0;

/**
 * Whether a string can be converted to a number and back without changes,
 * i.e. not "007" or an integer with too many digits.
 */
export const isParsableNumber = (value: string): boolean =>
  Number.isSafeInteger(+value) && String(+value) === value;

type ValidNetworkPort = number;

export const isValidNetworkPort = (port: number): port is ValidNetworkPort =>
  port < 65_536 && port > 0;

export const removeUndefined = (
  obj: Record<string, unknown>
): Record<string, unknown> => {
  const definedObj: Record<string, unknown> = {};
  for (const key in obj) {
    if (obj[key] !== undefined) {
      definedObj[key] = obj[key];
    }
  }
  return definedObj;
};

export const mergeDsnOverrides = (
  parsedDsn: ParsedDsn,
  overrides: Exclude<ParseDsnOptions["overrides"], undefined>
): ParsedDsn => {
  const merged: Record<string, unknown> = {};
  const { params, ...restDsn } = parsedDsn;
  for (const [key, value] of Object.entries(restDsn)) {
    merged[key] =
      key in overrides ? (overrides as Record<string, unknown>)[key] : value;
  }
  merged.params = params;
  return merged as unknown as ParsedDsn;
};
