import { describe, expect, it } from "vitest"
import { defaultSettings, migrateSettings, restoreSettings } from "./settings"

describe("appearance preferences", () => {
  it("uses dark for missing or invalid appearance settings", () => {
    expect(defaultSettings.theme).toBe("dark")
    expect(restoreSettings(null).theme).toBe("dark")
    expect(restoreSettings({ theme: "other" }).theme).toBe("dark")
    expect(migrateSettings(null, null, null).theme).toBe("dark")
  })

  it.each(["light", "dark", "system"])(
    "preserves saved %s appearance, including legacy preferences",
    (theme) => {
      expect(restoreSettings({ theme }).theme).toBe(theme)
      expect(migrateSettings(theme, null, null).theme).toBe(theme)
    }
  )
})
