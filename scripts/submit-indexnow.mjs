import { loadEnv } from "vite"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { indexNowKey } from "./indexnow-config.mjs"
import {
  CANONICAL_ORIGIN,
  canonicalUrl,
  seoPages,
} from "../node_modules/.cache/flodoro-seo/render.js"

const root = fileURLToPath(new URL("../", import.meta.url))
const env = loadEnv("production", root, "FLODORO_")
const key = indexNowKey(env.FLODORO_INDEXNOW_KEY)

const allowed = new Set(
  Object.values(seoPages)
    .filter((page) => page.indexable && page.sitemap)
    .map((page) => canonicalUrl(page.path))
)
const [mode, ...rest] = process.argv.slice(2)
const removal = mode === "--removed"
const urls = [
  ...new Set(removal ? rest.slice(1) : [mode, ...rest].filter(Boolean)),
]
const previous =
  removal && rest[0]
    ? new Set(
        Array.from(
          (await readFile(rest[0], "utf8")).matchAll(/<loc>(.*?)<\/loc>/gs),
          ([, url]) => url.trim()
        )
      )
    : null
const canonicalPublicUrl =
  /^https:\/\/flodoro\.app\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/
const reservedPath =
  /^https:\/\/flodoro\.app\/(?:app|onboarding|account|settings|checkout|admin|test)(?:\/|$)/
if (
  !urls.length ||
  urls.some((url) =>
    removal
      ? !previous?.has(url) ||
        !canonicalPublicUrl.test(url) ||
        reservedPath.test(url) ||
        allowed.has(url)
      : !allowed.has(url)
  )
) {
  throw new Error(
    "Pass changed canonical URLs from the public catalog, or use --removed previous-sitemap.xml followed by formerly published URLs."
  )
}

const keyLocation = canonicalUrl("/" + key + ".txt")
const keyResponse = await fetch(keyLocation, {
  redirect: "error",
  signal: AbortSignal.timeout(15_000),
})
if (!keyResponse.ok || (await keyResponse.text()).trim() !== key) {
  throw new Error(
    "The IndexNow verification file is not live on the canonical domain."
  )
}

for (const url of urls) {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  })
  if (removal) {
    if (response.status !== 404 && response.status !== 410) {
      throw new Error(`The retired public URL still resolves: ${url}`)
    }
    continue
  }
  const html = await response.text()
  if (
    !response.ok ||
    response.headers.get("x-robots-tag")?.toLowerCase().includes("noindex") ||
    !html.includes(`<link rel="canonical" href="${url}" data-flodoro-seo>`) ||
    !html.includes(
      '<meta name="robots" content="index, follow" data-flodoro-seo>'
    )
  ) {
    throw new Error(
      `The current public document is not live and indexable: ${url}`
    )
  }
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(CANONICAL_ORIGIN).hostname,
    key,
    keyLocation,
    urlList: urls,
  }),
  signal: AbortSignal.timeout(15_000),
})
if (response.status !== 200 && response.status !== 202) {
  throw new Error(`IndexNow returned HTTP ${response.status}.`)
}
console.log(
  `IndexNow accepted ${urls.length} URL(s) with HTTP ${response.status}.`
)
