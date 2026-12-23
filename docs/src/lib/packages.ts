export type PackageInfo = {
  /** Folder name in the monorepo, url and npm name without the scope */
  slug: string;
  summary: string;
  /**
   * Compressed size of a typical import, in bytes, as published in the
   * "Bundle size" section of the package.
   */
  size?: { bytes: number; import: string };
};

export type PackageGroup = {
  title: string;
  /** The page introducing the group */
  href: string;
  description: string;
  packages: PackageInfo[];
};

export const packageGroups: PackageGroup[] = [
  {
    title: "Caching",
    href: "/caching",
    description: "Keep results in memory, bounded and fast.",
    packages: [
      {
        slug: "xcache",
        summary:
          "Cache async functions: stable keys, deduplication, tags, compression and a Hono helper.",
        size: { bytes: 4770, import: "XMemCache" },
      },
      {
        slug: "lru",
        summary: "LRU cache with O(1) operations and an optional TTL.",
        size: { bytes: 590, import: "LruCache" },
      },
      {
        slug: "sieve",
        summary:
          "SIEVE cache: cheaper hits and a better hit ratio than LRU on skewed workloads.",
        size: { bytes: 830, import: "SieveCache" },
      },
      {
        slug: "memo-intl",
        summary: "Reuse Intl formatters instead of creating them on each call.",
        size: { bytes: 1040, import: "MIntl" },
      },
    ],
  },
  {
    title: "HTTP and config",
    href: "/http",
    description: "Errors, tokens, responses and connection strings.",
    packages: [
      {
        slug: "exception",
        summary:
          "HTTP errors with default messages, causes, reliable instanceof and a serializer.",
        size: { bytes: 490, import: "HttpNotFound" },
      },
      {
        slug: "jwt-verify",
        summary:
          "Verify JWTs against an OIDC provider and validate their payload.",
        size: { bytes: 16_200, import: "JwtVerifier" },
      },
      {
        slug: "dsn-parser",
        summary: "Parse DSN and JDBC strings, without leaking passwords.",
        size: { bytes: 806, import: "parseDsn" },
      },
      {
        slug: "json-api",
        summary: "Helpers to build and recognize json-api style responses.",
      },
    ],
  },
  {
    title: "Data and validation",
    href: "/validation",
    description: "Check values and narrow their types.",
    packages: [
      {
        slug: "assert",
        summary: "Typeguards and assertions with a consistent style.",
        size: { bytes: 128, import: "isEan13" },
      },
      {
        slug: "plain-object",
        summary: "Check that a value is a plain object, across realms.",
        size: { bytes: 98, import: "isPlainObject" },
      },
      {
        slug: "barcode",
        summary: "Parse, validate and normalize EAN, UPC and GTIN barcodes.",
        size: { bytes: 191, import: "isGtin" },
      },
      {
        slug: "treeu",
        summary: "Build trees from flat paths and search them.",
        size: { bytes: 285, import: "DfsTreeSearch" },
      },
    ],
  },
  {
    title: "Encoding and hashing",
    href: "/encoding",
    description: "Turn values into strings, bytes, keys and digests.",
    packages: [
      {
        slug: "encode",
        summary: "Fast, strict and Unicode safe base64 for every runtime.",
        size: { bytes: 1400, import: "Base64" },
      },
      {
        slug: "compress",
        summary: "gzip and deflate everywhere, zstd and brotli on servers.",
        size: { bytes: 1600, import: "Compressor" },
      },
      {
        slug: "stable-hash",
        summary: "The same key or hash for the same data, whatever its order.",
        size: { bytes: 470, import: "createStableKeyOrThrow" },
      },
      {
        slug: "hash",
        summary:
          "Fast xxHash64 and rapidhash, native, in WebAssembly or pure JavaScript.",
        size: { bytes: 1800, import: "createXXHash64" },
      },
      {
        slug: "md5",
        summary: "MD5 for small strings, native where available.",
        size: { bytes: 1290, import: "md5" },
      },
    ],
  },
];

export const formatBytes = (bytes: number): string =>
  bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} kB`;
