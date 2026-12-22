import Link from "next/link";
import type { CSSProperties } from "react";

import { formatBytes, packageGroups } from "@/lib/packages";

// jwt-verify (12.3 kB with jose) would flatten the scale, it's in its own page
const MAX_BYTES = 5000;

const rows = packageGroups
  .flatMap((group) => group.packages)
  .flatMap(({ slug, size }) =>
    size !== undefined && size.bytes <= MAX_BYTES ? [{ slug, size }] : []
  )
  .toSorted((a, b) => a.size.bytes - b.size.bytes);

const max = Math.max(...rows.map((row) => row.size.bytes));

/** Hero illustration: what one import of each package adds to a bundle. */
export const SizeBoard = () => (
  <figure className="hx-plate hx-grow overflow-hidden text-left">
    <figcaption className="hx-plate-bar flex justify-between gap-4 px-4 py-2 text-xs text-fd-muted-foreground">
      <span className="text-fd-foreground">What one import costs</span>
      <span>compressed</span>
    </figcaption>
    <ul className="p-2">
      {rows.map(({ slug, size }, i) => (
        <li key={slug}>
          <Link
            href={`/${slug}`}
            title={`import { ${size.import} } from "@httpx/${slug}"`}
            className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 rounded px-2 py-1 text-xs hover:bg-fd-accent"
          >
            <span className="truncate font-mono">{slug}</span>
            <span className="hx-track">
              <span
                className="hx-bar"
                data-highlight
                style={
                  {
                    width: `${(size.bytes / max) * 100}%`,
                    "--i": i,
                  } as CSSProperties
                }
              />
            </span>
            <span className="text-right text-fd-muted-foreground tabular-nums">
              {formatBytes(size.bytes)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </figure>
);
