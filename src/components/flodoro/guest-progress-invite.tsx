import { useEffect, useState } from "react"
import { ArrowRight, X } from "lucide-react"
import { Action } from "./primitives"

const key = "flodoro:guest-progress-invite"
const week = 7 * 24 * 60 * 60 * 1000
let lastSeen: string | null = null

function savedInvite() {
  try {
    return window.localStorage.getItem(key) ?? lastSeen
  } catch {
    return lastSeen
  }
}

function rememberInvite(value: string) {
  lastSeen = value
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The current tab still remembers the decision.
  }
}

export function GuestProgressInvite() {
  const [visible, setVisible] = useState(() => {
    const saved = savedInvite()
    return (
      saved !== "dismissed" &&
      (!(Number(saved) > 0) || Date.now() - Number(saved) >= week)
    )
  })
  useEffect(() => {
    if (visible) rememberInvite(String(Date.now()))
  }, [visible])

  if (!visible) return null
  return (
    <aside
      className="guest-progress-invite"
      aria-labelledby="guest-progress-invite-title"
    >
      <div>
        <h2 id="guest-progress-invite-title">Keep your little wins.</h2>
        <p>Create a free account to save your progress across devices.</p>
        <a className="guest-invite-link" href="/#create-account">
          See free accounts <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <Action
        aria-label="Dismiss account invitation"
        onClick={() => {
          rememberInvite("dismissed")
          setVisible(false)
        }}
      >
        <X aria-hidden="true" />
      </Action>
    </aside>
  )
}
