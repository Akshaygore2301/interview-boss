import type { Config } from "@react-router/dev/config";
import { rename } from "node:fs/promises";
import path from "node:path";

export default {
  appDirectory: "src",
  // A fully static site: every route except Not found renders to HTML at
  // build time.
  ssr: false,
  prerender: ({ getStaticPaths }) => getStaticPaths(),
  // Unknown paths get the SPA fallback, which renders the Not found route.
  // Static hosts serve 404.html for paths they do not have.
  async buildEnd({ reactRouterConfig }) {
    const client = path.join(reactRouterConfig.buildDirectory, "client");
    await rename(
      path.join(client, "__spa-fallback.html"),
      path.join(client, "404.html"),
    );
  },
} satisfies Config;
