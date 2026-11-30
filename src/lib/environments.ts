import { SPECIAL_REST } from "./rest"

export const soundscapes = [
  { id: "woodland", name: "Woodland rain" },
  { id: "orbit", name: "Quiet orbit" },
  { id: "breeze", name: "Workshop breeze" },
  { id: "hearth", name: "Lakeside hearth" },
] as const

export type Soundscape = (typeof soundscapes)[number]["id"]

export type Scene = Readonly<{
  id: string
  name: string
  image: string
  focusPosition: string
  detail: "pollen" | "lamplight" | "stars" | "ripples"
  suggestedAudio: Soundscape
  palette: Readonly<{
    background: string
    surface: string
    ink: string
    muted: string
    accent: string
    accentInk: string
    scrim: string
  }>
  animation: Readonly<{ seconds: number; opacity: number }>
}>

// Keep established storage and analytics IDs for the three focus environments.
export const scenes = [
  {
    id: "greenhouse",
    name: "Enchanted Forest",
    image: "flodoro/enchanted-forest.svg",
    focusPosition: "50% 48%",
    detail: "pollen",
    suggestedAudio: "woodland",
    palette: {
      background: "#142820",
      surface: "#253e33",
      ink: "#fff6df",
      muted: "#dae9d8",
      accent: "#f1d498",
      accentInk: "#33281a",
      scrim: "#111e19",
    },
    animation: { seconds: 1.1, opacity: 0.66 },
  },
  {
    id: "study",
    name: "Moonlit Observatory",
    image: "flodoro/moonlit-observatory.svg",
    focusPosition: "80% 48%",
    detail: "stars",
    suggestedAudio: "orbit",
    palette: {
      background: "#1b213d",
      surface: "#2e3859",
      ink: "#fff7ef",
      muted: "#dce3fb",
      accent: "#dbd2f3",
      accentInk: "#25203e",
      scrim: "#14192c",
    },
    animation: { seconds: 1.25, opacity: 0.78 },
  },
  {
    id: "harbor",
    name: "Cloud Workshop",
    image: "flodoro/cloud-workshop.svg",
    focusPosition: "82% 48%",
    detail: "lamplight",
    suggestedAudio: "breeze",
    palette: {
      background: "#352e36",
      surface: "#493943",
      ink: "#fff8ee",
      muted: "#f0e4db",
      accent: "#f6ccaf",
      accentInk: "#392b33",
      scrim: "#24202d",
    },
    animation: { seconds: 0.95, opacity: 0.67 },
  },
] as const satisfies readonly Scene[]

export const retreat: Scene = {
  id: SPECIAL_REST.sceneId,
  name: "Lakeside Retreat",
  image: "flodoro/lakeside-retreat.svg",
  focusPosition: "92% 48%",
  detail: "ripples",
  suggestedAudio: "hearth",
  palette: {
    background: "#28243b",
    surface: "#40364b",
    ink: "#fff8eb",
    muted: "#ede4f4",
    accent: "#f0c9aa",
    accentInk: "#372635",
    scrim: "#231d2d",
  },
  animation: { seconds: 1.3, opacity: 0.55 },
}

export function findScene(id: unknown): Scene | undefined {
  return id === retreat.id ? retreat : scenes.find((scene) => scene.id === id)
}

export function sceneFor(id: string | null): Scene {
  return findScene(id) ?? scenes[0]
}
