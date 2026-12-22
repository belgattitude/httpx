import { llms, loader } from "fumadocs-core/source";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";

import { docsRoute } from "./shared";

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema,
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

/**
 * @link https://fumadocs.dev/docs/headless/source-api
 */
export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  plugins: [
    {
      name: "package-overview",
      transformPageTree: {
        // the folder already has the name of the package, label its main page
        // (ie: "(http)/exception/index.mdx") "Overview" in the sidebar
        file(node, filePath) {
          return filePath?.endsWith("/index.mdx") === true
            ? { ...node, name: "Overview" }
            : node;
        },
      },
    },
  ],
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText("processed")}`,
});
