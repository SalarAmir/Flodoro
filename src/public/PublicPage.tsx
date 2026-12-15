import {
  ArrowRight,
  BookOpen,
  Compass,
  Hourglass,
  Lamp,
  Leaf,
  Sparkles,
} from "lucide-react"
import { SceneImage, sceneColors } from "@/components/flodoro/primitives"
import { useApplyTheme } from "@/components/theme-provider"
import { sceneFor } from "@/lib/environments"
import { pageSlugs } from "@/lib/acquisition"
import { defaultSettings, type Theme } from "@/lib/settings"
import {
  publicContent,
  publicPaths,
  type PublicContent,
  type PublicKey,
} from "./catalog"
import { FocusTool } from "./FocusTool"
import { PlanningTool } from "./PlanningTool"
import { capturePublic, usePublicAnalytics } from "./telemetry"

const toolKeys = [
  "random",
  "study",
  "calculator",
  "schedule",
  "challenge",
] as const
const guideKeys = [
  "variableGuide",
  "flexibleGuide",
  "rewardsGuide",
  "studyGuide",
] as const

const nextSteps: Partial<Record<PublicKey, string>> = {
  random: "Make your next focus block an adventure",
  flexible: "Try a focus routine you can change",
  rewards: "Start a mission and earn your first rewards",
  study: "Take your next study block into Flodoro",
  calculator: "Put the next block on the clock",
  schedule: "Start the first block in your plan",
  challenge: "Discover a full Flodoro mission",
}

function AppLink({
  route,
  children,
  primary = false,
}: {
  route: PublicKey
  children: string
  primary?: boolean
}) {
  return (
    <a
      href={"/app?from=" + pageSlugs[route]}
      className={
        primary ? "fd-button fd-button-primary" : "fd-button experience-link"
      }
      onClick={() =>
        capturePublic(route, "full_flodoro_cta_clicked", { destination: "app" })
      }
    >
      {children}
      <ArrowRight aria-hidden="true" />
    </a>
  )
}

function RelatedLinks({ keys }: { keys: readonly PublicKey[] }) {
  return (
    <ul className="public-related">
      {keys.map((key) => (
        <li key={key}>
          <a href={publicPaths[key]}>
            {publicContent[key].title}
            <ArrowRight aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  )
}

function Directory({ guides }: { guides: boolean }) {
  const keys = guides ? guideKeys : toolKeys
  return (
    <ul className="public-directory">
      {keys.map((key) => {
        const item = publicContent[key]
        const scene = sceneFor(item.scene)
        return (
          <li key={key}>
            <a href={publicPaths[key]}>
              {guides && (
                <div className="public-entry-art" style={sceneColors(scene)}>
                  <SceneImage scene={scene} loading="lazy" />
                </div>
              )}
              <div className="public-entry-copy">
                {!guides && (
                  <span className="experience-icon">
                    {key === "challenge" ? (
                      <Compass aria-hidden="true" />
                    ) : key === "schedule" ? (
                      <BookOpen aria-hidden="true" />
                    ) : (
                      <Hourglass aria-hidden="true" />
                    )}
                  </span>
                )}
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                <span className="public-entry-link">
                  {guides ? "Read the guide" : "Open tool"}
                  <ArrowRight aria-hidden="true" />
                </span>
              </div>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function PageCopy({ page }: { page: PublicContent }) {
  return (
    <div className="public-prose">
      {page.sections?.map(({ heading, paragraphs, steps }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {steps && (
            <ol>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
        </section>
      ))}
      {page.faq && (
        <section aria-labelledby="public-faq">
          <h2 id="public-faq">Common questions</h2>
          {page.faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      )}
      {page.references && (
        <section>
          <h2>References</h2>
          <ul>
            {page.references.map(({ label, url }) => (
              <li key={url}>
                <a href={url}>{label}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export function PublicPage({
  route,
  theme = defaultSettings.theme,
}: {
  route: PublicKey
  theme?: Theme
}) {
  const page = publicContent[route]
  const article = page.article
  const scene = sceneFor(page.scene)
  const directory = route === "tools" || route === "blog"
  const sectionLink =
    page.section === "guides"
      ? "/blog"
      : page.section === "tools"
        ? "/tools"
        : "/"
  const label =
    page.section === "guides"
      ? "Guides"
      : page.section === "tools"
        ? "Free tools"
        : "Focus with Flodoro"
  useApplyTheme(theme)
  usePublicAnalytics(route)

  return (
    <div className="app-frame experience public-content">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="experience-header">
        <div className="experience-shell experience-header-inner">
          <a className="fd-button experience-brand" href="/">
            <span>
              <Lamp aria-hidden="true" />
            </span>
            Flodoro
          </a>
          <nav className="public-section-links" aria-label="Public pages">
            <a
              href="/tools"
              aria-current={route === "tools" ? "page" : undefined}
            >
              Tools
            </a>
            <a
              href="/blog"
              aria-current={route === "blog" ? "page" : undefined}
            >
              Guides
            </a>
          </nav>
          <AppLink route={route}>Open Flodoro</AppLink>
        </div>
      </header>
      <main
        id="main-content"
        className="experience-shell public-content-main"
        tabIndex={-1}
      >
        <div className="public-page-intro">
          {!directory && (
            <a className="eyebrow public-location" href={sectionLink}>
              {label}
            </a>
          )}
          <h1>{page.title}</h1>
          <p>{page.description}</p>
          {article && (
            <p className="public-byline">
              By {article.author}
              {article.published && (
                <>
                  {" "}
                  ·{" "}
                  <time dateTime={article.published}>{article.published}</time>
                </>
              )}
              {article.modified && (
                <>
                  {" "}
                  · Updated{" "}
                  <time dateTime={article.modified}>{article.modified}</time>
                </>
              )}
            </p>
          )}
        </div>
        {directory && <Directory guides={route === "blog"} />}
        {article && (
          <figure className="public-cover" style={sceneColors(scene)}>
            <SceneImage scene={scene} fetchPriority="high" />
          </figure>
        )}
        {(route === "random" ||
          route === "study" ||
          route === "rewards" ||
          route === "flexible" ||
          route === "challenge") && (
          <FocusTool kind={route} defaultScene={page.scene} />
        )}
        {(route === "calculator" || route === "schedule") && (
          <PlanningTool study={route === "schedule"} />
        )}
        <div className="public-reading-layout">
          {!directory && <PageCopy page={page} />}
          <aside className="public-reading-side">
            <h2>{directory ? "Try next" : "Explore next"}</h2>
            <RelatedLinks keys={page.related} />
          </aside>
        </div>
        <section className="public-tool-cta">
          <span className="experience-icon">
            <Sparkles aria-hidden="true" />
          </span>
          <div>
            <h2>{nextSteps[route] ?? "Put an idea into practice"}</h2>
            <p>
              Reveal a randomized duration, settle into an illustrated room, and
              collect rewards for completed focus.
            </p>
          </div>
          <AppLink route={route} primary>
            {route === "rewards" || route === "challenge"
              ? "Start a Flodoro mission"
              : "Open the full Flodoro app"}
          </AppLink>
        </section>
      </main>
      <footer className="experience-shell public-page-footer">
        <nav aria-label="Footer">
          <a href="/">Product</a>
          <a href="/tools">Free tools</a>
          <a href="/blog">Guides</a>
          <a href="#tools-privacy">Privacy</a>
        </nav>
        <details id="tools-privacy">
          <summary>
            <Leaf aria-hidden="true" /> Privacy on public tools
          </summary>
          <p>
            Tool choices and schedules stay in your browser. A standalone timer
            uses this tab’s session storage.
          </p>
          <p>
            Optional analytics shares page categories, tool actions, and timer
            durations with PostHog. Manage consent under Preferences → Privacy.{" "}
            <a href="/app">Open Flodoro settings</a>
          </p>
        </details>
      </footer>
    </div>
  )
}
