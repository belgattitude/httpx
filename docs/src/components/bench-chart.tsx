type BenchRow = [label: string, value: number];

const formatValue = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 100_000 ? 0 : 1)}k`;
  }
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
};

/**
 * Horizontal bars comparing implementations, one panel per runtime. Each panel
 * has its own scale: compare the bars of a panel, not the panels. Rows starting
 * with "@httpx" are highlighted.
 */
export const BenchChart = ({
  title,
  unit = "ops/s, higher is better",
  panels,
  note,
}: {
  title: string;
  unit?: string;
  panels: { title: string; rows: BenchRow[] }[];
  note?: string;
}) => (
  <figure className="not-prose my-6">
    <div className="hx-plate p-4">
      <p className="text-sm font-medium text-fd-foreground">
        {title}{" "}
        <span className="font-normal text-fd-muted-foreground">({unit})</span>
      </p>
      <div
        className={`mt-4 grid gap-x-10 gap-y-6 ${panels.length > 1 ? "md:grid-cols-2" : ""}`}
      >
        {panels.map((panel) => {
          const max = Math.max(...panel.rows.map(([, value]) => value));
          return (
            <div key={panel.title} className="min-w-0">
              <p className="mb-2 text-xs text-fd-muted-foreground">
                {panel.title}
              </p>
              <ul className="space-y-2.5">
                {panel.rows.map(([label, value]) => (
                  <li key={label} title={value.toLocaleString("en-US")}>
                    <div className="mb-1 flex justify-between gap-3 text-xs">
                      <span className="truncate font-mono text-fd-foreground">
                        {label}
                      </span>
                      <span className="text-fd-foreground tabular-nums">
                        {formatValue(value)}
                      </span>
                    </div>
                    <div className="hx-track">
                      <span
                        className="hx-bar"
                        data-highlight={label.startsWith("@httpx")}
                        style={{ width: `${(value / max) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
    {note === undefined ? null : (
      <figcaption className="mt-2 text-center text-xs text-fd-muted-foreground">
        {note}
      </figcaption>
    )}
  </figure>
);
