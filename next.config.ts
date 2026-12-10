import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "export",
  pageExtensions: ["ts", "tsx", "mdx"],
};

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      "remark-gfm",
      // An absolute path: the MDX loader resolves plugin names from node_modules.
      path.resolve("src/remark-lesson-outline.mjs"),
    ],
    rehypePlugins: [
      [
        "@shikijs/rehype",
        {
          theme: "vitesse-light",
          langs: ["ts", "tsx", "js", "json", "bash", "http", "sql", "text"],
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);
