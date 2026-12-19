import { useRef, useState, type FormEvent } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import { Action } from "@/components/flodoro/primitives"
import { RouteLink } from "@/components/flodoro/route-link"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { authErrorMessage, type createAuth } from "@/lib/backend/auth"
import { clearAccountCache } from "@/lib/backend/cloud-store"
import { clearFocusOnboarding } from "@/lib/backend/onboarding"
import type { Database } from "@/lib/backend/database.types"

export function AccountDataControls({
  client,
  auth,
  user,
  onDeleted,
}: {
  client: SupabaseClient<Database>
  auth: ReturnType<typeof createAuth>
  user: { id: string; email: string | null }
  onDeleted: () => void
}) {
  const [exporting, setExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState("")
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [retry, setRetry] = useState(false)
  const [error, setError] = useState("")
  const busy = useRef(false)
  const cancel = useRef<HTMLButtonElement>(null)

  async function download() {
    if (busy.current) return
    busy.current = true
    setExporting(true)
    setExportStatus("")
    try {
      const { data, error } = await client
        .rpc("export_account", {
          p_user: user.id,
        })
        .abortSignal(AbortSignal.timeout(30000))
      if (error || !data) throw error
      const file = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      })
      const url = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = url
      link.download = "flodoro-account.json"
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportStatus("Account export is ready.")
    } catch {
      setExportStatus(
        "Couldn’t download account data. Check your connection and try again."
      )
    } finally {
      busy.current = false
      setExporting(false)
    }
  }

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || !user.email || confirmation !== "DELETE") return
    const form = event.currentTarget
    const password = String(new FormData(form).get("password") ?? "")
    form.reset()
    busy.current = true
    setDeleting(true)
    setError("")
    let verified = retry
    try {
      if (!verified) {
        await auth.login(user.email, password)
        const snapshot = auth.getSnapshot()
        if (snapshot.status !== "signed-in" || snapshot.user.id !== user.id)
          throw { code: "invalid_credentials" }
        verified = true
      }
      const { data, error } = await client
        .rpc("delete_account", {
          p_expected_user: user.id,
          p_confirmation: confirmation,
        })
        .abortSignal(AbortSignal.timeout(15000))
      if (error) throw error
      if (data === "reauthenticate") {
        setRetry(false)
        setError("Enter your current password again to confirm this request.")
      } else if (data === "active_session") {
        setRetry(false)
        setError("Finish or end the active account session before deleting.")
      } else if (data === "deleted") {
        clearAccountCache(user.id)
        clearFocusOnboarding(user.id)
        onDeleted()
        void auth.signOut().catch(() => undefined)
      } else {
        throw new Error("Unconfirmed deletion")
      }
    } catch (failure) {
      setRetry(verified)
      setError(
        verified
          ? "Deletion could not be confirmed. Retry to check the result."
          : authErrorMessage(failure)
      )
    } finally {
      busy.current = false
      setDeleting(false)
    }
  }

  return (
    <section
      className="account-management"
      aria-labelledby="account-data-heading"
    >
      <h2 id="account-data-heading">Your account data</h2>
      <p>
        Download a copy of your synced data or permanently delete your account.
      </p>
      <div className="auth-links">
        <Action
          disabled={exporting || deleting}
          onClick={() => void download()}
        >
          {exporting ? "Preparing download…" : "Download account data"}
        </Action>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            if (busy.current) return
            setOpen(next)
            if (!next) {
              setConfirmation("")
              setError("")
            }
          }}
        >
          <DialogTrigger
            render={<Action disabled={!user.email || exporting} />}
          >
            Delete account
          </DialogTrigger>
          <DialogContent
            className="fd-dialog account-delete"
            initialFocus={cancel}
            showCloseButton={false}
          >
            <DialogHeader>
              <DialogTitle>Delete your Flodoro account?</DialogTitle>
              <DialogDescription>
                This permanently removes your synced progress, rewards, and
                sign-in. Guest progress stays in this browser.
              </DialogDescription>
            </DialogHeader>
            <form
              className="auth-form"
              onSubmit={(event) => void remove(event)}
            >
              {!retry && (
                <>
                  <label htmlFor="delete-password">Current password</label>
                  <Input
                    id="delete-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    className="fd-input"
                    required
                  />
                </>
              )}
              <label htmlFor="delete-confirmation">
                Type DELETE to confirm
              </label>
              <Input
                id="delete-confirmation"
                autoComplete="off"
                className="fd-input"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
              {error && (
                <p role="alert" className="field-error">
                  {error}
                </p>
              )}
              <div className="auth-links">
                <DialogClose
                  render={<Action ref={cancel} disabled={deleting} />}
                >
                  Cancel
                </DialogClose>
                <Action
                  type="submit"
                  disabled={deleting || confirmation !== "DELETE"}
                >
                  {deleting
                    ? "Checking…"
                    : retry
                      ? "Retry deletion"
                      : "Permanently delete account"}
                </Action>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {exportStatus && <p role="status">{exportStatus}</p>}
      <RouteLink href="/privacy">Privacy and data retention</RouteLink>
    </section>
  )
}
