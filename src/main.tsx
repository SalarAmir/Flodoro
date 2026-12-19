import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"

import "./index.css"
import "./flodoro.css"
import "./experience.css"
import "./public/public.css"
import { Site } from "./Site"
import { AppErrorBoundary } from "./components/flodoro/app-error-boundary"
import { routeFor } from "./lib/routes"
import { createBrowserTimerStore } from "./lib/timer-store"
import { captureAuthCode } from "./lib/backend/callback"
import { hasStoredAccountSession } from "./lib/backend/config"

const root = document.getElementById("root")!
const initialRoute = routeFor(window.location.pathname)
if (initialRoute === "landing" && hasStoredAccountSession())
  root.setAttribute("data-restoring-account", "")
const readAuthCode =
  initialRoute === "authCallback"
    ? captureAuthCode(window.location.href, (path) =>
        window.history.replaceState(null, "", path)
      )
    : undefined

function app(
  Landing?: typeof import("./components/flodoro/public-landing").default
) {
  return (
    <StrictMode>
      <AppErrorBoundary>
        <Site Landing={Landing} readAuthCode={readAuthCode} />
      </AppErrorBoundary>
    </StrictMode>
  )
}

if (initialRoute === "missing") {
  void loadPublicPage()
} else if (root.dataset.prerendered === "true") {
  import("./components/flodoro/public-landing").then(
    ({ default: Landing }) => hydrateRoot(root, app(Landing)),
    () => createRoot(root).render(app())
  )
} else {
  createRoot(root).render(app())
}

async function loadPublicPage() {
  const { publicKeyFor } = await import("./public/catalog")
  const route = publicKeyFor(window.location.pathname)
  if (!route) {
    createRoot(root).render(app())
    return
  }
  const { PublicPage } = await import("./public/PublicPage")
  const { theme } = createBrowserTimerStore().getSnapshot().settings
  const content = (
    <StrictMode>
      <AppErrorBoundary>
        <PublicPage route={route} theme={theme} />
      </AppErrorBoundary>
    </StrictMode>
  )
  if (root.dataset.prerendered === "true") hydrateRoot(root, content)
  else createRoot(root).render(content)
}
