import { weglotPlugin } from "@weglot/translate-react/vite";
import { vlyPlugin } from "@vly-ai/integrations";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv, type Plugin } from "vite";

// Inline the built JS and CSS into index.html so the app loads from a single
// HTML file. No separate chunk/CSS requests, so a slow or filtered network can
// never leave the loading screen stuck on a missing file.
function inlineBundlePlugin(): Plugin {
  return {
    name: "genova-inline-bundle",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const htmlKey = Object.keys(bundle).find(
        (key) => key === "index.html" || key.endsWith("/index.html"),
      );
      const htmlAsset = htmlKey ? bundle[htmlKey] : undefined;
      if (!htmlAsset || htmlAsset.type !== "asset") return;
      let html = String(htmlAsset.source);

      // Inline stylesheets.
      html = html.replace(
        /<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
        (match, href: string) => {
          const key = href.replace(/^\//, "");
          const asset = bundle[key];
          if (!asset || asset.type !== "asset") return match;
          delete bundle[key];
          const css = String(asset.source).replace(/<\/style/gi, "<\\/style");
          return `<style>${css}</style>`;
        },
      );

      // Inline the entry script (all routes are in this one file).
      html = html.replace(
        /<script([^>]*?)src="([^"]+)"([^>]*)><\/script>/g,
        (match, _pre: string, src: string) => {
          const key = src.replace(/^\//, "");
          const chunk = bundle[key];
          if (!chunk || chunk.type !== "chunk") return match;
          delete bundle[key];
          // With inlineDynamicImports Vite leaves the __VITE_PRELOAD__ placeholder
          // unreplaced; there are no separate chunks to preload, so use an empty list.
          const code = chunk.code
            .replace(/__VITE_PRELOAD__/g, "[]")
            .replace(/<\/script/gi, "<\\/script");
          return `<script type="module">${code}</script>`;
        },
      );

      // No preload links are needed when everything is inline.
      html = html.replace(/<link[^>]+rel="modulepreload"[^>]*>\s*/g, "");

      htmlAsset.source = html;
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { WEGLOT_API_KEY } = loadEnv(mode, ".", "");

  return {
  plugins: [
    ...(WEGLOT_API_KEY && mode !== "test"
      ? [weglotPlugin({ apiKey: WEGLOT_API_KEY, sourceRoot: "src" })]
      : []),
    vlyPlugin(),
    react(),
    tailwindcss(),
    inlineBundlePlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    sourcemap: false,
    // Inline fonts and images (as data URLs) so nothing loads from an external URL.
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      output: {
        // One JS file for the whole app, no runtime chunk loading.
        inlineDynamicImports: true,
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    chunkSizeWarningLimit: 6000,
    target: 'esnext',
    minify: 'esbuild',
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router',
      '@convex-dev/auth/react',
    ],
  },
  server: {
    hmr: {
      overlay: false,
    },
  },
  };
});
