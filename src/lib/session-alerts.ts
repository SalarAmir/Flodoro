import type { Settings } from "./settings"
import type { Session } from "./timer"

let audio: AudioContext | undefined

export function primeCompletionSound(settings: Settings) {
  if (
    !settings.sound ||
    settings.quietMode ||
    typeof AudioContext === "undefined"
  )
    return
  try {
    audio ??= new AudioContext()
    if (audio.state !== "running") void audio.resume().catch(() => {})
  } catch {
    // Browser playback policy may block sound.
  }
}

export function notificationPermission() {
  return typeof Notification === "undefined" || !window.isSecureContext
    ? ("unavailable" as const)
    : Notification.permission
}

export async function requestNotifications() {
  const permission = notificationPermission()
  if (permission !== "default") return permission
  try {
    return await Notification.requestPermission()
  } catch {
    return "unavailable" as const
  }
}

export function playCompletionAlert(session: Session, settings: Settings) {
  if (settings.quietMode) return
  const title = session.kind === "work" ? "Focus complete" : "Break complete"
  if (settings.notifications && notificationPermission() === "granted") {
    try {
      new Notification(title, { tag: "flodoro-" + session.id, silent: true })
    } catch {
      // Some browsers expose Notification without supporting its constructor.
    }
  }
  if (!settings.sound || !settings.volume || audio?.state !== "running") return
  try {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    const now = audio.currentTime
    tone.type = "sine"
    tone.frequency.setValueAtTime(523.25, now)
    tone.frequency.setValueAtTime(659.25, now + 0.12)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(settings.volume / 1000, now + 0.03)
    gain.gain.linearRampToValueAtTime(0, now + 0.35)
    tone.connect(gain).connect(audio.destination)
    tone.onended = () => {
      tone.disconnect()
      gain.disconnect()
    }
    tone.start(now)
    tone.stop(now + 0.35)
  } catch {
    // The visual result remains available.
  }
}
