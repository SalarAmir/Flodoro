export const CANONICAL_ORIGIN = "https://flodoro.app"

type StructuredData = Readonly<
  Record<string, unknown> & { "@type": string; "@id": string }
>

export type SeoPage = Readonly<{
  path: `/${string}`
  title: string
  description: string
  classification: "homepage" | "tool" | "article" | "flow" | "error"
  indexable: boolean
  sitemap: boolean
  social?: Readonly<{
    title?: string
    description?: string
    image: `/${string}`
    imageAlt: string
  }>
  structuredData?: readonly StructuredData[]
  lastModified?: string
}>

export function canonicalUrl(path: SeoPage["path"]) {
  return new URL(path, CANONICAL_ORIGIN).href
}

export function pageMetadata(page: SeoPage) {
  const canonical =
    page.classification === "error" ? null : canonicalUrl(page.path)
  const title = page.social?.title ?? page.title
  const description = page.social?.description ?? page.description
  const image = page.social ? canonicalUrl(page.social.image) : null
  const named = {
    description: page.description,
    robots: page.indexable ? "index, follow" : "noindex, follow",
    "twitter:card": image ? "summary_large_image" : "summary",
    "twitter:title": title,
    "twitter:description": description,
    ...(image && page.social
      ? { "twitter:image": image, "twitter:image:alt": page.social.imageAlt }
      : {}),
  }
  const openGraph = {
    "og:type": page.classification === "article" ? "article" : "website",
    "og:site_name": "Flodoro",
    "og:title": title,
    "og:description": description,
    ...(canonical ? { "og:url": canonical } : {}),
    ...(image && page.social
      ? { "og:image": image, "og:image:alt": page.social.imageAlt }
      : {}),
  }
  const schema = page.structuredData?.length
    ? { "@context": "https://schema.org", "@graph": page.structuredData }
    : null

  return { canonical, named, openGraph, schema }
}

const home = canonicalUrl("/")

function accountPage(
  path: SeoPage["path"],
  title: string,
  description: string
) {
  return {
    path,
    title: `${title} — Flodoro`,
    description,
    classification: "flow",
    indexable: false,
    sitemap: false,
  } satisfies SeoPage
}

export const seoPages = {
  landing: {
    path: "/",
    title: "Flodoro — Free Random Pomodoro & Gamified Focus Timer",
    description:
      "Try a free focus timer that rolls a whole-minute session for you. Explore cozy worlds, collect keepsakes, and earn timed breaks. No account required.",
    classification: "homepage",
    indexable: true,
    sitemap: true,
    social: {
      title: "Flodoro — A little room to focus",
      image: "/flodoro/greenhouse.jpg",
      imageAlt: "A sunlit greenhouse with ferns and a small brass lantern",
    },
    structuredData: [
      {
        "@type": "Organization",
        "@id": home + "#organization",
        name: "Flodoro",
        url: home,
        logo: canonicalUrl("/flodoro/mark.svg"),
      },
      {
        "@type": "WebSite",
        "@id": home + "#website",
        name: "Flodoro",
        url: home,
        inLanguage: "en",
        publisher: { "@id": home + "#organization" },
      },
      {
        "@type": "WebApplication",
        "@id": home + "#focus-timer",
        name: "Flodoro",
        url: home,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Web browser",
        isAccessibleForFree: true,
        description:
          "A browser focus timer with randomized work durations, illustrated missions, and earnable rewards.",
        publisher: { "@id": home + "#organization" },
      },
    ],
  },
  app: {
    path: "/app",
    title: "Focus Timer — Flodoro",
    description:
      "Set a task, reveal a randomized focus session, and open your browser-saved progress and rewards.",
    classification: "tool",
    indexable: false,
    sitemap: false,
  },
  onboarding: {
    path: "/onboarding",
    title: "Discover Your Focus Style — Flodoro",
    description:
      "Explore your focus preferences in an optional, on-device questionnaire, then head to the Flodoro timer.",
    classification: "flow",
    indexable: false,
    sitemap: false,
  },
  login: accountPage(
    "/login",
    "Sign In",
    "Sign in to your optional Flodoro account."
  ),
  signup: accountPage(
    "/signup",
    "Create Account",
    "Create an optional Flodoro account."
  ),
  forgotPassword: accountPage(
    "/forgot-password",
    "Forgot Password",
    "Request a Flodoro password reset email."
  ),
  resetPassword: accountPage(
    "/reset-password",
    "Reset Password",
    "Set a new password with a Flodoro recovery link."
  ),
  authCallback: accountPage(
    "/auth/callback",
    "Verify Email Link",
    "Open a Flodoro verification or recovery link."
  ),
  account: accountPage(
    "/account",
    "Account Settings",
    "Manage your Flodoro profile and view your membership."
  ),
  privacy: accountPage(
    "/privacy",
    "Privacy",
    "Learn how Flodoro handles local progress, optional accounts, and analytics."
  ),
  missing: {
    path: "/404.html",
    title: "Page Not Found — Flodoro",
    description:
      "This Flodoro page could not be found. Visit the homepage or open the focus timer.",
    classification: "error",
    indexable: false,
    sitemap: false,
  },
} satisfies Record<string, SeoPage>
