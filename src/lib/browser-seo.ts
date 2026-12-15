import { pageMetadata, type SeoPage } from "./seo"

export function applyPageMetadata(page: SeoPage) {
  if (document.title === page.title) return

  document.title = page.title
  document.head
    .querySelectorAll("[data-flodoro-seo]")
    .forEach((tag) => tag.remove())
  const { canonical, named, openGraph, schema } = pageMetadata(page)

  function append(tag: HTMLElement) {
    tag.setAttribute("data-flodoro-seo", "")
    document.head.append(tag)
  }

  if (canonical) {
    const link = document.createElement("link")
    link.rel = "canonical"
    link.href = canonical
    append(link)
  }
  for (const [attribute, values] of [
    ["name", named],
    ["property", openGraph],
  ] as const) {
    for (const [name, value] of Object.entries(values)) {
      const tag = document.createElement("meta")
      tag.setAttribute(attribute, name)
      tag.content = value
      append(tag)
    }
  }
  if (schema) {
    const script = document.createElement("script")
    script.type = "application/ld+json"
    script.textContent = JSON.stringify(schema)
    append(script)
  }
}
