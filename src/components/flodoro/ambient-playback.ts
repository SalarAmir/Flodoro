import { useEffect, useState } from "react"
import { createAmbientPlayer } from "@/lib/ambient"
import type { Soundscape } from "@/lib/environments"

export function useAmbientPlayback(track: Soundscape | null, volume: number) {
  const [player] = useState(createAmbientPlayer)
  const [armed, setArmed] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [visible, setVisible] = useState(
    () => typeof document === "undefined" || !document.hidden
  )

  useEffect(() => {
    function hide() {
      player.sync(null, 0)
      setVisible(false)
    }
    function visibility() {
      if (document.hidden) hide()
      else setVisible(true)
    }
    document.addEventListener("visibilitychange", visibility)
    window.addEventListener("pagehide", hide)
    window.addEventListener("pageshow", visibility)
    return () => {
      document.removeEventListener("visibilitychange", visibility)
      window.removeEventListener("pagehide", hide)
      window.removeEventListener("pageshow", visibility)
      player.dispose()
    }
  }, [player])

  useEffect(() => {
    const ok = player.sync(armed && visible ? track : null, volume)
    if (!ok) {
      const failure = window.setTimeout(() => {
        setUnavailable(true)
        setArmed(false)
      })
      return () => window.clearTimeout(failure)
    }
  }, [player, armed, visible, track, volume])

  function arm() {
    void player.arm().then((allowed) => {
      setArmed(allowed)
      setUnavailable(!allowed)
    })
  }

  return { arm, armed, unavailable }
}
