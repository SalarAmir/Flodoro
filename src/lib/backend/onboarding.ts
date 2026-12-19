export type FocusOnboardingStatus =
  "awaiting-verification" | "offered" | "completed" | "skipped"

export type OnboardingStorage = Pick<Storage, "getItem" | "setItem">

function keyFor(userId: string) {
  return `flodoro:account:${userId}:focus-style`
}

export function readFocusOnboarding(
  storage: Pick<OnboardingStorage, "getItem"> | undefined,
  userId: string
): FocusOnboardingStatus | null {
  try {
    const status = storage?.getItem(keyFor(userId))
    if (
      status === "awaiting-verification" ||
      status === "offered" ||
      status === "completed" ||
      status === "skipped"
    )
      return status
  } catch {
    // Accounts still work when browser storage is unavailable.
  }
  return null
}

export function saveFocusOnboarding(
  storage: Pick<OnboardingStorage, "setItem"> | undefined,
  userId: string,
  status: FocusOnboardingStatus
) {
  try {
    storage?.setItem(keyFor(userId), status)
    return !!storage
  } catch {
    return false
  }
}

export const browserOnboardingStorage: OnboardingStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

export function clearFocusOnboarding(userId: string) {
  try {
    window.localStorage.removeItem(keyFor(userId))
  } catch {
    // Account deletion does not depend on browser storage.
  }
}
