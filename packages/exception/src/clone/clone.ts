import {
  convertToSerializable,
  createFromSerializable,
} from "../serializer/mapper";

const envelopeKey = "__httpxException" as const;

/**
 * Envelope wrapping a serialized error, so that a revived value can never
 * be confused with a user object that merely looks like a serialized error.
 */
export type CloneableError = {
  [envelopeKey]: ReturnType<typeof convertToSerializable>;
};

const isCloneableError = (value: unknown): value is CloneableError => {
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
 * Prepare a value for structuredClone / postMessage: an Error (native or
 * HttpException) is converted to a serializable envelope, any other value
 * is returned untouched.
 *
 * Only the value itself is inspected: errors nested in objects, arrays,
 * maps... keep the native structuredClone behavior.
 */
export const toCloneable = <T>(value: T): CloneableError | T =>
  value instanceof Error
    ? { [envelopeKey]: convertToSerializable(value) }
    : value;

/**
 * Reverse of toCloneable: an envelope is revived to an Error or HttpException
 * (instanceof works), any other value is returned untouched.
 *
 * @throws {SerializerError} when an envelope holds an invalid payload
 */
export const reviveFromCloneable = (value: unknown): unknown =>
  isCloneableError(value) ? createFromSerializable(value[envelopeKey]) : value;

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
