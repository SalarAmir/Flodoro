import { useEffect } from "react"
import type { Scene } from "@/lib/environments"
import type { Theme } from "@/lib/settings"

export function useApplyTheme(
  theme: Theme,
  scene?: Scene,
  reduceMotion = false
) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const root = document.documentElement
    let properties: string[] = []

    function apply() {
      const dark = theme === "dark" || (theme === "system" && media.matches)
      root.classList.toggle("dark", dark)
      root.classList.toggle("light", !dark)
      if (!scene) return

      const tone = scene.appearance[dark ? "dark" : "light"]
      const variables = {
        "--background": tone.page,
        "--foreground": tone.foreground,
        "--card": tone.surface,
        "--card-foreground": tone.foreground,
        "--popover": tone.surface,
        "--popover-foreground": tone.foreground,
        "--paper-sunken": tone.elevated,
        "--muted": tone.elevated,
        "--muted-foreground": tone.muted,
        "--border": tone.border,
        "--input": `color-mix(in srgb, ${tone.secondary} 54%, ${tone.foreground})`,
        "--primary": tone.primary,
        "--primary-foreground": tone.primaryForeground,
        "--primary-hover": `color-mix(in srgb, ${tone.primary} 88%, ${tone.primaryForeground})`,
        "--secondary": tone.selected,
        "--secondary-foreground": tone.foreground,
        "--accent": tone.selected,
        "--accent-foreground": tone.foreground,
        "--ring": tone.primary,
        "--environment-navigation": tone.navigation,
        "--environment-progress": tone.progress,
        "--environment-highlight": tone.highlight,
        "--environment-brand": scene.palette.scrim,
        "--environment-transition": reduceMotion ? "0ms" : "480ms",
      }
      root.dataset.appEnvironment = scene.id
      properties = Object.keys(variables)
      for (const [name, value] of Object.entries(variables)) {
        root.style.setProperty(name, value)
      }
    }

    apply()
    if (theme === "system") media.addEventListener("change", apply)
    return () => {
      media.removeEventListener("change", apply)
      if (!scene) return
      for (const name of properties) root.style.removeProperty(name)
      delete root.dataset.appEnvironment
    }
  }, [theme, scene, reduceMotion])
}
