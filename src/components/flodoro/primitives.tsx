import { useEffect, useRef, type ComponentProps, type ReactNode } from "react"
import { Compass, Leaf, Lamp, type LucideIcon } from "lucide-react"
import { useReducedMotion } from "motion/react"
import * as m from "motion/react-m"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { Keepsake, Scene } from "./preview"

type ActionProps = Omit<ComponentProps<typeof Button>, "className"> & {
  className?: string
}

export const timing = { press: 0.12, screen: 0.22, reveal: 0.38, reward: 0.48 }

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
}: {
  scene: Scene
  className?: string
}) {
  return (
    <img
      className={cn("scene-image", className)}
      src={import.meta.env.BASE_URL + scene.image}
      alt=""
      width="1536"
      height="1024"
    />
  )
}

export function LevelBadge({ level, xp }: { level: number; xp: number }) {
  return (
    <span className="level-badge">
      <span className="level-icon">
        <Compass aria-hidden="true" />
      </span>
      <span className="level-badge-copy">
        <strong>Level {level}</strong>
        <small>{xp} XP</small>
      </span>
    </span>
  )
}

export function Meter({
  label,
  value,
  max = 100,
  className,
  from,
  reduceMotion,
}: {
  label: string
  value: number
  max?: number
  className?: string
  from?: number
  reduceMotion?: boolean
}) {
  return (
    <div className={cn("meter", className)}>
      <Progress aria-label={label} value={value} max={max} />
      <m.span
        className="meter-fill"
        aria-hidden="true"
        initial={
          from !== undefined && !reduceMotion ? { scaleX: from / max } : false
        }
        animate={{ scaleX: value / max }}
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

export function useMotionPreference(explicit: boolean) {
  const systemPreference = useReducedMotion()
  return explicit || systemPreference === true
}
