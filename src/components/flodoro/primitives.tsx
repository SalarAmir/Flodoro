import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react"
import { Compass, Flag, Gem, Leaf, Lamp, type LucideIcon } from "lucide-react"
import * as m from "motion/react-m"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { Scene } from "@/lib/novelty"
import type { MotionPreference } from "@/lib/settings"
import { levelProgress, type Keepsake } from "@/lib/rewards"

type ActionProps = Omit<ComponentProps<typeof Button>, "className"> & {
  className?: string
}

export const timing = {
  press: 0.12,
  screen: 0.22,
  reveal: 0.38,
  unseal: 0.52,
  reward: 0.48,
}

export function LanternMark({ className }: { className?: string }) {
  return (
    <Lamp
      className={cn("lantern-mark", className)}
      aria-hidden="true"
      strokeWidth={1.75}
    />
  )
}

export function Action({
  className,
  primary = false,
  ...props
}: ActionProps & { primary?: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className={cn("fd-button", primary && "fd-button-primary", className)}
      {...props}
    />
  )
}

export function PrimaryAction({
  children,
  className,
  reduceMotion,
  ...props
}: ActionProps & { reduceMotion: boolean }) {
  return (
    <m.div
      className={className}
      whileTap={reduceMotion || props.disabled ? undefined : { scale: 0.98 }}
      transition={{ duration: timing.press, ease: "easeOut" }}
    >
      <Action primary className="w-full" {...props}>
        {children}
      </Action>
    </m.div>
  )
}

export function Screen({
  className,
  children,
  reduceMotion,
  focusOnMount,
}: {
  className?: string
  children: ReactNode
  reduceMotion: boolean
  focusOnMount: boolean
}) {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (focusOnMount) root.current?.querySelector("h1")?.focus()
  }, [focusOnMount])

  return (
    <m.main
      ref={root}
      id="main-content"
      tabIndex={-1}
      className={cn("content-shell", className)}
      initial={reduceMotion ? false : { opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : timing.screen,
        ease: "easeOut",
      }}
    >
      {children}
    </m.main>
  )
}

export function SceneImage({
  scene,
  className,
  sizes = "(max-width: 56rem) 768px, 1200px",
  loading,
  fetchPriority,
}: {
  scene: Scene
  className?: string
  sizes?: string
  loading?: "eager" | "lazy"
  fetchPriority?: "high" | "low" | "auto"
}) {
  const src = import.meta.env.BASE_URL + scene.image
  if (scene.image.endsWith(".svg")) {
    return (
      <img
        className={cn("scene-image", className)}
        src={src}
        alt=""
        loading={loading}
        fetchPriority={fetchPriority}
        width="1536"
        height="1024"
      />
    )
  }
  const stem = src.slice(0, -".jpg".length)
  return (
    <picture>
      <source
        type="image/webp"
        srcSet={`${stem}-768.webp 768w, ${stem}.webp 1536w`}
        sizes={sizes}
      />
      <img
        className={cn("scene-image", className)}
        src={src}
        alt=""
        loading={loading}
        fetchPriority={fetchPriority}
        width="1536"
        height="1024"
      />
    </picture>
  )
}

export function sceneColors(scene: Scene): CSSProperties {
  const { background, surface, ink, muted, accent, accentInk, scrim } =
    scene.palette
  return {
    "--forest": background,
    "--forest-ink": ink,
    "--forest-muted": muted,
    "--brass": accent,
    "--brass-ink": accentInk,
    "--brass-hover": `color-mix(in srgb, ${accent} 85%, white)`,
    "--scene-surface": surface,
    "--scene-scrim": scrim,
    "--scene-focus": scene.focusPosition,
  } as CSSProperties
}

export function LevelBadge({
  xp,
  showProgress = false,
  reduceMotion,
}: {
  xp: number
  showProgress?: boolean
  reduceMotion?: boolean
}) {
  const { level, earned, required } = levelProgress(xp)
  return (
    <div className="level-badge" data-progress={showProgress}>
      <span className="level-icon">
        <Compass aria-hidden="true" />
      </span>
      <span className="level-badge-copy">
        <strong>Level {level}</strong>
        <small>{xp.toLocaleString()} XP</small>
      </span>
      {showProgress && (
        <Meter
          className="level-badge-meter"
          label={"XP toward Level " + (level + 1)}
          value={earned}
          max={required}
          reduceMotion={reduceMotion}
        />
      )}
    </div>
  )
}

export function Meter({
  label,
  value,
  max = 100,
  className,
  from,
  reduceMotion,
  animateOnView,
}: {
  label: string
  value: number
  max?: number
  className?: string
  from?: number
  reduceMotion?: boolean
  animateOnView?: boolean
}) {
  const inView = animateOnView && !reduceMotion
  const target = { scaleX: value / max }
  return (
    <div className={cn("meter", className)}>
      <Progress aria-label={label} value={value} max={max} />
      <m.span
        className="meter-fill"
        aria-hidden="true"
        initial={
          from !== undefined && !reduceMotion ? { scaleX: from / max } : false
        }
        animate={inView ? undefined : target}
        whileInView={inView ? target : undefined}
        viewport={inView ? { once: true } : undefined}
        transition={{
          duration: reduceMotion ? 0 : timing.reward,
          ease: "easeOut",
        }}
      />
    </div>
  )
}

const keepsakeIcons: Record<Keepsake["id"], LucideIcon> = {
  leaf: Leaf,
  lantern: Lamp,
  compass: Compass,
  prism: Gem,
  pennant: Flag,
}

export function KeepsakeSeal({
  keepsake,
  locked = false,
}: {
  keepsake: Keepsake
  locked?: boolean
}) {
  const Icon = keepsakeIcons[keepsake.id]
  return (
    <span
      className={cn(
        "keepsake-seal",
        "seal-" + keepsake.tone,
        locked && "seal-locked"
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.4} />
    </span>
  )
}

const motionQuery = "(prefers-reduced-motion: reduce)"

function subscribeToSystemMotion(change: () => void) {
  const media = window.matchMedia(motionQuery)
  media.addEventListener("change", change)
  return () => media.removeEventListener("change", change)
}

export function useMotionPreference(preference: MotionPreference) {
  const systemPreference = useSyncExternalStore(
    subscribeToSystemMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false
  )
  return (
    preference === "reduce" || (preference === "system" && systemPreference)
  )
}
