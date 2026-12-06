export const focusQuestions = [
  {
    id: "attention",
    prompt: "How long can you usually focus before wanting a break?",
    options: [
      "Under 15 minutes",
      "15–25 minutes",
      "25–40 minutes",
      "40–60 minutes",
      "Over an hour",
      "It changes every day",
    ],
  },
  {
    id: "time",
    prompt: "When do you generally feel most focused?",
    options: [
      "Early morning",
      "Afternoon",
      "Evening",
      "Late night",
      "No consistent time",
    ],
  },
  {
    id: "interruption",
    prompt: "What most often interrupts your work?",
    options: [
      "My phone or notifications",
      "Boredom",
      "Feeling tired",
      "An overwhelming task",
      "Random thoughts",
      "Other people",
    ],
  },
  {
    id: "session",
    prompt: "What focus-session duration would you prefer?",
    options: [
      "15–25 minutes",
      "25–40 minutes",
      "40–55 minutes",
      "55–75 minutes",
      "Surprise me!",
    ],
  },
  {
    id: "break",
    prompt: "How long does an ideal break feel?",
    options: [
      "5 minutes",
      "10 minutes",
      "15 minutes",
      "20+ minutes",
      "Depends on the day",
    ],
  },
  {
    id: "atmosphere",
    prompt: "Which background atmosphere appeals to you?",
    options: [
      "Complete silence",
      "Rain or nature",
      "Café ambience",
      "Soft instrumental music",
      "Space or fantasy ambience",
    ],
  },
  {
    id: "flexibility",
    prompt: "Which focus style sounds most appealing?",
    options: [
      "No pausing; give me a challenge",
      "Pause whenever I need",
      "Depends on the task",
    ],
  },
  {
    id: "brain",
    prompt: "When it's time to work, your brain is usually...",
    options: [
      "47 browser tabs open",
      "A sleepy sloth",
      "An overcaffeinated squirrel",
      "A wizard who forgot the spell",
      "Surprisingly cooperative",
    ],
  },
  {
    id: "sidekick",
    prompt: "Choose your imaginary focus sidekick.",
    options: [
      "A mysterious owl",
      "A tiny dragon",
      "A caffeinated raccoon",
      "A cloud with anxiety",
      "A very professional frog",
    ],
  },
] as const

type QuestionId = (typeof focusQuestions)[number]["id"]
export type FocusAnswers = Partial<Record<QuestionId, number>>

const profiles = [
  {
    name: "The Spark",
    description:
      "You like getting moving with a short stretch of focus. One small win can make the rest of the task feel more approachable.",
  },
  {
    name: "The Free Spirit",
    description:
      "You like a little structure with room to breathe. A medium stretch of focus leaves space to follow where the work takes you.",
  },
  {
    name: "The Deep Diver",
    description:
      "You like having time to settle into an idea and see where it leads. An unhurried stretch gives you room to find your rhythm.",
  },
  {
    name: "The Explorer",
    description:
      "You welcome a little surprise. A mission you didn’t plan is a playful way to get curious about the task in front of you.",
  },
] as const

export function focusProfile(answers: FocusAnswers) {
  const choices = focusQuestions.map(({ id, options }) => {
    const choice = answers[id]
    return typeof choice === "number" && Number.isInteger(choice)
      ? options[choice]
      : undefined
  })
  if (choices.some((choice) => choice === undefined)) return null

  const session = answers.session
  const profile =
    profiles[session === 0 ? 0 : session === 1 ? 1 : session === 4 ? 3 : 2]
  return {
    ...profile,
    preferences: [
      { label: "Preferred session", value: choices[3] },
      { label: "Atmosphere", value: choices[5] },
      { label: "Pause preference", value: choices[6] },
      { label: "Sidekick", value: choices[8] },
    ],
  }
}

export const ONBOARDING_STORAGE_KEY = "flodoro:onboarding"
export type OnboardingStatus = "completed" | "skipped"

export function readOnboardingStatus(storage: Pick<Storage, "getItem">) {
  try {
    const value: unknown = JSON.parse(
      storage.getItem(ONBOARDING_STORAGE_KEY) ?? "null"
    )
    if (
      value &&
      typeof value === "object" &&
      "version" in value &&
      value.version === 1 &&
      "status" in value &&
      (value.status === "completed" || value.status === "skipped")
    ) {
      return value.status
    }
  } catch {
    // Onboarding is optional when storage is unavailable or invalid.
  }
  return null
}

export function saveOnboardingStatus(
  storage: Pick<Storage, "setItem">,
  status: OnboardingStatus
) {
  try {
    storage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({ version: 1, status })
    )
  } catch {
    // The current profile still works in memory.
  }
}
