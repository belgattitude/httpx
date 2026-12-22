import { useId, type ReactNode } from "react";

/* Small inline SVG kit: colors come from the css variables of the theme, so
   the diagrams follow the light and dark modes. */

const C = {
  fg: "var(--color-fd-foreground)",
  muted: "var(--color-fd-muted-foreground)",
  card: "var(--color-fd-background)",
  border: "var(--color-fd-border)",
  accent: "var(--hx-accent)",
};
const NO_LINES: string[] = [];
const MONO = "var(--font-mono), monospace";

const Frame = ({
  viewBox,
  label,
  caption,
  children,
}: {
  viewBox: string;
  /** Describes the diagram to screen readers */
  label: string;
  caption?: string;
  children: ReactNode;
}) => (
  <figure className="not-prose my-6">
    <div className="hx-plate overflow-x-auto p-3">
      <svg
        viewBox={viewBox}
        role="img"
        aria-label={label}
        className="mx-auto h-auto w-full max-w-[820px] min-w-[640px]"
        fontFamily="var(--font-sans), sans-serif"
      >
        {children}
      </svg>
    </div>
    {caption === undefined ? null : (
      <figcaption className="mt-2 text-center text-xs text-fd-muted-foreground">
        {caption}
      </figcaption>
    )}
  </figure>
);

const Node = ({
  x,
  y,
  w,
  h,
  title,
  sub = NO_LINES,
  accent = false,
  mono = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string[];
  accent?: boolean;
  mono?: boolean;
}) => {
  const top = y + (h - 16 - sub.length * 15) / 2 + 12;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill={C.card}
        stroke={accent ? C.accent : C.border}
        strokeWidth={accent ? 1.6 : 1}
      />
      <text
        x={x + w / 2}
        y={top}
        textAnchor="middle"
        fontSize={mono ? 12 : 13}
        fontWeight={600}
        fill={C.fg}
        fontFamily={mono ? MONO : undefined}
      >
        {title}
      </text>
      {sub.map((line, i) => (
        <text
          key={line}
          x={x + w / 2}
          y={top + 17 + i * 15}
          textAnchor="middle"
          fontSize={11}
          fill={C.muted}
        >
          {line}
        </text>
      ))}
    </g>
  );
};

const Arrow = ({
  d,
  accent = false,
  label,
  lx,
  ly,
}: {
  d: string;
  accent?: boolean;
  label?: string;
  lx?: number;
  ly?: number;
}) => {
  const id = useId();
  const color = accent ? C.accent : C.muted;
  return (
    <g>
      <marker
        id={id}
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M0 0L10 5L0 10z" fill={color} />
      </marker>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        markerEnd={`url(#${id})`}
      />
      {label === undefined ? null : (
        <text x={lx} y={ly} textAnchor="middle" fontSize={11} fill={C.muted}>
          {label}
        </text>
      )}
    </g>
  );
};

/** Which @httpx packages use which. */
export const PackageMap = () => (
  <Frame
    viewBox="0 0 800 300"
    label="Dependencies between the packages. xcache uses lru, stable-hash, compress and encode. compress uses encode. memo-intl uses lru. jwt-verify uses lru and plain-object. stable-hash and treeu use plain-object. json-api uses exception."
    caption="Dependencies between @httpx packages. The others have none of them."
  >
    <Node x={20} y={30} w={120} h={44} title="memo-intl" mono />
    <Node x={200} y={30} w={120} h={44} title="xcache" mono accent />
    <Node x={380} y={30} w={120} h={44} title="jwt-verify" mono />
    <Node x={540} y={30} w={100} h={44} title="treeu" mono />
    <Node x={680} y={30} w={100} h={44} title="json-api" mono />
    <Node x={20} y={226} w={120} h={44} title="lru" mono />
    <Node x={200} y={128} w={120} h={44} title="compress" mono />
    <Node x={200} y={226} w={120} h={44} title="encode" mono />
    <Node x={360} y={128} w={120} h={44} title="stable-hash" mono />
    <Node x={500} y={226} w={140} h={44} title="plain-object" mono />
    <Node x={680} y={226} w={100} h={44} title="exception" mono />
    <Arrow d="M80 74V224" />
    <Arrow d="M225 74C225 110 120 150 112 224" accent />
    <Arrow d="M260 74V126" accent />
    <Arrow d="M260 172V224" />
    <Arrow d="M322 60C352 90 352 190 322 236" accent />
    <Arrow d="M310 74C330 100 400 96 414 126" accent />
    <Arrow d="M380 66C200 110 190 200 142 238" />
    <Arrow d="M460 74C500 120 540 160 552 224" />
    <Arrow d="M440 172C460 210 480 230 498 240" />
    <Arrow d="M590 74V224" />
    <Arrow d="M730 74V224" />
  </Frame>
);

/** What runAsync() does on a hit and on a miss. */
export const XcacheFlow = () => (
  <Frame
    viewBox="0 0 800 260"
    label="runAsync builds a stable key and looks it up. On a hit the stored value is returned. On a miss, concurrent calls share one execution of the function, whose result is optionally compressed, stored and returned."
    caption="Errors are never stored: the next call runs the function again."
  >
    <Node
      x={16}
      y={100}
      w={130}
      h={60}
      title="runAsync()"
      sub={["key, fn"]}
      mono
    />
    <Node x={196} y={100} w={130} h={60} title="Look up" sub={["stable key"]} />
    <Node
      x={376}
      y={24}
      w={408}
      h={56}
      title="Hit: return the stored value"
      sub={["decompressed first when it was compressed"]}
      accent
    />
    <Node
      x={376}
      y={180}
      w={120}
      h={60}
      title="Deduplicate"
      sub={["one execution"]}
    />
    <Node
      x={532}
      y={180}
      w={100}
      h={60}
      title="fn()"
      sub={["your code"]}
      mono
    />
    <Node
      x={668}
      y={180}
      w={116}
      h={60}
      title="Store"
      sub={["compress, tag"]}
    />
    <Arrow d="M146 130H194" />
    <Arrow d="M326 118C350 118 350 52 374 52" accent />
    <Arrow d="M326 142C350 142 350 210 374 210" />
    <text x={326} y={204} fontSize={11} fill={C.muted}>
      miss
    </text>
    <Arrow d="M496 210H530" />
    <Arrow d="M632 210H666" />
    <Arrow d="M726 180V82" label="next calls" lx={762} ly={134} />
  </Frame>
);

/** The recency list of an LRU cache. */
export const LruList = () => {
  const keys = ["D", "B", "C", "A"];
  return (
    <Frame
      viewBox="0 0 800 170"
      label="A map gives access to the entries of a list ordered by recency. Reading B moves it to the head. When the cache is full, the entry at the tail, A, is evicted."
      caption="get() relinks the entry at the head. The tail is evicted when the cache is full."
    >
      <text x={110} y={34} fontSize={11} fill={C.muted}>
        head, most recent
      </text>
      <text x={690} y={34} textAnchor="end" fontSize={11} fill={C.muted}>
        tail, least recent
      </text>
      {keys.map((key, i) => (
        <Node
          key={key}
          x={110 + i * 160}
          y={50}
          w={100}
          h={48}
          title={key}
          mono
          accent={key === "B"}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Arrow d={`M${212 + i * 160} 66H${268 + i * 160}`} />
          <Arrow d={`M${268 + i * 160} 82H${212 + i * 160}`} />
        </g>
      ))}
      <Arrow
        d="M320 98C320 150 90 150 90 74H108"
        accent
        label="get(B)"
        lx={205}
        ly={154}
      />
      <Arrow d="M692 74H760" label="evicted" lx={728} ly={64} />
    </Frame>
  );
};

/** The queue, visited bits and hand of a SIEVE cache. */
export const SieveQueue = () => {
  const items: [key: string, visited: boolean][] = [
    ["F", false],
    ["E", true],
    ["D", false],
    ["C", true],
    ["B", false],
    ["A", true],
  ];
  return (
    <Frame
      viewBox="0 0 800 180"
      label="A queue from the newest entry F to the oldest A. A, C and E are marked as visited. The hand starts at A, clears its visited bit and moves on to B, which is not visited and is evicted."
      caption="The hand clears A (visited, second chance) and evicts B, the first unvisited entry."
    >
      <text x={60} y={30} fontSize={11} fill={C.muted}>
        newest
      </text>
      <text x={740} y={30} textAnchor="end" fontSize={11} fill={C.muted}>
        oldest
      </text>
      {items.map(([key, visited], i) => (
        <Node
          key={key}
          x={60 + i * 116}
          y={44}
          w={100}
          h={58}
          title={key}
          sub={[visited ? "visited" : "not visited"]}
          mono
          accent={key === "B"}
        />
      ))}
      <text x={690} y={152} textAnchor="middle" fontSize={12} fill={C.fg}>
        hand
      </text>
      <Arrow d="M690 138V106" />
      <Arrow
        d="M664 148H574V106"
        accent
        label="moves on, evicts B"
        lx={610}
        ly={166}
      />
    </Frame>
  );
};

/** Class hierarchy of the exceptions. */
export const ExceptionTree = () => (
  <Frame
    viewBox="0 0 800 290"
    label="HttpException extends Error. HttpClientException, for the 4xx codes, and HttpServerException, for the 5xx codes, extend HttpException. HttpNotFound and HttpBadRequest extend HttpClientException. HttpInternalServerError and HttpBadGateway extend HttpServerException."
    caption="Every level works with instanceof."
  >
    <Node
      x={300}
      y={14}
      w={200}
      h={46}
      title="Error"
      sub={["message, stack, cause"]}
      mono
    />
    <Node
      x={280}
      y={92}
      w={240}
      h={46}
      title="HttpException"
      sub={["statusCode, url, method, code, errorId"]}
      mono
      accent
    />
    <Node
      x={90}
      y={170}
      w={220}
      h={46}
      title="HttpClientException"
      sub={["4xx"]}
      mono
    />
    <Node
      x={490}
      y={170}
      w={220}
      h={46}
      title="HttpServerException"
      sub={["5xx"]}
      mono
    />
    <Node x={16} y={244} w={170} h={34} title="HttpNotFound" mono />
    <Node x={210} y={244} w={170} h={34} title="HttpBadRequest" mono />
    <Node x={410} y={244} w={200} h={34} title="HttpInternalServerError" mono />
    <Node x={630} y={244} w={154} h={34} title="HttpBadGateway" mono />
    <Arrow d="M400 92V62" />
    <Arrow d="M200 170C200 150 340 160 350 140" />
    <Arrow d="M600 170C600 150 460 160 450 140" />
    <Arrow d="M100 244L160 218" />
    <Arrow d="M295 244L240 218" />
    <Arrow d="M510 244L560 218" />
    <Arrow d="M707 244L640 218" />
  </Frame>
);

/** The parts of a DSN. */
export const DsnAnatomy = () => {
  const parts: [text: string, name: string, chars: number][] = [
    ["redis", "driver", 5],
    ["://", "", 3],
    ["user", "user", 4],
    [":", "", 1],
    ["p@/ssword", "pass", 9],
    ["@", "", 1],
    ["localhost", "host", 9],
    [":", "", 1],
    ["6379", "port", 4],
    ["/", "", 1],
    ["0", "db", 1],
    ["?", "", 1],
    ["ssl=true", "params", 8],
  ];
  const charWidth = 15.6;
  let x = 26;
  const positioned = parts.map(([text, name, chars]) => {
    const part = { text, name, x, width: chars * charWidth };
    x += part.width;
    return part;
  });
  return (
    <Frame
      viewBox="0 0 800 110"
      label="redis://user:p@/ssword@localhost:6379/0?ssl=true is split into the driver redis, the user, the password p@/ssword, the host localhost, the port 6379, the db 0 and the params ssl=true."
      caption="Special characters in the password don't need to be encoded."
    >
      {positioned.map(({ text, name, width, x }) => (
        <g key={x}>
          <text
            x={x}
            y={48}
            fontSize={26}
            fontFamily={MONO}
            fill={name === "" ? C.muted : C.fg}
            textLength={width}
            lengthAdjust="spacingAndGlyphs"
          >
            {text}
          </text>
          {name === "" ? null : (
            <>
              <path
                d={`M${x} 62H${x + width - 1}`}
                stroke={C.accent}
                strokeWidth={2}
              />
              <text
                x={x + width / 2}
                y={84}
                textAnchor="middle"
                fontSize={12}
                fill={C.muted}
              >
                {name}
              </text>
            </>
          )}
        </g>
      ))}
    </Frame>
  );
};

/** From any input to one canonical GTIN. */
export const GtinFlow = () => {
  const inputs = [
    ["36000291452", "number, zero lost"],
    ['"036000291452"', "UPC-A"],
    ['"0036000291452"', "UPC-A as EAN-13"],
  ];
  return (
    <Frame
      viewBox="0 0 800 220"
      label="The number 36000291452, the string 036000291452 and the string 0036000291452 are parsed to the same result: value 036000291452, type upca and gtin 00036000291452."
      caption="Three ways to write one product, one identifier to store."
    >
      {inputs.map(([title = "", sub = ""], i) => (
        <g key={title}>
          <Node
            x={16}
            y={14 + i * 68}
            w={200}
            h={54}
            title={title}
            sub={[sub]}
            mono
          />
          <Arrow d={`M216 ${41 + i * 68}C260 ${41 + i * 68} 260 109 306 109`} />
        </g>
      ))}
      <Node
        x={308}
        y={82}
        w={140}
        h={54}
        title="parseGtin()"
        sub={["never throws"]}
        mono
        accent
      />
      <Arrow d="M448 109H498" accent />
      <Node
        x={500}
        y={48}
        w={284}
        h={122}
        title='value: "036000291452"'
        sub={[
          "to display, print or encode",
          'type: "upca"',
          'gtin: "00036000291452"',
          "to store and compare",
        ]}
        mono
      />
    </Frame>
  );
};

/** The steps of JwtVerifier.safeParse(). */
export const JwtFlow = () => {
  const steps: [title: string, sub: string[], error: string][] = [
    ["Token", ["not empty"], "NotATokenError"],
    ["OIDC discovery", ["issuer, jwks_uri"], "FetchError"],
    ["Signature, claims", ["jose, RS256"], "JwtVerifyError"],
    ["Schema", ["optional"], "SchemaValidationError"],
  ];
  return (
    <Frame
      viewBox="0 0 800 170"
      label="safeParse checks that the token is not empty, fetches the OIDC discovery document, verifies the signature and claims with jose, then validates the payload with an optional schema. Each step has its own error class."
      caption="Each step can fail with its own error, returned and never thrown."
    >
      {steps.map(([title, sub, error], i) => (
        <g key={title}>
          <Node
            x={16 + i * 160}
            y={20}
            w={136}
            h={58}
            title={title}
            sub={sub}
          />
          <Arrow d={`M${152 + i * 160} 49H${174 + i * 160}`} />
          <Arrow d={`M${84 + i * 160} 78V120`} />
          <text
            x={84 + i * 160}
            y={140}
            textAnchor="middle"
            fontSize={11}
            fill={C.muted}
            fontFamily={MONO}
          >
            {error}
          </text>
        </g>
      ))}
      <Node
        x={656}
        y={20}
        w={128}
        h={58}
        title="data"
        sub={["payload..."]}
        mono
        accent
      />
    </Frame>
  );
};
