import { readFile, mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { loadEnv } from "vite"
import { indexNowKey } from "./indexnow-config.mjs"
process.env.NODE_ENV = "production"
const { CANONICAL_ORIGIN, canonicalUrl, pageMetadata, renderPage, seoPages } =
  await import("../node_modules/.cache/flodoro-seo/render.js")

const root = new URL("../", import.meta.url)
const dist = new URL("dist/", root)
const env = loadEnv("production", fileURLToPath(root), "FLODORO_")
const template = await readFile(new URL("index.html", dist), "utf8")
const headSlot = "<!--flodoro:head-->"
const rootSlot = '<div id="root"></div>'
if (!template.includes(headSlot) || !template.includes(rootSlot)) {
  throw new Error("Vite's HTML output is missing a Flodoro prerender slot.")
}

function escape(value) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]
  )
}

function meta(name, content, key = "name", managed = true) {
  return `<meta ${key}="${name}" content="${escape(content)}"${managed ? " data-flodoro-seo" : ""}>`
}

function head(route, page) {
  const { canonical, named, openGraph, schema } = pageMetadata(page)
  const verification =
    route === "landing"
      ? [
          ["google-site-verification", env.FLODORO_GOOGLE_SITE_VERIFICATION],
          ["msvalidate.01", env.FLODORO_BING_SITE_VERIFICATION],
        ].flatMap(([name, value]) =>
          value?.trim() ? [meta(name, value.trim(), "name", false)] : []
        )
      : []
  const tags = [
    `<title>${escape(page.title)}</title>`,
    ...(canonical
      ? [`<link rel="canonical" href="${escape(canonical)}" data-flodoro-seo>`]
      : []),
    ...Object.entries(named).map(([name, value]) => meta(name, value)),
    ...Object.entries(openGraph).map(([name, value]) =>
      meta(name, value, "property")
    ),
    ...verification,
  ]
  if (schema) {
    const json = JSON.stringify(schema).replace(/</g, "\\u003c")
    tags.push(
      `<script type="application/ld+json" data-flodoro-seo>${json}</script>`
    )
  }
  return tags.join("\n    ")
}

for (const [route, page] of Object.entries(seoPages)) {
  const { markup, hydrate } = await renderPage(route)
  let document = template
    .replace(headSlot, () => head(route, page))
    .replace(
      rootSlot,
      () =>
        `<div id="root"${hydrate ? ' data-prerendered="true"' : ""}>${markup}</div>`
    )
  if (page.classification === "error") {
    document = document
      .replace(/<script\b[^>]*type="module"[^>]*><\/script>/g, "")
      .replace(/<link\b[^>]*rel="modulepreload"[^>]*>/g, "")
  }
  const filename =
    page.path === "/"
      ? "index.html"
      : page.path.slice(1).replace(/(?:\.html)?$/, ".html")
  const output = new URL(filename, dist)
  await mkdir(new URL("./", output), { recursive: true })
  await writeFile(output, document)
  console.log(`SEO HTML: ${filename}`)
}

const urls = Object.values(seoPages).filter(
  (page) => page.indexable && page.sitemap
)
await writeFile(
  new URL("sitemap.xml", dist),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (page) =>
        `  <url><loc>${escape(canonicalUrl(page.path))}</loc>` +
        (page.lastModified
          ? `<lastmod>${escape(page.lastModified)}</lastmod>`
          : "") +
        "</url>"
    ),
    "</urlset>\n",
  ].join("\n")
)
await writeFile(
  new URL("robots.txt", dist),
  `User-agent: *\nAllow: /\nSitemap: ${CANONICAL_ORIGIN}/sitemap.xml\n`
)

const verificationKey = indexNowKey(env.FLODORO_INDEXNOW_KEY)
await writeFile(new URL(verificationKey + ".txt", dist), verificationKey + "\n")
