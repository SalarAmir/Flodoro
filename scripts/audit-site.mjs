import assert from "node:assert/strict"

const origin = process.argv[2] ?? "https://flodoro.app"
const canonical = "https://flodoro.app"
const live = origin === canonical
const site = (path) =>
  fetch(new URL(path, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  })
const sitemap = await site("/sitemap.xml")
assert.equal(sitemap.status, 200)
const urls = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
  ([, url]) => url
)
assert(urls.length > 1)
assert.equal(new Set(urls).size, urls.length)
const robots = await site("/robots.txt")
assert.equal(robots.status, 200)
assert((await robots.text()).includes(`Sitemap: ${canonical}/sitemap.xml`))
const titles = new Set()
const descriptions = new Set()
const links = new Set()
const imagePaths = new Set(["/flodoro/mark.svg"])

for (const url of urls) {
  const parsed = new URL(url)
  assert(parsed.origin === canonical && !parsed.hash && !parsed.search, url)
  const response = await site(parsed.pathname)
  assert.equal(response.status, 200, url)
  const html = await response.text()
  assert(
    (response.headers.get("content-type") ?? "").includes("text/html"),
    url
  )
  assert(!response.headers.get("x-robots-tag")?.includes("noindex"), url)
  if (live) {
    assert(
      response.headers
        .get("content-security-policy")
        ?.includes("script-src 'self'"),
      url
    )
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", url)
    assert.equal(
      response.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
      url
    )
  }
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, url)
  assert(html.includes('data-prerendered="true"'), url)
  assert(
    html.includes(`<link rel="canonical" href="${url}" data-flodoro-seo>`),
    url
  )
  assert(html.includes('name="robots" content="index, follow"'), url)
  assert(html.includes(`property="og:url" content="${url}"`), url)
  assert(
    html.includes('property="og:title"') &&
      html.includes('property="og:description"'),
    url
  )
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1]
  assert(image && new URL(image).origin === canonical, url)
  imagePaths.add(new URL(image).pathname)
  const title = html.match(/<title>(.*?)<\/title>/)?.[1]
  const description = html.match(/name="description" content="([^"]+)"/)?.[1]
  assert(title && !titles.has(title), url)
  assert(description && !descriptions.has(description), url)
  titles.add(title)
  descriptions.add(description)
  const rawSchema = html.match(
    /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s
  )?.[1]
  assert(rawSchema, url)
  const schema = JSON.parse(rawSchema)
  assert.equal(schema["@context"], "https://schema.org", url)
  assert(
    schema["@graph"].length >= 2 &&
      schema["@graph"].every((node) => node["@type"] && node["@id"]),
    url
  )
  if (parsed.pathname.startsWith("/blog/")) {
    const article = schema["@graph"].find(
      (node) => node["@type"] === "BlogPosting"
    )
    assert(
      article?.datePublished &&
        html.toLowerCase().includes(`datetime="${article.datePublished}"`),
      url
    )
  }
  for (const [, href] of html.matchAll(/<a\b[^>]*href="(\/(?!\/)[^"]*)"/g))
    links.add(href)
  for (const [, src] of html.matchAll(/<img\b[^>]*src="(\/flodoro\/[^"]+)"/g))
    imagePaths.add(src)
}

for (const href of links) assert.equal((await site(href)).status, 200, href)
for (const path of imagePaths) {
  const response = await site(path)
  assert.equal(response.status, 200, path)
  assert(response.headers.get("content-type")?.startsWith("image/"), path)
}
for (const path of [
  "/app",
  "/onboarding",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
  "/account",
  "/privacy",
]) {
  const response = await site(path)
  assert.equal(response.status, 200, path)
  assert(
    (await response.text()).includes('name="robots" content="noindex, follow"'),
    path
  )
  assert(!urls.includes(canonical + path), path)
}
for (const path of [
  "/unknown-phase-three-check",
  "/chrome-extension",
  "/tools/25-minute-timer",
]) {
  assert.equal((await site(path)).status, 404, path)
}
if (live) {
  for (const alias of ["https://www.flodoro.app/", "http://flodoro.app/"]) {
    const response = await fetch(alias, { signal: AbortSignal.timeout(15_000) })
    assert.equal(response.url, canonical + "/", alias)
    assert.equal(response.status, 200, alias)
  }
}
console.log(
  `Verified ${urls.length} canonical documents, ${links.size} internal link targets and ${imagePaths.size} images at ${origin}.`
)
