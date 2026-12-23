import { parseDsn } from "../parse-dsn";

describe("parseDsn", () => {
  describe("when driver is provided with special chars", () => {
    it.each(["redis", "Driver55", "driver-4", "44_driver", "redis+sentinel"])(
      `should return %s`,
      (driver) => {
        expect(parseDsn(`${driver}://localhost`)).toStrictEqual({
          success: true,
          value: {
            driver,
            host: "localhost",
          },
        });
      }
    );
  });

  describe("when provided dsn contains all options", () => {
    it("should return the correct parsed params", () => {
      expect(
        parseDsn(
          "redis://username:password@www.example.com:6379/database$-#12_2.1"
        )
      ).toStrictEqual({
        success: true,
        value: {
          db: "database$-#12_2.1",
          driver: "redis",
          host: "www.example.com",
          pass: "password",
          port: 6379,
          user: "username",
        },
      });
    });
  });

  describe("when provided dsn contains query params", () => {
    it("should return the parsed params and cast bool and numbers", () => {
      const parsed = parseDsn(
        "redis://localhost/0?paramInt=2&paramBool=false&paramStr=hello"
      );

      expect(parsed).toMatchObject({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "localhost",
          params: {
            paramBool: false,
            paramInt: 2,
            paramStr: "hello",
          },
        },
      });
    });
  });

  describe("when the dsn is malformed", () => {
    it.each([
      [
        "host and params",
        `${"@".repeat(200)}${"?".repeat(200)}${"a".repeat(1001)}\n`,
      ],
      ["database", `${"@".repeat(200)}/${"a".repeat(100_000)}!`],
      ["port", `${"@".repeat(200)}:${"1".repeat(200_000)}!`],
    ])("should fail fast on repeated separators before the %s", (_, rest) => {
      const dsn = `redis://user:${rest}`;
      const start = performance.now();
      // Takes more than a second when the regexp backtracks, a few ms otherwise
      for (let i = 0; i < 30; i++) {
        expect(parseDsn(dsn)).toMatchObject({
          reason: "PARSE_ERROR",
          success: false,
        });
      }

      expect(performance.now() - start).toBeLessThan(400);
    });

    it.each(["redis://host?", "redis://user:pass@host?", "redis://host@"])(
      "should not accept ? or @ in the host: %s",
      (dsn) => {
        expect(parseDsn(dsn)).toMatchObject({
          reason: "PARSE_ERROR",
          success: false,
        });
      }
    );
  });

  describe("when the query contains an @", () => {
    const params = { email: "a@b.com" };
    // Without the driver in the literals, secret scanners take them for real credentials
    const parseRedisDsn = (rest: string) => parseDsn(`redis://${rest}`);

    it.each([
      [
        "user:pass@host:6379/db?email=a@b.com",
        {
          db: "db",
          host: "host",
          params,
          pass: "pass",
          port: 6379,
          user: "user",
        },
      ],
      [
        "user:pass@host/db?email=a@b.com",
        { db: "db", host: "host", params, pass: "pass", user: "user" },
      ],
      [
        "user:p@/ss@host?email=a@b.com",
        { host: "host", params, pass: "p@/ss", user: "user" },
      ],
      ["user@host?email=a@b.com", { host: "host", params, user: "user" }],
      ["host?email=a@b.com", { host: "host", params }],
      [
        "host:6379/db?email=a@b.com",
        { db: "db", host: "host", params, port: 6379 },
      ],
      [
        "user:pass@host?ssl&email=a@b.com",
        {
          host: "host",
          params: { ...params, ssl: true },
          pass: "pass",
          user: "user",
        },
      ],
    ])(
      "should not take it for the end of the credentials: %s",
      (rest, value) => {
        expect(parseRedisDsn(rest)).toStrictEqual({
          success: true,
          value: { driver: "redis", ...value },
        });
      }
    );

    it.each([
      "filter[email]",
      "filter%5Bemail%5D",
      "a+b",
      "ssl;email",
      "ns:email",
      "a/b",
      "$email",
      "é",
      "a b",
    ])("should support any param name: %s", (name) => {
      for (const credentials of ["user:pass@", "user@", ""]) {
        expect(
          parseRedisDsn(`${credentials}host:6379/0?${name}=me@b.com`)
        ).toMatchObject({
          success: true,
          value: { db: "0", host: "host", port: 6379 },
        });
      }
    });

    it.each(["email=%zz", "filter[email]=%zz@b.com", "a=1&b=%"])(
      "should not throw when the encoding is malformed: %s",
      (params) => {
        expect(parseRedisDsn(`host:6379/0?${params}`)).toMatchObject({
          reason: "PARSE_ERROR",
          success: false,
        });
      }
    );

    it.each(["host\n", " host", "ho st", "host\t:6379", "me?a@host\n"])(
      "should refuse whitespaces in the host: %j",
      (host) => {
        expect(parseRedisDsn(host)).toMatchObject({
          reason: "PARSE_ERROR",
          success: false,
        });
      }
    );

    it.each([
      "u?x:pw=1@host:6379/0",
      "host?a:b=me@b.com",
      "host?a:b=1&c=me@b.com",
    ])("should refuse an ambiguous host: %s", (dsn) => {
      expect(parseRedisDsn(dsn)).toMatchObject({
        reason: "PARSE_ERROR",
        success: false,
      });
    });

    it("should accept a param name with a colon", () => {
      expect(parseRedisDsn("host?a:b=1&c=2")).toMatchObject({
        success: true,
        value: { host: "host", params: { "a:b": 1, c: 2 } },
      });
    });

    it("should refuse the port 0", () => {
      expect(parseRedisDsn("host:0")).toMatchObject({
        reason: "INVALID_PORT",
        success: false,
      });
    });

    it("should fail rather than return a wrong host", () => {
      expect(
        parseRedisDsn("user:pass@host/invalid%20db?email=a@b.com")
      ).toMatchObject({ reason: "PARSE_ERROR", success: false });
    });

    it("should still accept ? in the password", () => {
      expect(
        parseRedisDsn(
          "us_er-name:P@ass-_:?/ssw/rd@www.example.com:6379/0?cache=true"
        )
      ).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          params: { cache: true },
          pass: "P@ass-_:?/ssw/rd",
          port: 6379,
          user: "us_er-name",
        },
      });
    });
  });

  describe("when provided password contains special characters", () => {
    it("should return the correct parsed params", () => {
      expect(
        parseDsn(
          "redis://us_er na-?me:P @-_:?/ssw/rd@www.example.com:6379/0?cache=true"
        )
      ).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          params: {
            cache: true,
          },
          pass: "P @-_:?/ssw/rd",
          port: 6379,
          user: "us_er na-?me",
        },
      });
    });
  });

  describe("when a dsn is provided with missing user", () => {
    it("should return the correct parsed params", () => {
      expect(
        parseDsn("redis://:password@www.example.com:6379/0")
      ).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          pass: "password",
          port: 6379,
        },
      });
    });
  });

  describe("when a dsn is provided with no password", () => {
    it("should return the correct parsed params", () => {
      expect(parseDsn("redis://user@www.example.com:6379/0")).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          port: 6379,
          user: "user",
        },
      });
    });
  });

  describe("when a dsn is provided with empty password", () => {
    it("should return the correct parsed params", () => {
      expect(parseDsn("redis://user:@www.example.com:6379/0")).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          pass: "",
          port: 6379,
          user: "user",
        },
      });
    });

    it("should work with prisma", () => {
      const dsn = "postgresql://postgres:@localhost:5432/prisma-db";

      expect(parseDsn(dsn)).toStrictEqual({
        success: true,
        value: {
          db: "prisma-db",
          driver: "postgresql",
          host: "localhost",
          pass: "",
          port: 5432,
          user: "postgres",
        },
      });
    });
  });

  describe("when a dsn is provided with no user/pass", () => {
    it("should return the correct parsed params", () => {
      const dsn = "redis://www.example.com:6379/0";

      expect(parseDsn(dsn)).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "www.example.com",
          port: 6379,
        },
      });
    });
  });

  describe("when a dsn is provided with host only", () => {
    it("should return the correct parsed params", () => {
      const dsn = "redis://localhost";

      expect(parseDsn(dsn)).toStrictEqual({
        success: true,
        value: {
          driver: "redis",
          host: "localhost",
        },
      });
    });
  });

  describe("when a dsn is provided with host and port only", () => {
    it("should return the correct parsed params", () => {
      const dsn = "redis://localhost:6379";

      expect(parseDsn(dsn)).toStrictEqual({
        success: true,
        value: {
          driver: "redis",
          host: "localhost",
          port: 6379,
        },
      });
    });
  });

  describe("when a dsn is provided with host, port and db only", () => {
    it("should return the correct parsed params", () => {
      const dsn = "redis://localhost:6379/0";

      expect(parseDsn(dsn)).toStrictEqual({
        success: true,
        value: {
          db: "0",
          driver: "redis",
          host: "localhost",
          port: 6379,
        },
      });
    });
  });

  describe("when lowerCaseDriver option is provided", () => {
    it("should lowercase the driver if lowercaseDriver is true", () => {
      const dsn = "PGSQL://localhost";

      expect(parseDsn(dsn, { lowercaseDriver: true })).toStrictEqual({
        success: true,
        value: {
          driver: "pgsql",
          host: "localhost",
        },
      });
    });

    it("should not lowercase the driver if lowercaseDriver is false", () => {
      const dsn = "PGSQL://localhost";

      expect(parseDsn(dsn, { lowercaseDriver: false })).toStrictEqual({
        success: true,
        value: {
          driver: "PGSQL",
          host: "localhost",
        },
      });
    });

    it("should not lowercase the driver if option not provided", () => {
      const dsn = "PGSQL://localhost";

      expect(parseDsn(dsn, {})).toStrictEqual({
        success: true,
        value: {
          driver: "PGSQL",
          host: "localhost",
        },
      });
    });
  });

  describe("when overrides option is provided", () => {
    it("should replace parsed values", () => {
      const dsn = "redis://username:password@www.example.com:6379/0";
      const overrides = {
        db: "2",
        driver: "mysql",
        host: "localhost",
        pass: "pass",
        port: 3306,
        user: "user",
      };

      expect(parseDsn(dsn, { overrides })).toStrictEqual({
        success: true,
        value: overrides,
      });
    });

    it("should not allow to clear undefined", () => {
      const dsn = "redis://username:password@localhost";
      const overrides = {
        pass: undefined,
        user: "replaced",
      };

      // @ts-expect-error it shouldn't accept undefined as a password
      expect(parseDsn(dsn, { overrides })).toStrictEqual({
        success: true,
        value: {
          driver: "redis",
          host: "localhost",
          user: "replaced",
        },
      });
    });

    it("should set the values missing in the dsn", () => {
      const overrides = { db: "db1", pass: "p@ss?a=1", port: 6379, user: "me" };

      expect(parseDsn("redis://localhost?a=1", { overrides })).toStrictEqual({
        success: true,
        value: {
          ...overrides,
          driver: "redis",
          host: "localhost",
          params: { a: 1 },
        },
      });
    });

    it("should ignore the overrides of the params and the unknown ones", () => {
      const overrides: object = { other: 1, params: { b: 1 } };

      expect(parseDsn("redis://localhost?a=1", { overrides })).toStrictEqual({
        success: true,
        value: { driver: "redis", host: "localhost", params: { a: 1 } },
      });
    });

    it.each([0, -1, 65_536, Number.NaN])(
      "should refuse an invalid port: %s",
      (port) => {
        expect(
          parseDsn("redis://localhost", { overrides: { port } })
        ).toMatchObject({ reason: "INVALID_PORT", success: false });
      }
    );

    it("should set overrides as {} if undefined", () => {
      const dsn = "redis://localhost";

      // @ts-expect-error shouldn't accept overrides as undefined
      expect(parseDsn(dsn, { overrides: undefined })).toStrictEqual({
        success: true,
        value: {
          driver: "redis",
          host: "localhost",
        },
      });
    });
  });

  // ########################################################
  // Errors
  // ########################################################
  describe("when a dsn lacks hostname", () => {
    it("should return a PARSE_ERROR", () => {
      expect(parseDsn("redis://")).toStrictEqual({
        message: "Cannot parse DSN",
        reason: "PARSE_ERROR",
        success: false,
      });
    });
  });

  describe("when a dsn is not parsable", () => {
    it("should return a PARSE_ERROR", () => {
      expect(parseDsn("redis:///0")).toStrictEqual({
        message: "Cannot parse DSN",
        reason: "PARSE_ERROR",
        success: false,
      });
    });
  });

  describe("when a dsn is empty", () => {
    it("should return an EMPTY_DSN reason", () => {
      expect(parseDsn("  ")).toStrictEqual({
        message: "DSN cannot be empty",
        reason: "EMPTY_DSN",
        success: false,
      });
    });
  });

  describe("when a dsn is not the right type", () => {
    it("should return an EMPTY_DSN reason", () => {
      expect(parseDsn([] as unknown)).toStrictEqual({
        message: "DSN must be a string",
        reason: "INVALID_ARGUMENT",
        success: false,
      });
    });
  });

  describe("when port is not a valid one", () => {
    it("should return an INVALID_PORT reason", () => {
      expect(parseDsn("pgsql://localhost:12345678")).toStrictEqual({
        message: "Invalid port",
        reason: "INVALID_PORT",
        success: false,
      });
    });
  });
});
