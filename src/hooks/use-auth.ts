import { useSyncExternalStore } from "react"
import { guestAuth } from "@/lib/backend/auth"
import { getBrowserBackend } from "@/lib/backend/client"

const subscribeGuest = () => () => {}
const guestSnapshot = () => guestAuth

export function useAuth() {
  const backend = getBrowserBackend()
  const auth = backend?.auth
  const state = useSyncExternalStore(
    auth?.subscribe ?? subscribeGuest,
    auth?.getSnapshot ?? guestSnapshot,
    guestSnapshot
  )
  return { backend, state }
}
