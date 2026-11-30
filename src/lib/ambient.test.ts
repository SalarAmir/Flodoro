import { describe, expect, it, vi } from "vitest"
import {
  ambientTrack,
  createAmbientPlayer,
  defaultAmbient,
  restoreAmbient,
} from "./ambient"
import { retreat, sceneFor, scenes } from "./environments"

function audioFixture() {
  const nodes: ReturnType<typeof makeSource>[] = []
  let playing = 0
  let peak = 0
  const volume = vi.fn()
  function makeSource() {
    const source = {
      buffer: null,
      loop: false,
      start: vi.fn(() => {
        playing++
        peak = Math.max(peak, playing)
      }),
      stop: vi.fn(() => {
        playing--
      }),
      connect: vi.fn(),
      disconnect: vi.fn(),
    }
    return source
  }
  const audio = {
    state: "suspended",
    currentTime: 12,
    destination: {},
    resume: vi.fn(async () => {
      audio.state = "running"
    }),
    close: vi.fn(async () => {
      audio.state = "closed"
    }),
    createBufferSource: vi.fn(() => {
      const source = makeSource()
      nodes.push(source)
      return source
    }),
    createGain: vi.fn(() => ({
      gain: {
        value: 1,
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: volume,
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
  }
  const create = vi.fn(() => audio as unknown as AudioContext)
  const load = vi.fn(() => ({}) as AudioBuffer)
  return {
    audio,
    create,
    load,
    nodes,
    volume,
    counts: () => ({ playing, peak }),
  }
}

describe("ambient preferences", () => {
  it("starts off and offers one suggested soundscape per environment", () => {
    expect(ambientTrack(defaultAmbient, scenes[0], false)).toBeNull()
    const enabled = { ...defaultAmbient, enabled: true }
    expect(scenes.map((scene) => ambientTrack(enabled, scene, false))).toEqual([
      "woodland",
      "orbit",
      "breeze",
    ])
    expect(ambientTrack(enabled, retreat, false)).toBe("hearth")
    expect(sceneFor("missing")).toBe(scenes[0])
    expect(ambientTrack(enabled, scenes[0], true)).toBeNull()
  })

  it("supports silence and overrides independently of the selected environment", () => {
    const enabled = { ...defaultAmbient, enabled: true }
    expect(
      ambientTrack({ ...enabled, selection: "silence" }, scenes[1], false)
    ).toBeNull()
    expect(
      ambientTrack({ ...enabled, selection: "woodland" }, scenes[1], false)
    ).toBe("woodland")
    expect(
      restoreAmbient({ volume: 150, selection: "invalid", muted: true })
    ).toEqual({ ...defaultAmbient, volume: 100, muted: true })
  })
})

describe("ambient playback", () => {
  it("waits for a gesture, applies smooth volume and mute, and cleans up without overlapping loops", async () => {
    const { create, load, audio, nodes, counts, volume } = audioFixture()
    const player = createAmbientPlayer(create, load)
    player.sync("woodland", 35)
    expect(create).not.toHaveBeenCalled()
    expect(await player.arm()).toBe(true)
    expect(audio.resume).toHaveBeenCalledOnce()
    player.sync("woodland", 40)
    expect(nodes[0].loop).toBe(true)
    expect(volume.mock.lastCall?.[0]).toBeCloseTo(0.26)
    player.sync("woodland", 0)
    expect(volume).toHaveBeenLastCalledWith(0, 12, 0.16)
    player.sync("orbit", 40)
    expect(nodes[0].stop).toHaveBeenCalledOnce()
    expect(counts()).toEqual({ playing: 1, peak: 1 })
    player.sync(null, 0)
    expect(counts().playing).toBe(0)
    player.sync("orbit", 40)
    expect(load).toHaveBeenCalledTimes(2)
    player.dispose()
    expect(counts().playing).toBe(0)
    expect(nodes.every((node) => node.disconnect.mock.calls.length === 1)).toBe(
      true
    )
    expect(audio.close).toHaveBeenCalledOnce()
  })

  it("handles autoplay rejection and synthesis failure without a live loop", async () => {
    const { audio, create, load, counts } = audioFixture()
    const player = createAmbientPlayer(create, load)
    audio.resume.mockRejectedValueOnce(new Error("NotAllowedError"))
    expect(await player.arm()).toBe(false)
    expect(player.sync("woodland", 35)).toBe(true)
    expect(await player.arm()).toBe(true)
    load.mockImplementationOnce(() => {
      throw new Error("Audio buffer unavailable")
    })
    expect(player.sync("woodland", 35)).toBe(false)
    expect(counts().playing).toBe(0)
    player.dispose()
  })
})
