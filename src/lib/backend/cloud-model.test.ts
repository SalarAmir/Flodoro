import { describe, expect, it } from "vitest"
import { getInitialTimerSnapshot } from "../timer-store"
import { defaultSettings } from "../settings"
import { progressDays } from "../progress-days"
import {
  cloudCommand,
  guestBaseline,
  projectCloudState,
  readCloudState,
} from "./cloud-model"
import { canAccessFeature } from "./entitlements"

const userId = "account-A"
const serverNow = "2026-12-16T12:00:00Z"

function state() {
  return {
    userId,
    serverNow,
    preferences: { pause_mode: "unpausable" },
    progression: {
      user_id: userId,
      revision: 1,
      rest_credits: 0,
      focus_minutes: 0,
      completed_sessions: 0,
    },
    keepsakes: [],
    recentMissions: [],
    history: [],
    session: {
      user_id: userId,
      id: "session-A",
      kind: "work",
      status: "running",
      planned_minutes: 37,
      deadline: "2026-12-16T12:36:00Z",
      remaining_ms: 37 * 60000,
      started_at: "2026-12-16T11:59:00Z",
      mission_id: "quiet",
      scene_id: "greenhouse",
      pause_mode: "unpausable",
    },
  }
}

describe("account synchronization boundary", () => {
  it("only projects the requested account and estimates a local deadline", () => {
    expect(readCloudState(state(), "account-B")).toBeNull()
    const raw = readCloudState(state(), userId)
    if (!raw) throw Error("missing account state")
    const projection = projectCloudState(
      raw,
      defaultSettings,
      1000,
      "private device task"
    )
    expect(projection.data.timer).toMatchObject({
      status: "running",
      deadline: Date.parse(state().session.deadline) - 1000,
      session: {
        id: "session-A",
        minutes: 37,
        mode: "unpausable",
        task: "private device task",
      },
    })
  })

  it("omits task details from the work start RPC", () => {
    expect(
      cloudCommand(
        {
          type: "start-work",
          minutes: 37,
          mode: "pausable",
          range: { min: 25, max: 55 },
          details: {
            task: "private task",
            keepsakeId: "leaf",
            missionId: "quiet",
            sceneId: "greenhouse",
          },
        },
        "session-A"
      )
    ).toEqual({
      action: "start-work",
      payload: {
        sessionId: "session-A",
        minutes: 37,
        mode: "pausable",
        discovery: { missionId: "quiet", sceneId: "greenhouse" },
      },
    })
  })

  it("carries lifetime aggregates, earned keepsakes and previously spent rest without inventing history", () => {
    const guest = getInitialTimerSnapshot()
    expect(guestBaseline(guest, "backup")).toBeNull()
    const imported = guestBaseline(
      {
        ...guest,
        progression: {
          ...guest.progression,
          focusMinutes: 122,
          completedSessions: 4,
          unlockedIds: ["leaf"],
        },
        restCredits: { ...guest.restCredits, balance: 13 },
        rest: { ...guest.rest, points: 22, tokens: 1 },
      },
      "backup"
    )
    expect(imported).toMatchObject({
      focusMinutes: 122,
      completedSessions: 4,
      unlockedIds: ["leaf"],
      restCredits: 13,
      retreatTokens: 1,
      retreatPoints: 22,
      history: [],
    })
  })
})

it("calendar grouping excludes breaks and early endings and can use full server totals", () => {
  const now = new Date(2026, 11, 16, 12)
  const sample = {
    id: "sample",
    outcome: "elapsed" as const,
    minutes: 37,
    missionId: "quiet",
    sceneId: "greenhouse",
    finishedAt: +now,
  }
  const history = [
    sample,
    { ...sample, id: "break", kind: "break" as const },
    { ...sample, outcome: "ended" as const },
  ]
  expect(progressDays(history, undefined, now)).toMatchObject({
    today: 37,
    week: 37,
  })
  expect(
    progressDays(history, { "2026-12-15": 55, "2026-12-16": 66 }, now)
  ).toMatchObject({ today: 66, week: 121 })
})

it("requires a current active Plus entitlement for future premium features", () => {
  expect(canAccessFeature(null, "progress")).toBe(true)
  expect(
    canAccessFeature(
      { plan: "plus", status: "active", access_expires_at: serverNow },
      "premium_environments",
      Date.parse(serverNow)
    )
  ).toBe(false)
  expect(
    canAccessFeature(
      { plan: "plus", status: "active", access_expires_at: null },
      "premium_environments"
    )
  ).toBe(true)
})

it("preserves canceled access until expiry and rejects revoked or malformed membership", () => {
  const future = new Date(Date.parse(serverNow) + 60_000).toISOString()
  const access = { plan: "plus", status: "canceled", access_expires_at: future }
  expect(canAccessFeature(access, "advanced_insights", Date.parse(serverNow))).toBe(true)
  expect(canAccessFeature(access, "advanced_insights", Date.parse(future))).toBe(false)
  expect(canAccessFeature({ ...access, access_expires_at: null }, "advanced_insights")).toBe(false)
  expect(canAccessFeature({ ...access, status: "revoked" }, "advanced_insights", Date.parse(serverNow))).toBe(false)
})
