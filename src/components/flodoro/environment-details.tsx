import { memo } from "react"
import * as m from "motion/react-m"
import type { Scene } from "@/lib/novelty"

type Detail = Readonly<{ x: number; y: number; stage: number; size: number }>

const details: Record<Scene["detail"], readonly Detail[]> = {
  pollen: [
    { x: 13, y: 52, stage: 1, size: 6 },
    { x: 83, y: 64, stage: 1, size: 5 },
    { x: 19, y: 70, stage: 2, size: 8 },
    { x: 72, y: 78, stage: 2, size: 6 },
    { x: 9, y: 61, stage: 3, size: 5 },
    { x: 90, y: 53, stage: 3, size: 8 },
  ],
  lamplight: [
    { x: 21, y: 29, stage: 1, size: 8 },
    { x: 82, y: 54, stage: 1, size: 9 },
    { x: 13, y: 47, stage: 2, size: 7 },
    { x: 87, y: 41, stage: 2, size: 6 },
    { x: 19, y: 38, stage: 3, size: 6 },
    { x: 92, y: 61, stage: 3, size: 8 },
  ],
  stars: [
    { x: 25, y: 18, stage: 1, size: 9 },
    { x: 69, y: 16, stage: 1, size: 6 },
    { x: 33, y: 11, stage: 2, size: 6 },
    { x: 79, y: 23, stage: 2, size: 8 },
    { x: 55, y: 10, stage: 3, size: 8 },
    { x: 61, y: 24, stage: 3, size: 6 },
  ],
  ripples: [
    { x: 13, y: 68, stage: 1, size: 16 },
    { x: 80, y: 75, stage: 2, size: 22 },
    { x: 29, y: 84, stage: 3, size: 25 },
  ],
}

export const EnvironmentDetails = memo(function EnvironmentDetails({
  scene,
  stage,
  reduceMotion,
}: {
  scene: Scene
  stage: number
  reduceMotion: boolean
}) {
  return (
    <div
      className="environment-details"
      data-detail={scene.detail}
      data-stage={stage}
      aria-hidden="true"
    >
      {details[scene.detail].map(({ x, y, stage: threshold, size }) => (
        <m.span
          key={x}
          className="environment-detail"
          style={{ left: x + "%", top: y + "%", width: size, height: size }}
          initial={false}
          animate={{
            opacity: stage >= threshold ? scene.animation.opacity : 0,
          }}
          transition={{
            duration: reduceMotion ? 0 : scene.animation.seconds,
            ease: "easeOut",
          }}
        >
          <svg viewBox="0 0 12 12" focusable="false">
            {scene.detail === "stars" ? (
              <path d="M6 0c.45 4.1 1.9 5.55 6 6-4.1.45-5.55 1.9-6 6C5.55 7.9 4.1 6.45 0 6 4.1 5.55 5.55 4.1 6 0Z" />
            ) : scene.detail === "ripples" ? (
              <ellipse cx="6" cy="6" rx="6" ry="1" />
            ) : scene.detail === "lamplight" ? (
              <path d="M6 0 9.5 6 6 12 2.5 6 6 0Z" />
            ) : (
              <circle cx="6" cy="6" r="4" />
            )}
          </svg>
        </m.span>
      ))}
    </div>
  )
})
