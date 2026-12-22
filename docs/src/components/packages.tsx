import Link from "next/link";

import {
  formatBytes,
  packageGroups,
  type PackageGroup,
  type PackageInfo,
} from "@/lib/packages";
import { githubUrl } from "@/lib/shared";

const allPackages = packageGroups.flatMap((group) => group.packages);

const PackageRow = ({ slug, summary, size }: PackageInfo) => (
  <tr>
    <td className="whitespace-nowrap">
      <Link href={`/${slug}`}>@httpx/{slug}</Link>
    </td>
    <td>{summary}</td>
    <td className="text-right whitespace-nowrap tabular-nums">
      {size === undefined ? "" : formatBytes(size.bytes)}
    </td>
  </tr>
);

/** The packages of a group (by title), or all of them */
export const PackageTable = ({ group }: { group?: PackageGroup["title"] }) => {
  const packages =
    group === undefined
      ? allPackages
      : packageGroups.find(({ title }) => title === group)?.packages;
  if (packages === undefined) {
    throw new Error(`Unknown package group: ${group}`);
  }
  return (
    <table>
      <thead>
        <tr>
          <th>Package</th>
          <th>What it does</th>
          <th className="text-right">Size</th>
        </tr>
      </thead>
      <tbody>
        {packages.map((pkg) => (
          <PackageRow key={pkg.slug} {...pkg} />
        ))}
      </tbody>
    </table>
  );
};

/** Links to npm, the sources and the changelog of a package */
export const PackageLinks = ({ name }: { name: string }) => {
  if (!allPackages.some(({ slug }) => slug === name)) {
    throw new Error(`Unknown package: ${name}`);
  }
  const sources = `${githubUrl}/tree/main/packages/${name}`;
  const links = [
    ["npm", `https://www.npmjs.com/package/@httpx/${name}`],
    ["Source", sources],
    ["Changelog", `${githubUrl}/blob/main/packages/${name}/CHANGELOG.md`],
  ] as const;
  return (
    <p className="not-prose flex flex-wrap gap-2 text-sm">
      {links.map(([text, href]) => (
        <a
          key={text}
          href={href}
          className="rounded-md border border-fd-border bg-fd-card px-2.5 py-1 text-fd-muted-foreground transition-colors hover:text-fd-foreground"
        >
          {text}
        </a>
      ))}
    </p>
  );
};
