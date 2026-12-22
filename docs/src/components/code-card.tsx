import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";

/** A code sample framed as a plate, with a title bar. */
export const CodeCard = ({
  title,
  hint,
  code,
  lang = "ts",
}: {
  title: string;
  hint?: string;
  code: string;
  lang?: string;
}) => (
  <div className="hx-plate min-w-0 overflow-hidden">
    <div className="hx-plate-bar flex items-center justify-between gap-4 px-4 py-2 font-mono text-xs text-fd-muted-foreground">
      <span className="text-fd-foreground">{title}</span>
      {hint === undefined ? null : (
        <span className="hidden truncate sm:inline">{hint}</span>
      )}
    </div>
    <div className="[&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0 [&_figure]:bg-transparent">
      <DynamicCodeBlock lang={lang} code={code} />
    </div>
  </div>
);
