import "@fontsource-variable/geist-mono";
import geistMonoLatin from "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url";
import "@fontsource-variable/inter";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { Links, Outlet, Scripts, ScrollRestoration } from "react-router";
import { Shell } from "@/components/shell/Shell";
import "./app/globals.css";

export function links() {
  return [
    { rel: "icon", href: "/favicon.ico" },
    ...[interLatin, geistMonoLatin].map((href) => ({
      rel: "preload",
      href,
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous" as const,
    })),
  ];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Links />
        {import.meta.env.DEV && (
          <script
            src="//unpkg.com/react-grab/dist/index.global.js"
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** What 404.html shows until the app loads and renders the Not found route. */
export function HydrateFallback() {
  return <Shell>{null}</Shell>;
}

export default function App() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}
