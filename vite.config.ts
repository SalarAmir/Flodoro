import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { readBetaConfig } from "./src/lib/beta-config.ts"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { publicUrl } = readBetaConfig({
    VITE_PUBLIC_URL: loadEnv(mode, import.meta.dirname, "VITE_PUBLIC_URL")
      .VITE_PUBLIC_URL,
  })
  const image = publicUrl && new URL("/flodoro/greenhouse.jpg", publicUrl).href
  const imageAlt = "A sunlit greenhouse with ferns and a small brass lantern"
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "flodoro-social-metadata",
        transformIndexHtml() {
          return [
            {
              tag: "meta",
              attrs: {
                name: "twitter:card",
                content: image ? "summary_large_image" : "summary",
              },
            },
            ...(publicUrl && image
              ? [
                  { tag: "link", attrs: { rel: "canonical", href: publicUrl } },
                  {
                    tag: "meta",
                    attrs: { property: "og:url", content: publicUrl },
                  },
                  {
                    tag: "meta",
                    attrs: { property: "og:image", content: image },
                  },
                  {
                    tag: "meta",
                    attrs: { property: "og:image:alt", content: imageAlt },
                  },
                  {
                    tag: "meta",
                    attrs: { name: "twitter:image", content: image },
                  },
                  {
                    tag: "meta",
                    attrs: { name: "twitter:image:alt", content: imageAlt },
                  },
                ]
              : []),
          ]
        },
      },
    ],
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "./src"),
      },
    },
  }
})
