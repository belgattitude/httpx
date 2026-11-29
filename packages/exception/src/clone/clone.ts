import { maxCauseDepth } from "../serializer/constants";
import {
  convertToSerializable,
  createFromSerializable,
} from "../serializer/mapper";

const envelopeKey = "__httpxException" as const;
const escapedKey = "__escaped" as const;
const causeKey = "__cause" as const;

type Serialized = ReturnType<typeof convertToSerializable>;

/**
 * Serialized error with, for causes that are not errors (ie: a plain object
 * { code: 'ECONNRESET' }), the raw cause value. As structuredClone does natively,
 * the value must be cloneable.
 */
type SerializedWithCauses = Serialized & {
  [causeKey]?: { value: unknown };
  cause?: SerializedWithCauses;
};

/**
 * Envelope wrapping a serialized error, so that a revived value can never
 * be confused with a user object that merely looks like a serialized error.
 * A user object shaped like an envelope is itself wrapped in an escaping
 * envelope ({ [envelopeKey]: { __escaped: value } }).
 */
export type CloneableError = {
  [envelopeKey]: Serialized | { [escapedKey]: unknown };
};

const isEnvelopeShaped = (value: unknown): value is CloneableError => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    keys.length === 1 &&
    keys[0] === envelopeKey &&
    typeof (value as CloneableError)[envelopeKey] === "object" &&
    (value as CloneableError)[envelopeKey] !== null
  );
};

/**
 * The serializer only keeps causes that are errors: carry the other ones
 * alongside, walking the error and its serialized form in parallel.
 */
const attachCauses = (
  error: Error,
  payload: SerializedWithCauses,
  depth: number
): void => {
  if (depth >= maxCauseDepth) {
    return;
  }
  const cause: unknown = error.cause;
  if (cause instanceof Error) {
    if (payload.cause !== undefined) {
      attachCauses(cause, payload.cause, depth + 1);
    }
  } else if (cause !== undefined) {
    payload[causeKey] = { value: cause };
  }
};

const restoreCauses = (
  error: Error,
  payload: SerializedWithCauses,
  depth: number
): void => {
  if (depth >= maxCauseDepth || typeof payload !== "object") {
    return;
  }
  const carried: unknown = Object.hasOwn(payload, causeKey)
    ? payload[causeKey]
    : undefined;
  if (typeof carried === "object" && carried !== null && "value" in carried) {
    Object.defineProperty(error, "cause", {
      configurable: true,
      enumerable: false,
      value: carried.value,
      writable: true,
    });
  } else if (
    error.cause instanceof Error &&
    typeof payload.cause === "object" &&
    payload.cause !== null
  ) {
    restoreCauses(error.cause, payload.cause, depth + 1);
  }
};

/**
 * Prepare a value for structuredClone / postMessage: an Error (native or
 * HttpException) is converted to a serializable envelope, any other value
 * is returned untouched (an object that looks like an envelope is escaped).
 *
 * Only the value itself is inspected: errors nested in objects, arrays,
 * maps... keep the native structuredClone behavior.
 */
export const toCloneable = <T>(value: T): CloneableError | T => {
  if (value instanceof Error) {
    const payload: SerializedWithCauses = convertToSerializable(value);
    attachCauses(value, payload, 0);
    return { [envelopeKey]: payload };
  }
  return isEnvelopeShaped(value)
    ? { [envelopeKey]: { [escapedKey]: value } }
    : value;
};

/**
 * Reverse of toCloneable: an envelope is revived to an Error or HttpException
 * (instanceof works), any other value is returned untouched.
 *
 * @throws {SerializerError} when an envelope holds an invalid payload
 */
export const reviveFromCloneable = (value: unknown): unknown => {
  if (!isEnvelopeShaped(value)) {
    return value;
  }
  const payload = value[envelopeKey];
  if (Object.hasOwn(payload, escapedKey)) {
    return (payload as { [escapedKey]: unknown })[escapedKey];
  }
  const error = createFromSerializable(payload as Serialized);
  restoreCauses(error, payload as SerializedWithCauses, 0);
  return error;
};

/**
 * structuredClone that preserves HttpException (and native errors) classes
 * when the value is an Error. Other values behave like structuredClone.
 */
export const cloneWithErrors = <T>(
  value: T,
  options?: StructuredSerializeOptions
): T => reviveFromCloneable(structuredClone(toCloneable(value), options)) as T;

/**
 * postMessage that serializes the value when it is an Error, other values
 * are posted as-is. Works with anything exposing postMessage (MessagePort,
 * Worker, BroadcastChannel, Window...). Extra arguments (transfer, options,
 * targetOrigin) are forwarded.
 */
export const postMessageWithErrors = <A extends unknown[]>(
  target: { postMessage: (message: unknown, ...args: A) => void },
  value: unknown,
  ...args: A
): void => {
  target.postMessage(toCloneable(value), ...args);
};

/**
 * Revive the data of a received message (reverse of postMessageWithErrors).
 * Accepts a MessageEvent or any object with a data property.
 */
export const reviveMessageData = <T = unknown>(event: { data: unknown }): T =>
  reviveFromCloneable(event.data) as T;
