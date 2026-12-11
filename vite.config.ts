import mdx from "@mdx-js/rollup";
import { reactRouter } from "@react-router/dev/vite";
import rehypeShiki from "@shikijs/rehype";
import remarkGfm from "remark-gfm";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import remarkLessonOutline from "./src/remark-lesson-outline.mjs";

export default defineConfig({
  resolve: {
    // An alias, not tsconfig paths: those skip files outside tsconfig, like MDX.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [
    {
      // MDX compiles to JS before React Router reads Lessons as route modules.
      enforce: "pre",
      ...mdx({
        providerImportSource: "@/mdx-components",
        remarkPlugins: [remarkGfm, remarkLessonOutline],
        rehypePlugins: [
          [
            rehypeShiki,
            {
              theme: "vitesse-light",
              langs: ["ts", "tsx", "js", "json", "bash", "http", "sql", "text"],
            },
          ],
        ],
      }),
    },
    reactRouter(),
  ],
});
