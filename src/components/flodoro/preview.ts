export const scenes = [
  { id: "greenhouse", name: "The Greenhouse", image: "flodoro/greenhouse.jpg" },
  { id: "study", name: "Window Study", image: "flodoro/study.jpg" },
  { id: "harbor", name: "Harbor at Dusk", image: "flodoro/harbor.jpg" },
] as const

export const missions = [
  {
    id: "quiet",
    name: "Quiet Survey",
    description: "Give one thing your full attention.",
  },
  {
    id: "lantern",
    name: "Lantern Watch",
    description: "Keep a little light on what matters.",
  },
  {
    id: "notes",
    name: "Field Notes",
    description: "Follow one thought as far as it takes you.",
  },
  {
    id: "supply",
    name: "Supply Run",
    description: "Make steady progress on one small task.",
  },
] as const

export const keepsakes = [
  { id: "leaf", name: "Pressed Fern", threshold: 10, tone: "fern" },
  { id: "lantern", name: "Brass Lantern", threshold: 30, tone: "brass" },
  { id: "compass", name: "Pocket Compass", threshold: 60, tone: "clay" },
] as const

export type Scene = (typeof scenes)[number]
export type Mission = (typeof missions)[number]
export type Keepsake = (typeof keepsakes)[number]
export type ProfilePreview = {
  level: number
  xp: number
  levelXp: number
  sessions: number
  minutes: number
  unlocked: readonly Keepsake["id"][]
}

export const sampleProfile: ProfilePreview = {
  level: 2,
  xp: 50,
  levelXp: 20,
  sessions: 5,
  minutes: 185,
  unlocked: ["leaf", "lantern"],
}
export function sceneFor(id: string): Scene {
  return scenes.find((scene) => scene.id === id) ?? scenes[0]
}
