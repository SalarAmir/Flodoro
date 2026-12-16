import type { FocusHistoryEntry } from "./history"

export function progressDays(
  history: readonly FocusHistoryEntry[],
  cloud?: Record<string, unknown>,
  now = new Date()
) {
  const date = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  const today = new Date(date.format(now) + "T12:00:00Z")
  const weekStart = (today.getUTCDay() + 6) % 7
  const minutes = new Map<string, number>()
  for (const entry of history) {
    if (entry.outcome !== "elapsed" || (entry.kind && entry.kind !== "work"))
      continue
    const key = date.format(entry.finishedAt)
    minutes.set(key, (minutes.get(key) ?? 0) + entry.minutes)
  }
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today)
    day.setUTCDate(day.getUTCDate() - 6 + index)
    const key = day.toISOString().slice(0, 10)
    const raw = cloud ? cloud[key] : minutes.get(key)
    return {
      key,
      label: day.toLocaleDateString(undefined, {
        weekday: "short",
        timeZone: "UTC",
      }),
      minutes:
        typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 0
          ? raw
          : 0,
    }
  })
  return {
    days,
    today: days[6].minutes,
    week: days.slice(6 - weekStart).reduce((sum, day) => sum + day.minutes, 0),
  }
}
