import { describe, expect, it } from "vitest"
import { retreat, sceneFor, scenes } from "./environments"
import { missionForScene, missions, missionsForScene } from "./novelty"

function luminance(color: string) {
  const [red, green, blue] = color
    .slice(1)
    .match(/.{2}/g)!
    .map((pair) => {
      const channel = Number.parseInt(pair, 16) / 255
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    })
  return red * 0.2126 + green * 0.7152 + blue * 0.0722
}

function contrast(first: string, second: string) {
  const values = [luminance(first), luminance(second)]
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)
}

describe("environment appearances", () => {
  it.each([...scenes, retreat])("provides readable $name palettes", (scene) => {
    expect(scene.appearance.dark.page).not.toBe(scene.appearance.light.page)
    for (const tone of Object.values(scene.appearance)) {
      for (const surface of [
        tone.page,
        tone.elevated,
        tone.navigation,
        tone.surface,
        tone.selected,
      ]) {
        expect(contrast(tone.foreground, surface)).toBeGreaterThanOrEqual(4.5)
        expect(contrast(tone.muted, surface)).toBeGreaterThanOrEqual(4.5)
      }
      expect(
        contrast(tone.primary, tone.primaryForeground)
      ).toBeGreaterThanOrEqual(4.5)
      expect(contrast(tone.primary, tone.surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(tone.progress, tone.selected)).toBeGreaterThanOrEqual(3)
    }
  })

  it("uses compatible mission choices and keeps Glasshouse Key in the forest", () => {
    const glasshouse = missions.find(
      (mission) => mission.name === "The Glasshouse Key"
    )!
    expect(missionsForScene(scenes[0])).toContain(glasshouse)
    expect(missionsForScene(scenes[1])).not.toContain(glasshouse)
    expect(missionForScene(glasshouse.id, scenes[0])).toBe(glasshouse)
    expect(missionForScene(glasshouse.id, scenes[1]).sceneIds).toContain(
      "study"
    )
    expect(sceneFor("missing")).toBe(scenes[0])
    expect(sceneFor(retreat.id)).toBe(retreat)
  })
})
