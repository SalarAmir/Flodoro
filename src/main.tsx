import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import "./flodoro.css"
import "./experience.css"
import { Site } from "./Site"
import { AppErrorBoundary } from "./components/flodoro/app-error-boundary"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Site />
    </AppErrorBoundary>
  </StrictMode>
)
