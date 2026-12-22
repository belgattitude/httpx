import { describe, expect, it } from "vitest";

import { HttpException } from "../../base";
import { HttpNotFound, HttpUnprocessableEntity } from "../../client";
import { SerializerError } from "../../serializer";
import { isHttpException } from "../../typeguards/isHttpException";
import {
  cloneWithErrors,
  postMessageWithErrors,
  reviveFromCloneable,
  reviveMessageData,
  toCloneable,
} from "../clone";

const receive = async (
  send: (port: MessagePort) => void
): Promise<MessageEvent> => {
  const { port1, port2 } = new MessageChannel();
  // oxlint-disable-next-line promise/avoid-new
  const received = new Promise<MessageEvent>((resolve) => {
    port2.addEventListener("message", resolve, { once: true });
    port2.start();
  });
  send(port1);
  const event = await received;
  port1.close();
  port2.close();
  return event;
};

describe("clone", () => {
  describe("cloneWithErrors", () => {
    it("should keep instanceof and fields of an HttpException", () => {
      const error = new HttpUnprocessableEntity({
        code: "ERR_CODE",
        message: "msg",
        url: "http://localhost",
      });
      const cloned = cloneWithErrors(error);

      expect(cloned).not.toBe(error);
      expect(cloned).toBeInstanceOf(HttpUnprocessableEntity);
      expect(cloned).toBeInstanceOf(HttpException);
      expect(isHttpException(cloned)).toBe(true);
      expect(cloned.statusCode).toBe(422);
      expect(cloned.code).toBe("ERR_CODE");
      expect(cloned.url).toBe("http://localhost");
    });

    it("should keep native errors and nested HttpException causes", () => {
      const cloned = cloneWithErrors(
        new TypeError("bad", { cause: new HttpNotFound() })
      );

      expect(cloned).toBeInstanceOf(TypeError);
      expect(cloned.cause).toBeInstanceOf(HttpNotFound);
    });

    it("should behave like structuredClone for other values", () => {
      const value = { date: new Date(0), list: [1, 2], map: new Map([[1, 2]]) };
      const cloned = cloneWithErrors(value);

      expect(cloned).not.toBe(value);
      expect(cloned).toStrictEqual(structuredClone(value));
      expect(cloneWithErrors("str")).toBe("str");
      expect(cloneWithErrors(null)).toBeNull();
    });

    it("should not touch errors nested in other values (native behavior)", () => {
      const cloned = cloneWithErrors({ error: new HttpNotFound() });

      expect(cloned.error).not.toBeInstanceOf(HttpNotFound);
    });

    it("should return objects shaped like the envelope untouched", () => {
      for (const value of [
        { __httpxException: { name: "Nope" } },
        { __httpxException: { __escaped: 1 } },
        {
          __httpxException: {
            __type: "NativeError",
            message: "m",
            name: "Error",
          },
        },
        { __httpxException: { __httpxException: { name: "Nope" } } },
      ]) {
        expect(cloneWithErrors(value)).toStrictEqual(value);
      }
    });

    it("should keep non-Error causes", () => {
      const cloned = cloneWithErrors(
        new Error("failed", { cause: { code: "ECONNRESET" } })
      );

      expect(cloned.cause).toStrictEqual({ code: "ECONNRESET" });
    });

    it("should keep non-Error causes nested in an error chain", () => {
      const cloned = cloneWithErrors(
        new HttpNotFound({
          cause: new TypeError("bad", { cause: "a string cause" }),
        })
      );

      expect(cloned).toBeInstanceOf(HttpNotFound);
      expect(cloned.cause).toBeInstanceOf(TypeError);
      expect(cloned.cause?.cause).toBe("a string cause");
    });

    it("should keep AggregateError and its errors", () => {
      const cloned = cloneWithErrors(
        new AggregateError([new HttpNotFound(), new TypeError("bad")], "many")
      );

      expect(cloned).toBeInstanceOf(AggregateError);
      expect(cloned.message).toBe("many");
      expect(cloned.errors).toHaveLength(2);
      expect(cloned.errors[0]).toBeInstanceOf(HttpNotFound);
      expect(cloned.errors[1]).toBeInstanceOf(TypeError);
    });

    it("should not revive a user object looking like a serialized error", () => {
      const lookalike = { __type: "HttpException", name: "HttpException" };

      expect(cloneWithErrors(lookalike)).toStrictEqual(lookalike);
    });
  });

  describe("toCloneable / reviveFromCloneable", () => {
    it("should leave non errors untouched", () => {
      const obj = { a: 1 };

      expect(toCloneable(obj)).toBe(obj);
      expect(reviveFromCloneable(obj)).toBe(obj);
      expect(reviveFromCloneable(undefined)).toBeUndefined();
    });

    it("should throw a SerializerError on an invalid envelope", () => {
      expect(() =>
        reviveFromCloneable({ __httpxException: { name: "Nope" } })
      ).toThrow(SerializerError);
    });
  });

  describe("postMessageWithErrors / reviveMessageData", () => {
    it("should revive an HttpException sent through a MessagePort", async () => {
      const event = await receive((port) => {
        postMessageWithErrors(port, new HttpNotFound({ message: "nf" }));
      });
      const revived = reviveMessageData<HttpNotFound>(event);

      expect(revived).toBeInstanceOf(HttpNotFound);
      expect(revived.statusCode).toBe(404);
      expect(revived.message).toBe("nf");
    });

    it("should send objects shaped like the envelope as-is", async () => {
      const value = { __httpxException: { name: "Nope" } };
      const event = await receive((port) => {
        postMessageWithErrors(port, value);
      });

      expect(reviveMessageData(event)).toStrictEqual(value);
    });

    it("should keep non-Error causes through a MessagePort", async () => {
      const event = await receive((port) => {
        postMessageWithErrors(
          port,
          new Error("failed", { cause: { code: "ECONNRESET" } })
        );
      });

      expect(reviveMessageData<Error>(event).cause).toStrictEqual({
        code: "ECONNRESET",
      });
    });

    it("should send other values as-is", async () => {
      const event = await receive((port) => {
        postMessageWithErrors(port, { a: new Date(0), b: [1] });
      });

      expect(reviveMessageData(event)).toStrictEqual({
        a: new Date(0),
        b: [1],
      });
    });
  });
});
