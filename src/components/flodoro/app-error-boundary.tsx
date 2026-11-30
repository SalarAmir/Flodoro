import { Component, type ReactNode } from "react"

export class AppErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="app-frame">
        <main className="content-shell app-recovery">
          <h1>Flodoro couldn’t open this screen.</h1>
          <p>Reload to try again from your last saved state.</p>
          <button
            className="fd-button fd-button-primary"
            onClick={() => window.location.reload()}
          >
            Reload Flodoro
          </button>
        </main>
      </div>
    )
  }
}
