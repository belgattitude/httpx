import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { BenchChart } from "./bench-chart";
import {
  DsnAnatomy,
  ExceptionTree,
  GtinFlow,
  JwtFlow,
  LruList,
  PackageMap,
  SieveQueue,
  XcacheFlow,
} from "./diagrams";
import { PackageLinks, PackageTable } from "./packages";

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Accordion,
    Accordions,
    BenchChart,
    DsnAnatomy,
    ExceptionTree,
    GtinFlow,
    JwtFlow,
    LruList,
    PackageLinks,
    PackageMap,
    PackageTable,
    SieveQueue,
    Step,
    Steps,
    Tab,
    Tabs,
    XcacheFlow,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
