import { useEffect } from "react"
import type { Theme } from "@/lib/settings"

export function useApplyTheme(theme: Theme) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const root = document.documentElement
    function apply() {
      const dark = theme === "dark" || (theme === "system" && media.matches)
      root.classList.toggle("dark", dark)
      root.classList.toggle("light", !dark)
    }

    apply()
    if (theme === "system") media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [theme])
}
