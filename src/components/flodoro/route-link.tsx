import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

export function navigate(href: string, replace = false) {
  if (replace) window.history.replaceState(null, "", href)
  else window.history.pushState(null, "", href)
  window.dispatchEvent(new PopStateEvent("popstate"))
  window.scrollTo(0, 0)
}

export function RouteLink({
  href,
  primary,
  className,
  onClick,
  ...props
}: ComponentProps<"a"> & { href: string; primary?: boolean }) {
  return (
    <a
      {...props}
      href={href}
      className={cn(
        "fd-button experience-link",
        primary && "fd-button-primary",
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          props.target === "_blank"
        )
          return
        event.preventDefault()
        navigate(href)
      }}
    />
  )
}
