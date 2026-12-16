import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"

export async function readProfile(
  client: SupabaseClient<Database>,
  signal: AbortSignal
) {
  const { data, error } = await client
    .from("profiles")
    .select("display_name")
    .abortSignal(signal)
    .single()
  if (error) throw error
  return data
}

export async function updateDisplayName(
  client: SupabaseClient<Database>,
  expectedUserId: string,
  name: string
) {
  const { data, error } = await client
    .from("profiles")
    .update({ display_name: name.trim() || null })
    .eq("id", expectedUserId)
    .select("display_name")
    .single()
  if (error) throw error
  return data
}
