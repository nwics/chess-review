import type { NextConfig } from "next";

const config: NextConfig = {
  // The app has no server code: `next build` writes a static site to out/.
  output: "export",
  // Writes learn/index.html, which every static host serves at /learn/.
  trailingSlash: true,
  // Set when the site lives in a subfolder, such as /chess-review on GitHub Pages.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  turbopack: { root: __dirname },
};
export default config;
