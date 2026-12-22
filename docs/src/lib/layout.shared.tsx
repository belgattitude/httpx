import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

import { Logo } from "@/components/logo";

import { githubUrl } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <Logo />,
    },
    links: [
      { text: "Getting started", url: "/getting-started", active: "url" },
      { text: "Sponsors", url: "/sponsors", active: "url" },
    ],
    githubUrl,
  };
}
