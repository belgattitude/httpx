/**
 * Convert JDBC URL to DSN format.
 *
 * @example
 * ```typescript
 * const jdbc = 'sqlserver://localhost:1433;database=my-db;authentication=default;user=sa;password=pass03$;encrypt=true;trustServerCertificate=true';
 * const dsn = convertJdbcToDsn(jdbc);
 * // dsn is 'sqlserver://localhost:1433?database=my-db&authentication=default&user=sa&password=pass03$&encrypt=true&trustServerCertificate=true
 * ```
 * The special characters of the values are encoded, `parseDsn` decodes them.
 *
 * @throws TypeError if the jdbc param isn't a string
 */
export const convertJdbcToDsn = (jdbc: string): string => {
  if (typeof jdbc !== "string") {
    throw new TypeError("jdbc param must be a string");
  }
  const [url, ...rest] = jdbc.split(";");
  const params = rest.map((param) =>
    param.replace(/[=].*/s, (value) => {
      // Encode the characters having a meaning in a query string
      const encoded = value
        .slice(1)
        .replaceAll(/[\s#%&+=?@]/g, (char) => encodeURIComponent(char));
      return `=${encoded}`;
    })
  );
  return [url, params.join("&")].filter(Boolean).join("?");
};
