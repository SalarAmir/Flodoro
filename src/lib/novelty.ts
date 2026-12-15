import { scenes, type Scene } from "./environments"

export { sceneFor, scenes, type Scene } from "./environments"

export type Mission = Readonly<{
  id: string
  name: string
  description: string
  sceneIds: readonly string[]
}>

export type Discovery = Readonly<{ mission: Mission; scene: Scene }>
export type DiscoveryHistory = Readonly<{ missionId: string; sceneId: string }>

export const missions = [
  {
    id: "quiet",
    name: "Quiet Survey",
    description:
      "Beneath the forest canopy, make room for one thing at a time.",
    sceneIds: ["greenhouse"],
  },
  {
    id: "fern",
    name: "The Fern Passage",
    description:
      "Follow a soft path through the ferns. Begin wherever you are.",
    sceneIds: ["greenhouse"],
  },
  {
    id: "glass",
    name: "The Glasshouse Key",
    description:
      "Open the garden door and give your chosen task a little room.",
    sceneIds: ["greenhouse"],
  },
  {
    id: "notes",
    name: "Field Notes",
    description: "Settle at the window and bring one thought into view.",
    sceneIds: ["study", "harbor"],
  },
  {
    id: "observatory",
    name: "The Hidden Observatory",
    description:
      "From a quiet window above the hills, turn toward the work you chose.",
    sceneIds: ["study"],
  },
  {
    id: "workshop",
    name: "Cloud Workshop",
    description: "Clouds drift past the window. Settle in at the workbench.",
    sceneIds: ["harbor"],
  },
  {
    id: "lantern",
    name: "Lantern Watch",
    description:
      "A lantern lights a quiet corner. Give one thing your attention.",
    sceneIds: ["greenhouse", "study"],
  },
  {
    id: "moonlit",
    name: "Moonlit Expedition",
    description:
      "Step out into the moonlight and choose your first small step.",
    sceneIds: ["study"],
  },
  {
    id: "tide",
    name: "The Tidekeeper’s Post",
    description: "The clouds move on their own time. You can begin at yours.",
    sceneIds: ["harbor"],
  },
  {
    id: "supply",
    name: "Supply Run",
    description: "Gather what you need, then settle in with your task.",
    sceneIds: ["greenhouse", "harbor"],
  },
] as const satisfies readonly Mission[]

type Catalog = Readonly<{
  missions: readonly Mission[]
  scenes: readonly Scene[]
}>
const catalog: Catalog = { missions, scenes }

const fallbackMission: Mission = {
  id: "open-focus",
  name: "Open Journey",
  description: "Settle into this space with the task you chose.",
  sceneIds: [],
}

const completionMessages = [
  "Take a moment before you decide what comes next.",
  "You set aside time for this. It’s okay to call it here.",
  "The timer has finished. There’s room to pause.",
  "A little time, deliberately set aside. Take a breath.",
] as const

function choose<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]
}

export function discover({
  lastStarted,
  recentMissions = [],
  preferredSceneId,
  random,
  content = catalog,
}: {
  lastStarted: DiscoveryHistory | null
  recentMissions?: readonly DiscoveryHistory[]
  preferredSceneId: string | null
  random: () => number
  content?: Catalog
}): Discovery {
  const preferred = content.scenes.find(
    (scene) => scene.id === preferredSceneId
  )
  const eligibleScenes = preferred
    ? [preferred]
    : content.scenes.length
      ? content.scenes
      : [scenes[0]]
  const available = eligibleScenes.map((scene) => ({
    scene,
    missions: content.missions.filter(
      (mission) =>
        mission.sceneIds.length === 0 || mission.sceneIds.includes(scene.id)
    ),
  }))
  const viable = available.filter((entry) => entry.missions.length > 0)
  const freshMissions = viable
    .map((entry) => ({
      ...entry,
      missions: entry.missions.filter(
        (mission) => mission.id !== lastStarted?.missionId
      ),
    }))
    .filter((entry) => entry.missions.length > 0)
  const pool = freshMissions.length
    ? freshMissions
    : viable.length
      ? viable
      : available
  const freshScenes = pool.filter(
    (entry) => entry.scene.id !== lastStarted?.sceneId
  )
  const scenePool = freshScenes.length ? freshScenes : pool
  const lessRecent = scenePool
    .map((entry) => ({
      ...entry,
      missions: entry.missions.filter(
        (mission) =>
          !recentMissions.some((recent) => recent.missionId === mission.id)
      ),
    }))
    .filter((entry) => entry.missions.length > 0)
  const { scene, missions: options } = choose(
    lessRecent.length ? lessRecent : scenePool,
    random
  )
  return {
    scene,
    mission: options.length ? choose(options, random) : fallbackMission,
  }
}

export function missionFor(id: string | undefined): Mission {
  if (id === fallbackMission.id) return fallbackMission
  return missions.find((mission) => mission.id === id) ?? missions[0]
}

export function missionsForScene(scene: Scene): readonly Mission[] {
  return missions.filter((mission) =>
    mission.sceneIds.some((id) => id === scene.id)
  )
}

export function missionForScene(id: string | undefined, scene: Scene): Mission {
  const compatible = missionsForScene(scene)
  return (
    compatible.find((mission) => mission.id === id) ??
    compatible[0] ??
    fallbackMission
  )
}

export function completionMessageFor(sessionId: string): string {
  let hash = 0
  for (const char of sessionId)
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return completionMessages[hash % completionMessages.length]
}

export function environmentStage(progress: number) {
  return Math.min(4, Math.max(0, Math.floor(progress / 25)))
}

export type Reveal =
  | { phase: "closed" }
  | { phase: "revealed"; discovery: Discovery }
  | {
      phase: "opening"
      discovery: Discovery
      key: string
      kind: "mission" | "reroll"
    }
export const closedReveal: Reveal = { phase: "closed" }

export type RevealAction =
  | {
      type: "show"
      discovery: Discovery
      key?: string
      kind: "mission" | "reroll"
    }
  | { type: "settle" | "close" }

// Presentation state has no access to the timer or random source.
export function revealReducer(reveal: Reveal, action: RevealAction): Reveal {
  switch (action.type) {
    case "show":
      return action.key
        ? {
            phase: "opening",
            discovery: action.discovery,
            key: action.key,
            kind: action.kind,
          }
        : { phase: "revealed", discovery: action.discovery }
    case "settle":
      return reveal.phase === "opening"
        ? { phase: "revealed", discovery: reveal.discovery }
        : reveal
    case "close":
      return closedReveal
  }
}

export type DiscoveryPreferences = Readonly<{
  preferredSceneId: string | null
  quietMode: boolean
  animateReveal: boolean
  directChoice: boolean
}>

export const defaultDiscoveryPreferences: DiscoveryPreferences = {
  preferredSceneId: null,
  quietMode: false,
  animateReveal: true,
  directChoice: false,
}

export function decodeDiscoveryPreferences(
  raw: string | null
): DiscoveryPreferences {
  try {
    return restoreDiscoveryPreferences(JSON.parse(raw ?? "null"))
  } catch {
    return defaultDiscoveryPreferences
  }
}

export function restoreDiscoveryPreferences(
  value: unknown
): DiscoveryPreferences {
  const saved = value as Partial<DiscoveryPreferences> | null
  if (!saved || typeof saved !== "object") return defaultDiscoveryPreferences
  return {
    preferredSceneId: scenes.some(
      (scene) => scene.id === saved.preferredSceneId
    )
      ? (saved.preferredSceneId ?? null)
      : null,
    quietMode: saved.quietMode === true,
    animateReveal: saved.animateReveal !== false,
    directChoice: saved.directChoice === true,
  }
}
