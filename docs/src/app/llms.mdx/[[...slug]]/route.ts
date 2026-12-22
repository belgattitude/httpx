import { notFound } from "next/navigation";

import { getPageMarkdownUrl } from "@/lib/shared";
import { docsLlms, source } from "@/lib/source";

export const revalidate = false;

export async function GET(
  _req: Request,
  { params }: RouteContext<"/llms.mdx/[[...slug]]">
) {
  const { slug } = await params;
  // remove the appended "content.md"
  const page = source.getPage(slug?.slice(0, -1));
  if (!page) {
    notFound();
  }

  return new Response(await docsLlms.page(page), {
    headers: {
      "Content-Type": "text/markdown",
    },
  });
}

// all the pages are known at build time: 404 for the others
export const dynamicParams = false;

export function generateStaticParams() {
  return source.getPages().map((page) => {
    return { slug: getPageMarkdownUrl(page).segments };
  });
}
