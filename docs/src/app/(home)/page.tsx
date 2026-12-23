import Link from "next/link";

import { CodeCard } from "@/components/code-card";
import { LogoMark } from "@/components/logo";
import { SizeBoard } from "@/components/size-board";
import { formatBytes, packageGroups } from "@/lib/packages";
import { githubUrl } from "@/lib/shared";

const cacheCode = `const cache = new XMemCache({
  lru: { maxSize: 500, defaultTTL: 60_000 },
});

const { data, meta } = await cache.runAsync({
  key: ["/api/products", { id }],
  fn: () => fetchProduct(id), // runs once for concurrent calls
  tags: ["products"],
});

cache.invalidateTags("products");`;

const exceptionCode = `try {
  await saveUser(input);
} catch (e) {
  throw new HttpUnprocessableEntity({
    message: "Invalid user",
    issues: [{ message: "Invalid email", path: "email" }],
    cause: e as Error,
  });
}
// e.statusCode === 422, e instanceof HttpClientException`;

const barcodeCode = `// a UPC-A stored as a number, its leading zero lost
const result = parseGtin(36000291452);

if (result.success) {
  result.value; // "036000291452"
  result.gtin; // "00036000291452", to store and compare
} else {
  result.reason; // e.g. "invalid_check_digit"
}`;

const dsnCode = `const parsed = parseDsn(process.env.REDIS_DSN ?? "");

if (parsed.success) {
  const { host, port, pass, params } = parsed.value;
} else {
  // typed reason, and a message without the password
  console.error(parsed.reason, parsed.message);
}`;

const principles = [
  {
    title: "Install only what you use",
    body: "One package per concern, few dependencies, and imports that tree-shake down to the function you call.",
  },
  {
    title: "Types that carry the check",
    body: "Typeguards and parsers narrow their input, so the compiler knows which values were validated.",
  },
  {
    title: "Throw or don't",
    body: "Parsers return a result you can branch on, or throw with their OrThrow variant. You choose at each call.",
  },
  {
    title: "Tested where you run",
    body: "CI runs the packages on Node.js, Bun, a real browser and Cloudflare Workers, and tracks their bundle size.",
  },
];

const secondaryButton =
  "rounded-md border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-medium transition-colors hover:bg-fd-accent";

export default function HomePage() {
  return (
    <main className="flex-1">
      <section className="border-b border-fd-border">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
              Small, typed packages that do one thing
            </h1>
            <p className="mt-6 max-w-xl text-lg text-fd-muted-foreground">
              Caching, HTTP errors, validation, encoding: the utilities most
              TypeScript projects end up writing, each in its own package and
              measured in bytes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/getting-started"
                className="rounded-md bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
              >
                Get started
              </Link>
              <a href="#packages" className={secondaryButton}>
                Browse packages
              </a>
              <a href={githubUrl} className={secondaryButton}>
                GitHub
              </a>
            </div>
          </div>
          <div className="min-w-0">
            <SizeBoard />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-8 text-2xl font-semibold tracking-tight">
          What it looks like
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <CodeCard
            title="@httpx/xcache"
            hint="cache an async function"
            code={cacheCode}
          />
          <CodeCard
            title="@httpx/exception"
            hint="throw an HTTP error"
            code={exceptionCode}
          />
          <CodeCard
            title="@httpx/barcode"
            hint="read a barcode"
            code={barcodeCode}
          />
          <CodeCard
            title="@httpx/dsn-parser"
            hint="read a connection string"
            code={dsnCode}
          />
        </div>
      </section>

      <section
        id="packages"
        className="scroll-mt-16 border-y border-fd-border bg-fd-card"
      >
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="mb-8 text-2xl font-semibold tracking-tight">
            Packages
          </h2>
          <div className="grid gap-12 lg:grid-cols-2">
            {packageGroups.map((group) => (
              <div key={group.title}>
                <h3 className="font-semibold">
                  <Link href={group.href} className="hover:text-fd-primary">
                    {group.title}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-fd-muted-foreground">
                  {group.description}
                </p>
                <ul className="mt-4 divide-y divide-fd-border border-y border-fd-border">
                  {group.packages.map(({ slug, summary, size }) => (
                    <li key={slug}>
                      <Link
                        href={`/${slug}`}
                        className="group grid gap-x-4 py-3 text-sm sm:grid-cols-[7.5rem_1fr_auto]"
                      >
                        <span className="font-mono text-[13px] font-medium group-hover:text-fd-primary">
                          {slug}
                        </span>
                        <span className="text-fd-muted-foreground">
                          {summary}
                        </span>
                        <span className="text-xs leading-5 text-fd-muted-foreground tabular-nums">
                          {size === undefined ? "" : formatBytes(size.bytes)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-8 text-2xl font-semibold tracking-tight">
          What they have in common
        </h2>
        <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {principles.map(({ title, body }) => (
            <div key={title}>
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-fd-muted-foreground">
                {body}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="border-t border-fd-border bg-fd-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-8 text-sm text-fd-muted-foreground">
          <p className="flex items-center gap-2">
            <LogoMark className="size-4 text-fd-primary" /> MIT licensed
          </p>
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            <Link className="hover:text-fd-foreground" href="/compatibility">
              Compatibility
            </Link>
            <Link className="hover:text-fd-foreground" href="/sponsors">
              Sponsors
            </Link>
            <Link className="hover:text-fd-foreground" href="/license">
              License
            </Link>
            <a
              className="hover:text-fd-foreground"
              href={`${githubUrl}/issues`}
            >
              Issues
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
