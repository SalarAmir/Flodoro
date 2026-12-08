import { SPECIAL_REST } from "./rest"

export const soundscapes = [
  { id: "woodland", name: "Woodland rain" },
  { id: "orbit", name: "Quiet orbit" },
  { id: "breeze", name: "Workshop breeze" },
  { id: "hearth", name: "Lakeside hearth" },
] as const

export type Soundscape = (typeof soundscapes)[number]["id"]

export type EnvironmentTokens = Readonly<{
  page: string
  elevated: string
  navigation: string
  surface: string
  border: string
  foreground: string
  muted: string
  primary: string
  primaryForeground: string
  secondary: string
  selected: string
  progress: string
  highlight: string
}>

const forestAppearance = {
  light: {
    page: "#f4f6ed",
    elevated: "#edf1e6",
    navigation: "#fbfcf5",
    surface: "#fcfcf7",
    border: "#d3ddce",
    foreground: "#223228",
    muted: "#4c5c50",
    primary: "#2c573d",
    primaryForeground: "#ffffff",
    secondary: "#627d67",
    selected: "#e1ebdd",
    progress: "#437152",
    highlight: "#ead9a6",
  },
  dark: {
    page: "#18251d",
    elevated: "#213128",
    navigation: "#1d2c23",
    surface: "#27392c",
    border: "#496353",
    foreground: "#f5f5e9",
    muted: "#c5d4c6",
    primary: "#a4c7a9",
    primaryForeground: "#182d21",
    secondary: "#47634d",
    selected: "#354f3e",
    progress: "#a4c7a9",
    highlight: "#e4d6a4",
  },
} as const

const studyAppearance = {
  light: {
    page: "#f3f2f9",
    elevated: "#ebeaf5",
    navigation: "#fbfaff",
    surface: "#fcfbff",
    border: "#d9d7ea",
    foreground: "#292940",
    muted: "#525671",
    primary: "#495783",
    primaryForeground: "#ffffff",
    secondary: "#696f97",
    selected: "#e6e5f4",
    progress: "#5b6598",
    highlight: "#e2d3f0",
  },
  dark: {
    page: "#1b2032",
    elevated: "#232a40",
    navigation: "#22273b",
    surface: "#292f46",
    border: "#505b7b",
    foreground: "#f5f2fb",
    muted: "#c9cce0",
    primary: "#a9b6db",
    primaryForeground: "#222842",
    secondary: "#454f70",
    selected: "#3a4564",
    progress: "#b1bde7",
    highlight: "#ddd1ee",
  },
} as const

const harborAppearance = {
  light: {
    page: "#eef4f6",
    elevated: "#e6eef1",
    navigation: "#f9fcfd",
    surface: "#fbfdfe",
    border: "#cbdce2",
    foreground: "#253740",
    muted: "#475c66",
    primary: "#37576a",
    primaryForeground: "#ffffff",
    secondary: "#648393",
    selected: "#deebf0",
    progress: "#4f7689",
    highlight: "#efc9ab",
  },
  dark: {
    page: "#202d35",
    elevated: "#273942",
    navigation: "#253640",
    surface: "#30434d",
    border: "#577380",
    foreground: "#f4f8fa",
    muted: "#c9dbe3",
    primary: "#b5d1dc",
    primaryForeground: "#263d49",
    secondary: "#587582",
    selected: "#405c6a",
    progress: "#b5d1dc",
    highlight: "#e9c4a5",
  },
} as const

const retreatAppearance = {
  light: {
    page: "#eef5f2",
    elevated: "#e6f0ec",
    navigation: "#f8fcf9",
    surface: "#fcfdfb",
    border: "#cfdfd8",
    foreground: "#253b37",
    muted: "#49605a",
    primary: "#376257",
    primaryForeground: "#ffffff",
    secondary: "#65877d",
    selected: "#deebe5",
    progress: "#4d7b6e",
    highlight: "#e8c9a6",
  },
  dark: {
    page: "#202d2e",
    elevated: "#283939",
    navigation: "#253535",
    surface: "#314645",
    border: "#53746f",
    foreground: "#f3f7f2",
    muted: "#c7d8d0",
    primary: "#b1d0c0",
    primaryForeground: "#263e38",
    secondary: "#53746f",
    selected: "#3b5955",
    progress: "#b1d0c0",
    highlight: "#e1c5a3",
  },
} as const

export type Scene = Readonly<{
  id: string
  name: string
  image: string
  focusPosition: string
  detail: "pollen" | "lamplight" | "stars" | "ripples"
  suggestedAudio: Soundscape
  appearance: Readonly<{ light: EnvironmentTokens; dark: EnvironmentTokens }>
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
    appearance: forestAppearance,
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
    appearance: studyAppearance,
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
    appearance: harborAppearance,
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
  appearance: retreatAppearance,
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
