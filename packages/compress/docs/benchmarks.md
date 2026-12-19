# Benchmarks: gzip vs zstd vs brotli, Node vs Bun

Compression and decompression speed and size of **gzip**, **zstd** and **brotli**, measured on **Node** and **Bun**.

> [!NOTE]
> These are one-off measurements, not the `bench/` suite (vitest/codspeed) of this package. Numbers are indicative: they come from a single machine and two files. Re-run them on your own data before taking decisions.

## Setup

|  |  |
| --- | --- |
| Date | 2026-12-19 |
| Machine | Apple Silicon (arm64), macOS |
| Node | v26.15.1 |
| Bun | 1.5.0 |
| API | async `node:zlib` (`gzip`, `zstdCompress`, `gunzip`, `zstdDecompress`) on both runtimes |
| Timing | 2 warm-up runs, then the mean of all runs in a 1.2 s window |
| gzip levels | 1 (fast), 6 (default), 9 (best) |
| zstd levels | 1 (fast), 3 (default), 9, 19 |
| brotli qualities | 1, 4, 6, 9, 11 (default) |

Data (real files, no synthetic repetition):

| File | Type | Size |
| --- | --- | --- |
| `typescript.js` | JavaScript | 9.14 MB |
| `pnpm-lock.yaml` | YAML | 0.47 MB |

How to read the tables: **size** is the compressed size, **time** is per operation in milliseconds (lower is better). `Bun ×` is how many times faster Bun is than Node for that operation (`Node time / Bun time`).

> [!NOTE]
> The default gzip path of `@httpx/compress` (`Compressor('gzip')`) uses `CompressionStream`, which on Node performs like `node:zlib` gzip level 6 (see [Node: stream vs zlib](#node-compressionstream-vs-nodezlib)). The zstd subpath uses `CompressionStream('zstd')` on Bun and `node:zlib` on Node, except when a `level` is set, which always uses `node:zlib`.

## gzip

### `typescript.js` (9.14 MB)

| Level | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2099 kB | 2034 kB | 27.3 ms | 5.3 ms | 5.2× | 7.2 ms | 2.1 ms | 3.4× |
| **6** (default) | 1650 kB | 1689 kB | 93.2 ms | 13.3 ms | 7.0× | 6.1 ms | 1.7 ms | 3.6× |
| 9 | 1642 kB | 1626 kB | 204.4 ms | 23.8 ms | 8.6× | 6.1 ms | 1.6 ms | 3.8× |

### `pnpm-lock.yaml` (0.47 MB)

| Level | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 151 kB | 147 kB | 1.7 ms | 0.3 ms | 5.7× | 0.5 ms | 0.2 ms | 2.5× |
| **6** (default) | 138 kB | 137 kB | 3.5 ms | 0.6 ms | 5.8× | 0.4 ms | 0.2 ms | 2.0× |
| 9 | 136 kB | 135 kB | 7.3 ms | 1.1 ms | 6.6× | 0.4 ms | 0.2 ms | 2.0× |

## zstd

### `typescript.js` (9.14 MB)

| Level | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1879 kB | 1785 kB | 13.8 ms | 6.2 ms | 2.2× | 4.4 ms | 1.7 ms | 2.6× |
| **3** (default) | 1735 kB | 1657 kB | 16.0 ms | 6.4 ms | 2.5× | 4.4 ms | 1.6 ms | 2.8× |
| 9 | 1395 kB | 1339 kB | 69.8 ms | 22.5 ms | 3.1× | 3.8 ms | 1.5 ms | 2.5× |
| 19 | 1160 kB | 1178 kB | 1778.7 ms | 221.3 ms | 8.0× | 3.4 ms | 1.4 ms | 2.4× |

### `pnpm-lock.yaml` (0.47 MB)

| Level | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 142 kB | 137 kB | 0.5 ms | 0.3 ms | 1.7× | 0.2 ms | 0.1 ms | 2.0× |
| **3** (default) | 134 kB | 134 kB | 0.6 ms | 0.3 ms | 2.0× | 0.2 ms | 0.1 ms | 2.0× |
| 9 | 125 kB | 125 kB | 2.3 ms | 1.0 ms | 2.3× | 0.2 ms | 0.1 ms | 2.0× |
| 19 | 122 kB | 121 kB | 55.0 ms | 8.4 ms | 6.5× | 0.2 ms | 0.1 ms | 2.0× |

> [!NOTE]
> Timings under 1 ms are rounded to 0.1 ms, so the `Bun ×` ratios on `pnpm-lock.yaml` are approximate.

## brotli

> [!WARNING]
> Brotli's default quality is **11**, which is very slow to compress (7.3 s for 9 MB on Node, see below). Pass `{ quality }` to `BrotliCompressor` (6 is a good general choice) unless the data is compressed once and read many times. Without `quality`, `BrotliCompressor` uses `CompressionStream('brotli')` when available (Node 24.7+, Bun, Deno), which also runs at the default quality.

### `typescript.js` (9.14 MB)

| Quality | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1943 kB | 1731 kB | 16.8 ms | 6.0 ms | 2.8× | 10.1 ms | 3.5 ms | 2.9× |
| 4 | 1532 kB | 1507 kB | 33.2 ms | 10.2 ms | 3.3× | 7.7 ms | 3.7 ms | 2.1× |
| 6 | 1389 kB | 1375 kB | 75.1 ms | 16.6 ms | 4.5× | 7.4 ms | 3.3 ms | 2.2× |
| 9 | 1307 kB | 1299 kB | 179.4 ms | 30.7 ms | 5.8× | 6.8 ms | 2.9 ms | 2.3× |
| **11** (default) | 1155 kB | 1166 kB | 7254.9 ms | 235.3 ms | 30.8× | 6.8 ms | 2.9 ms | 2.3× |

### `pnpm-lock.yaml` (0.47 MB)

| Quality | Size (Node) | Size (Bun) | Compress Node | Compress Bun | Bun × | Decompress Node | Decompress Bun | Bun × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 140 kB | 136 kB | 0.7 ms | 0.3 ms | 2.3× | 0.5 ms | 0.3 ms | 1.7× |
| 4 | 131 kB | 127 kB | 1.7 ms | 0.5 ms | 3.4× | 0.5 ms | 0.4 ms | 1.3× |
| 6 | 125 kB | 124 kB | 3.2 ms | 0.8 ms | 4.0× | 0.4 ms | 0.4 ms | 1.0× |
| 9 | 123 kB | 124 kB | 6.5 ms | 1.3 ms | 5.0× | 0.4 ms | 0.2 ms | 2.0× |
| **11** (default) | 119 kB | 119 kB | 295.1 ms | 9.4 ms | 31.4× | 0.7 ms | 0.4 ms | 1.8× |

> [!NOTE]
> Decompression timings on `pnpm-lock.yaml` are under 1 ms and rounded to 0.1 ms, so their `Bun ×` ratios are approximate.

## Algorithm comparison (same runtime)

`typescript.js`, Node 26.15.1:

| Algorithm | Size | Compress | Decompress |
| --- | --- | --- | --- |
| gzip 6 (default) | 1650 kB | 93.2 ms | 6.1 ms |
| zstd 3 (default) | 1735 kB | 16.0 ms | 4.4 ms |
| zstd 9 | 1395 kB | 69.8 ms | 3.8 ms |
| brotli 6 | 1389 kB | 75.1 ms | 7.4 ms |
| brotli 9 | 1307 kB | 179.4 ms | 6.8 ms |
| zstd 19 | 1160 kB | 1778.7 ms | 3.4 ms |
| brotli 11 (default) | 1155 kB | 7254.9 ms | 6.8 ms |

`typescript.js`, Bun 1.5.0:

| Algorithm | Size | Compress | Decompress |
| --- | --- | --- | --- |
| gzip 6 (default) | 1689 kB | 13.3 ms | 1.7 ms |
| zstd 3 (default) | 1657 kB | 6.4 ms | 1.6 ms |
| zstd 9 | 1339 kB | 22.5 ms | 1.5 ms |
| brotli 6 | 1375 kB | 16.6 ms | 3.3 ms |
| brotli 9 | 1299 kB | 30.7 ms | 2.9 ms |
| zstd 19 | 1178 kB | 221.3 ms | 1.4 ms |
| brotli 11 (default) | 1166 kB | 235.3 ms | 2.9 ms |

## gzip vs zstd (same runtime)

Default levels (gzip 6, zstd 3) on `typescript.js`:

| Runtime | Algorithm | Size | Compress | Decompress |
| --- | --- | --- | --- | --- |
| Node | gzip 6 | 1650 kB | 93.2 ms | 6.1 ms |
| Node | zstd 3 | 1735 kB (+5%) | 16.0 ms (5.8× faster) | 4.4 ms (1.4× faster) |
| Bun | gzip 6 | 1689 kB | 13.3 ms | 1.7 ms |
| Bun | zstd 3 | 1657 kB (-2%) | 6.4 ms (2.1× faster) | 1.6 ms (1.1× faster) |

On `pnpm-lock.yaml`, zstd 3 is 3% smaller than gzip 6 on Node (134 kB vs 138 kB) and compresses 5.8× faster there (0.6 ms vs 3.5 ms). On Bun it is the same size and about 2× faster (0.3 ms vs 0.6 ms).

## Node: `CompressionStream` vs `node:zlib`

Complementary measurement for the default path of `@httpx/compress`, gzip, same machine and Node version:

| Data | Compress stream | Compress zlib | Decompress stream | Decompress zlib |
| --- | --- | --- | --- | --- |
| Repo bench text, 3.3 MB (3.1× ratio) | 74.4 ms | 73.9 ms | 7.4 ms | 3.8 ms |
| `pnpm-lock.yaml`, 0.47 MB | 3.7 ms | 3.5 ms | 0.8 ms | 0.4 ms |
| `typescript.js`, 9.1 MB | 89.5 ms | 88.1 ms | 13.8 ms | 6.2 ms |

On Bun the stream and `zlib` paths are within about 1.1 to 1.4× of each other for decompression and equal for compression.

## Summary

- **Bun is much faster than Node for gzip.** About 5 to 9× faster to compress and 2 to 4× faster to decompress, whatever the level. The gap widens at higher levels (8.6× at level 9).
- **zstd narrows the runtime gap.** Bun is only 2 to 3× faster than Node at the default zstd level, because Node's zstd is already fast. At level 19 the gap grows again (6.5 to 8×), but both are slow there.
- **zstd 3 vs gzip 6:**
  - On Node, it compresses about 6× faster for roughly the same size (5% larger on JS, 3% smaller on YAML), and decompresses about 1.4× faster.
  - On Bun, it compresses about 2× faster for about the same size, and decompresses at about the same speed.
- **Higher zstd levels buy size, not speed.** zstd 9 is smaller than any gzip level (6.6× vs at most 5.6× on the JS file) and takes about as long as gzip 6 on Node (69.8 ms vs 93.2 ms). zstd 19 reaches 7.9× but takes 1.8 s for 9 MB on Node and 0.2 s on Bun. Use it only for data compressed once and read often.
- **Decompression is fast everywhere** (at most 7.2 ms for 9 MB in the tables above) and stays fast or gets faster at higher zstd levels.
- **brotli compresses as small as zstd at the same effort, but decompresses slower.** Quality 6 (1389 kB, 75 ms on Node) matches zstd 9 (1395 kB, 70 ms), and quality 11 (1155 kB) matches zstd 19 (1160 kB). Decompression is about 7 ms against 4 ms for zstd on Node, and about 3 ms against 1.5 ms on Bun.
- **brotli's default quality (11) is a trap on Node.** It takes 7.3 s for 9 MB (31× slower than on Bun, 4× slower than zstd 19). Set `quality` to 6 or 9 for anything not compressed once and read often.
- **Compressed sizes differ slightly between runtimes** for the same level (for example gzip 6: 1650 kB on Node vs 1689 kB on Bun). Output is valid either way, but do not rely on byte-identical output across runtimes.

### Recommendation

| Need | Use |
| --- | --- |
| Data must be decoded in browsers, edge or workers | `gzip` (main entry). Zstd and brotli are not importable there, see the README sections on [zstd](../README.md#zstandard-opt-in) and [brotli](../README.md#brotli-opt-in). |
| Server-side, throughput matters | `zstd` default level (3), especially on Node |
| Server-side, stored once and read often | `zstd` level 9 to 19 (`new ZstdCompressor({ level })`) |
| Smallest output, compressed once (static assets) | `brotli` quality 11 or `zstd` level 19 (similar size). Prefer zstd on Node: 4× faster to compress. |
| Server-side, good ratio with moderate cost | `brotli` quality 6 or `zstd` level 9 (similar size and time on Node) |
| Small payloads (a few hundred bytes) | Either: the difference is a few tens of µs and is dominated by I/O |

## Limitations

- One machine (Apple Silicon), one run per configuration, two files. Results will differ on x86, Linux, or other data (JSON, logs, already-compressed content).
- Only Node 26.15.1 and Bun 1.5.0 were measured. Older Node versions (22, 24) may differ. Node's brotli at quality 10 and 11 was also observed to produce a larger output than quality 9 on one synthetic periodic text (80.9 kB vs 27.5 kB), while Bun and Node behave normally on real files. Prefer measuring on your own data.
- `Bun ×` compares the `node:zlib` API on both runtimes, not Bun's native `Bun.gzipSync`.
- Deno and browsers were not measured.

<details>
<summary>Benchmark script</summary>

```js
import zlib from "node:zlib";
import fs from "node:fs";
import { promisify } from "node:util";

const c = zlib.constants;
const gz = (l) => promisify((d, cb) => zlib.gzip(d, { level: l }, cb));
const gunz = promisify(zlib.gunzip);
const zs = (l) =>
  promisify((d, cb) =>
    zlib.zstdCompress(d, { params: { [c.ZSTD_c_compressionLevel]: l } }, cb)
  );
const zun = promisify(zlib.zstdDecompress);

const time = async (f) => {
  await f();
  await f();
  let n = 0;
  const s = performance.now();
  while (performance.now() - s < 1200) {
    await f();
    n++;
  }
  return (performance.now() - s) / n;
};

const data = new Uint8Array(fs.readFileSync(process.argv[2]));
for (const [label, comp, dec] of [
  ["gzip 1", gz(1), gunz],
  ["gzip 6", gz(6), gunz],
  ["gzip 9", gz(9), gunz],
  ["zstd 1", zs(1), zun],
  ["zstd 3", zs(3), zun],
  ["zstd 9", zs(9), zun],
  ["zstd 19", zs(19), zun],
]) {
  const out = await comp(data);
  console.log(
    label,
    `${(out.length / 1e3).toFixed(0)} kB`,
    `compress ${(await time(() => comp(data))).toFixed(1)} ms`,
    `decompress ${(await time(() => dec(out))).toFixed(1)} ms`
  );
}
```

Run with `node bench.mjs <file>` and `bun bench.mjs <file>`.

</details>
