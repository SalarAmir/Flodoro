import { describe, expect, it, vi } from "vitest"

import {
  focusProfile,
  focusQuestions,
  ONBOARDING_STORAGE_KEY,
  readOnboardingStatus,
  saveOnboardingStatus,
  type FocusAnswers,
} from "./focus-style"
import { firstMissionRequested, routeFor } from "./routes"

const answers: FocusAnswers = Object.fromEntries(
  focusQuestions.map(({ id }) => [id, 0])
)

describe("focus style", () => {
  it("keeps all nine question IDs distinct and requires one valid choice per question", () => {
    expect(new Set(focusQuestions.map(({ id }) => id)).size).toBe(9)
    expect(focusProfile({ ...answers, sidekick: undefined })).toBeNull()
    expect(focusProfile({ ...answers, sidekick: 20 })).toBeNull()
    expect(focusProfile({ ...answers, sidekick: 2.5 })).toBeNull()
  })

  it("describes the selected session style and shows the user's stated preferences", () => {
    expect(
      [0, 1, 2, 3, 4].map(
        (session) => focusProfile({ ...answers, session })?.name
      )
    ).toEqual([
      "The Spark",
      "The Free Spirit",
      "The Deep Diver",
      "The Deep Diver",
      "The Explorer",
    ])
    const profile = focusProfile({ ...answers, session: 4, sidekick: 4 })
    expect(profile?.preferences).toContainEqual({
      label: "Sidekick",
      value: "A very professional frog",
    })
    expect(profile?.preferences).toContainEqual({
      label: "Preferred session",
      value: "Surprise me!",
    })
  })

  it("stores only a versioned completion or skip marker and tolerates blocked storage", () => {
    const setItem = vi.fn()
    saveOnboardingStatus({ setItem }, "skipped")
    expect(setItem).toHaveBeenCalledWith(
      ONBOARDING_STORAGE_KEY,
      '{"version":1,"status":"skipped"}'
    )
    const getItem = () => '{"version":1,"status":"completed"}'
    expect(readOnboardingStatus({ getItem })).toBe("completed")
    expect(
      readOnboardingStatus({
        getItem: () => '{"version":2,"status":"completed"}',
      })
    ).toBeNull()
    expect(readOnboardingStatus({ getItem: () => "[" })).toBeNull()
    expect(
      readOnboardingStatus({
        getItem: () => {
          throw new Error("blocked")
        },
      })
    ).toBeNull()
  })
})

describe("experience routes", () => {
  it("distinguishes the landing, app, and questionnaire routes including trailing slashes", () => {
    expect(routeFor("/")).toBe("landing")
    expect(routeFor("/app/")).toBe("app")
    expect(routeFor("/onboarding")).toBe("onboarding")
    expect(routeFor("/worlds")).toBe("missing")
    expect(firstMissionRequested("?mission=first")).toBe(true)
    expect(firstMissionRequested("?mission=other")).toBe(false)
  })
})
