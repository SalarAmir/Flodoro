export function routeFor(pathname: string) {
  switch (pathname.replace(/\/+$/, "")) {
    case "":
      return "landing"
    case "/app":
      return "app"
    case "/onboarding":
      return "onboarding"
    default:
      return "missing"
  }
}

export const FIRST_MISSION_URL = "/app?mission=first"

export function firstMissionRequested(search: string) {
  return new URLSearchParams(search).get("mission") === "first"
}
