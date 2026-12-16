import { seoPages } from "./seo"

type Route = keyof typeof seoPages

const accountRoutes = [
  "login",
  "signup",
  "forgotPassword",
  "resetPassword",
  "authCallback",
  "account",
] as const
export type AccountRoute = (typeof accountRoutes)[number]

export function isAccountRoute(route: Route): route is AccountRoute {
  return accountRoutes.some((accountRoute) => accountRoute === route)
}

const routesByPath = new Map<string, Route>(
  (Object.keys(seoPages) as Route[]).map((route) => [
    seoPages[route].path,
    route,
  ])
)

export function routeFor(pathname: string): Route {
  return routesByPath.get(pathname.replace(/\/+$/, "") || "/") ?? "missing"
}

export const FIRST_MISSION_URL = "/app?mission=first"

export function firstMissionRequested(search: string) {
  return new URLSearchParams(search).get("mission") === "first"
}
