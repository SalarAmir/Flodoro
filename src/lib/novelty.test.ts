import { describe, expect, it, vi } from "vitest"
import {
  closedReveal,
  completionMessageFor,
  decodeDiscoveryPreferences,
  defaultDiscoveryPreferences,
  discover,
  environmentStage,
  missions,
  revealReducer,
  scenes,
} from "./novelty"

const first = () => 0
const opts = { lastStarted: null, preferredSceneId: null, random: first }

describe("mission discovery", () => {
  it("draws a data-driven mission and matching environment", () => {
    expect(missions).toHaveLength(10)
    expect(scenes).toHaveLength(3)
    expect(new Set(missions.map((mission) => mission.id)).size).toBe(10)
    const result = discover(opts)
    expect(result.mission).toBe(missions[0])
    expect(result.mission.sceneIds).toContain(result.scene.id)
  })

  it("avoids the previous started mission and environment when both can vary", () => {
    const lastStarted = { missionId: "quiet", sceneId: "greenhouse" }
    const result = discover({ ...opts, lastStarted })
    expect(result.mission.id).not.toBe(lastStarted.missionId)
    expect(result.scene.id).not.toBe(lastStarted.sceneId)
    expect(result.mission.sceneIds).toContain(result.scene.id)
  })

  it("honors a preferred theme while rotating among its compatible missions", () => {
    const result = discover({
      ...opts,
      preferredSceneId: "harbor",
      lastStarted: { missionId: "lantern", sceneId: "harbor" },
    })
    expect(result.scene.id).toBe("harbor")
    expect(result.mission.sceneIds).toContain(result.scene.id)
    expect(result.mission.id).not.toBe("lantern")
  })

  it("prioritizes a different mission over a different environment in a sparse pool", () => {
    const content = {
      scenes,
      missions: [
        { ...missions[0], sceneIds: ["greenhouse", "study", "harbor"] },
        missions[1],
      ],
    }
    const result = discover({
      ...opts,
      content,
      lastStarted: { missionId: "quiet", sceneId: "greenhouse" },
    })
    expect(result.mission.id).toBe("fern")
    expect(result.scene.id).toBe("greenhouse")
  })

  it("reuses the sole eligible mission when exclusion exhausts its theme", () => {
    const result = discover({
      ...opts,
      preferredSceneId: "greenhouse",
      lastStarted: { missionId: "quiet", sceneId: "greenhouse" },
      content: { scenes, missions: [missions[0]] },
    })
    expect(result.mission.id).toBe("quiet")
    expect(result.scene.id).toBe("greenhouse")
  })

  it("falls back safely for invalid preferences, unmatched themes, and empty catalogs", () => {
    expect(discover({ ...opts, preferredSceneId: "retired-theme" })).toEqual(
      discover(opts)
    )
    const restricted = discover({
      ...opts,
      preferredSceneId: "harbor",
      content: { scenes, missions: [missions[0]] },
    })
    expect(restricted.scene.id).toBe("harbor")
    expect(restricted.mission.id).toBe("open-focus")
    const empty = discover({ ...opts, content: { scenes: [], missions: [] } })
    expect(empty.scene).toBe(scenes[0])
    expect(empty.mission).toBe(restricted.mission)
  })
})

describe("reveal and comfort", () => {
  it("opens, skips, and reveals again with the original discovery and no new draw", () => {
    const random = vi.fn(first)
    const discovery = discover({ ...opts, random })
    const show = {
      type: "show",
      discovery,
      key: "ready",
      kind: "mission",
    } as const
    const opening = revealReducer(closedReveal, show)
    const skipped = revealReducer(opening, { type: "settle" })
    expect(skipped).toEqual({ phase: "revealed", discovery })
    expect(revealReducer(skipped, { type: "settle" })).toBe(skipped)
    const replay = revealReducer(skipped, show)
    expect(replay).toEqual(opening)
    expect(revealReducer(replay, { type: "settle" })).toEqual(skipped)
    expect(revealReducer(replay, { type: "close" })).toBe(closedReveal)
    expect(random).toHaveBeenCalledTimes(2)
  })

  it("presents the same randomized discovery immediately when animation is disabled", () => {
    const discovery = discover(opts)
    expect(
      revealReducer(closedReveal, { type: "show", discovery, kind: "mission" })
    ).toEqual({ phase: "revealed", discovery })
  })

  it("restores comfort settings and ignores invalid or retired values", () => {
    const preferences = {
      preferredSceneId: "study",
      quietMode: true,
      animateReveal: false,
      directChoice: true,
    }
    expect(decodeDiscoveryPreferences(JSON.stringify(preferences))).toEqual(
      preferences
    )
    expect(
      decodeDiscoveryPreferences(
        '{"preferredSceneId":"retired","quietMode":"true"}'
      )
    ).toEqual(defaultDiscoveryPreferences)
    expect(decodeDiscoveryPreferences("malformed")).toBe(
      defaultDiscoveryPreferences
    )
  })

  it("uses discrete progress milestones and stable completion copy for a session", () => {
    expect([0, 24.99, 25, 49.99, 50, 75, 100].map(environmentStage)).toEqual([
      0, 0, 1, 1, 2, 3, 4,
    ])
    expect(completionMessageFor("session-001")).toBe(
      completionMessageFor("session-001")
    )
    expect(new Set(["a", "b", "c", "d"].map(completionMessageFor)).size).toBe(4)
  })
})
