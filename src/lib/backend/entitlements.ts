import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"

export const plusCapabilities = [
  "advanced_insights",
  "unlimited_blocked_sites",
  "scheduled_blocking",
  "custom_block_profiles",
  "earn_to_unlock",
  "premium_environments",
  "sanctuary_customization",
] as const

type Feature = "progress" | (typeof plusCapabilities)[number]
type Access = Pick<
  Database["public"]["Tables"]["entitlements"]["Row"],
  "plan" | "status" | "access_expires_at"
>

export function membershipStatus(access: Access | null, now = Date.now()) {
  if (access?.plan !== "plus") return "free"
  if (access.status === "revoked" || access.status === "inactive")
    return "revoked"
  const expires =
    access.access_expires_at === null
      ? Infinity
      : Date.parse(access.access_expires_at)
  if (!(expires > now)) return "expired"
  if (access.status === "active") return "active"
  if (access.status === "canceled" && Number.isFinite(expires))
    return "canceled"
  return "revoked"
}

export function canAccessFeature(
  access: Access | null,
  feature: Feature,
  now = Date.now()
) {
  const status = membershipStatus(access, now)
  return feature === "progress" || status === "active" || status === "canceled"
}

export function membershipLabel(access: Access, now = Date.now()) {
  return {
    free: "Free",
    active: "Flodoro+ · Active",
    canceled: "Flodoro+ · Access continues until expiry",
    expired: "Flodoro+ · Expired",
    revoked: "Flodoro+ · Inactive",
  }[membershipStatus(access, now)]
}

export async function readEntitlement(
  client: SupabaseClient<Database>,
  signal: AbortSignal
) {
  const { data, error } = await client
    .from("entitlements")
    .select("plan, status, access_expires_at")
    .abortSignal(signal)
    .single()
  if (error) throw error
  return data
}
