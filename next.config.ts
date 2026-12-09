import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  pageExtensions: ["ts", "tsx", "mdx"],
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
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
