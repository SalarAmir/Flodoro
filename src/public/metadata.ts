import { canonicalUrl, type SeoPage } from "@/lib/seo"
import { publicContent, publicPaths, type PublicKey } from "./catalog"

export const contentSeoPages = Object.fromEntries(
  (Object.keys(publicContent) as PublicKey[]).map((key) => {
    const content = publicContent[key]
    const path = publicPaths[key]
    const url = canonicalUrl(path)
    const directory =
      content.section === "guides"
        ? "/blog"
        : content.section === "tools"
          ? "/tools"
          : "/"
    const trail = [{ name: "Flodoro", item: canonicalUrl("/") }]
    if (directory !== "/" && path !== directory) {
      trail.push({
        name: content.section === "guides" ? "Guides" : "Tools",
        item: canonicalUrl(directory),
      })
    }
    trail.push({ name: content.title, item: url })
    const image = "/flodoro/greenhouse.jpg"
    const page: SeoPage = {
      path,
      title: content.title + " — Flodoro",
      description: content.description,
      classification: content.article ? "article" : "tool",
      indexable: true,
      sitemap: true,
      social: {
        image,
        imageAlt: "A sunlit greenhouse framing a quiet place to work",
      },
      lastModified: content.article?.modified,
      structuredData: [
        {
          "@type": "BreadcrumbList",
          "@id": url + "#breadcrumbs",
          itemListElement: trail.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            ...item,
          })),
        },
        content.article
          ? {
              "@type": "BlogPosting",
              "@id": url + "#article",
              headline: content.title,
              description: content.description,
              url,
              mainEntityOfPage: url,
              image: canonicalUrl(image),
              author: {
                "@type": "Organization",
                name: content.article.author,
                url: canonicalUrl("/"),
              },
              publisher: { "@id": canonicalUrl("/") + "#organization" },
              ...(content.article.published
                ? { datePublished: content.article.published }
                : {}),
              ...(content.article.modified
                ? { dateModified: content.article.modified }
                : {}),
            }
          : key === "blog" || key === "tools"
            ? {
                "@type": "CollectionPage",
                "@id": url + "#collection",
                name: content.title,
                url,
                description: content.description,
              }
            : {
                "@type": "WebApplication",
                "@id": url + "#tool",
                name: content.title,
                url,
                description: content.description,
                applicationCategory: "ProductivityApplication",
                isAccessibleForFree: true,
              },
      ],
    }
    return [key, page]
  })
) as Record<PublicKey, SeoPage>
