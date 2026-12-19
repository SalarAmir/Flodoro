import { describe, expect, it, vi } from "vitest"

import { focusProfile, focusQuestions, type FocusAnswers } from "./focus-style"
import { readFocusOnboarding, saveFocusOnboarding } from "./backend/onboarding"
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

  it("stores only an account-scoped outcome and tolerates blocked storage", () => {
    const setItem = vi.fn()
    saveFocusOnboarding({ setItem }, "alder", "skipped")
    expect(setItem).toHaveBeenCalledWith(
      "flodoro:account:alder:focus-style",
      "skipped"
    )
    const getItem = (key: string) =>
      key === "flodoro:account:alder:focus-style" ? "completed" : null
    expect(readFocusOnboarding({ getItem }, "alder")).toBe("completed")
    expect(readFocusOnboarding({ getItem }, "birch")).toBeNull()
    expect(readFocusOnboarding({ getItem: () => "[" }, "alder")).toBeNull()
    expect(
      readFocusOnboarding(
        {
          getItem: () => {
            throw new Error("blocked")
          },
        },
        "alder"
      )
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
