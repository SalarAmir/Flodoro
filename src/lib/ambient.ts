import { soundscapes, type Scene, type Soundscape } from "./environments"

export type AmbientPreferences = Readonly<{
  enabled: boolean
  volume: number
  muted: boolean
  selection: "theme" | "silence" | Soundscape
}>

export const defaultAmbient: AmbientPreferences = {
  enabled: false,
  volume: 35,
  muted: false,
  selection: "theme",
}

export function restoreAmbient(value: unknown): AmbientPreferences {
  const raw = value as Partial<AmbientPreferences> | null
  const selection = raw?.selection
  return {
    enabled: raw?.enabled === true,
    volume:
      typeof raw?.volume === "number" && Number.isFinite(raw.volume)
        ? Math.min(100, Math.max(0, Math.round(raw.volume)))
        : defaultAmbient.volume,
    muted: raw?.muted === true,
    selection:
      selection === "silence"
        ? selection
        : (soundscapes.find(({ id }) => id === selection)?.id ?? "theme"),
  }
}

export function ambientTrack(
  settings: AmbientPreferences,
  scene: Scene,
  quiet: boolean
) {
  if (!settings.enabled || quiet || settings.selection === "silence")
    return null
  return settings.selection === "theme"
    ? scene.suggestedAudio
    : settings.selection
}

const tau = 2 * Math.PI

// Original, deterministic sound design. The overlap closes the noise seam.
function ambientBuffer(context: AudioContext, track: Soundscape) {
  const rate = 16_000
  const overlap = rate
  const length = 16 * rate
  const buffer = context.createBuffer(1, length, rate)
  const samples = buffer.getChannelData(0)
  const opening = new Float32Array(overlap)
  let seed = 503
  let low = 0
  let slow = 0
  for (let i = 0; i < length + overlap; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const noise = seed / 2147483648
    low += (noise - low) * 0.075
    slow += (low - slow) * 0.014
    const time = i / rate
    const swell = 0.72 + 0.22 * Math.sin((tau * time) / 8)
    const bell = Math.max(0, Math.cos((tau * (time - 5)) / 8)) ** 27
    const sample =
      track === "woodland"
        ? low * 0.52 + noise * 0.035 + slow * swell * 0.31
        : track === "orbit"
          ? swell *
              (0.062 * Math.sin(tau * 55 * time) +
                0.025 * Math.sin(tau * 82.5 * time)) +
            slow * 0.23
          : track === "breeze"
            ? slow * 0.62 * swell +
              bell *
                (0.009 * Math.sin(tau * 392 * time) +
                  0.004 * Math.sin(tau * 588 * time))
            : low * 0.22 +
              slow * 0.46 * swell +
              Math.sin(tau * 49 * time) * 0.023
    if (i < overlap) opening[i] = sample
    if (i < length) samples[i] = sample
    else {
      const j = i - length
      const blend = j / overlap
      samples[j] = sample * (1 - blend) + opening[j] * blend
    }
  }
  return buffer
}

export function createAmbientPlayer(
  createContext = () => new AudioContext(),
  createBuffer = ambientBuffer
) {
  let context: AudioContext | null = null
  let voice: {
    track: Soundscape
    source: AudioBufferSourceNode
    gain: GainNode
  } | null = null
  const buffers = new Map<Soundscape, AudioBuffer>()

  function stop() {
    if (!voice) return
    voice.source.stop()
    voice.source.disconnect()
    voice.gain.disconnect()
    voice = null
  }

  return {
    async arm() {
      try {
        const opened = (context ??= createContext())
        if (opened.state !== "running") await opened.resume()
        return context === opened && opened.state === "running"
      } catch {
        return false
      }
    },
    sync(track: Soundscape | null, volume: number) {
      if (!track || context?.state !== "running") {
        stop()
        return true
      }
      try {
        if (track !== voice?.track) {
          stop()
          const buffer = buffers.get(track) ?? createBuffer(context, track)
          buffers.set(track, buffer)
          const source = context.createBufferSource()
          const gain = context.createGain()
          source.buffer = buffer
          source.loop = true
          gain.gain.value = 0
          source.connect(gain)
          gain.connect(context.destination)
          try {
            source.start()
          } catch (error) {
            source.disconnect()
            gain.disconnect()
            throw error
          }
          voice = { track, source, gain }
        }
        const now = context.currentTime
        voice.gain.gain.cancelScheduledValues(now)
        voice.gain.gain.setTargetAtTime((volume / 100) * 0.65, now, 0.16)
        return true
      } catch {
        stop()
        return false
      }
    },
    dispose() {
      stop()
      if (context) void context.close().catch(() => {})
      context = null
      buffers.clear()
    },
  }
}
