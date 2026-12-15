import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig(({ isPreview, isSsrBuild }) => ({
  appType: isPreview ? "mpa" : "spa",
  plugins: [react(), tailwindcss()],
  build: { copyPublicDir: !isSsrBuild },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
}))
