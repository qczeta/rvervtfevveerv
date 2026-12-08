// @ts-nocheck
"use client"

import * as React from "react"

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, [role="button"], [contenteditable="true"], [data-no-drag]'

export interface UseDraggableAthenaWindowOptions {
  /** Container that is, or that wraps, `[data-slot="athena-window"]`. */
  containerRef: React.RefObject<HTMLElement | null>
  enabled?: boolean
}

/**
 * Makes the nested `[data-slot="athena-window"]` repositionable via pointer drag.
 * Prefers `[data-slot="zmp-athena-header"]` as the handle so chat input stays usable.
 */
export function useDraggableAthenaWindow({
  containerRef,
  enabled = true,
}: UseDraggableAthenaWindowOptions) {
  const offsetRef = React.useRef({ x: 0, y: 0 })

  React.useEffect(() => {
    if (!enabled) return
    const container = containerRef.current
    if (!container) return

    const windowEl = container.matches('[data-slot="athena-window"]')
      ? container
      : container.querySelector<HTMLElement>('[data-slot="athena-window"]')
    if (!windowEl) return

    const handle =
      windowEl.querySelector<HTMLElement>('[data-slot="zmp-athena-header"]') ??
      windowEl

    let dragging = false
    let startX = 0
    let startY = 0
    let originX = 0
    let originY = 0

    const apply = () => {
      const { x, y } = offsetRef.current
      windowEl.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }

    apply()
    handle.style.cursor = "grab"
    handle.style.touchAction = "none"
    windowEl.style.willChange = "transform"

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const target = event.target as HTMLElement | null
      if (target?.closest(INTERACTIVE_SELECTOR)) return

      dragging = true
      startX = event.clientX
      startY = event.clientY
      originX = offsetRef.current.x
      originY = offsetRef.current.y
      handle.style.cursor = "grabbing"
      handle.setPointerCapture(event.pointerId)
      event.preventDefault()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      offsetRef.current = {
        x: originX + (event.clientX - startX),
        y: originY + (event.clientY - startY),
      }
      apply()
    }

    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) return
      dragging = false
      handle.style.cursor = "grab"
      if (handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId)
      }
    }

    handle.addEventListener("pointerdown", onPointerDown)
    handle.addEventListener("pointermove", onPointerMove)
    handle.addEventListener("pointerup", onPointerUp)
    handle.addEventListener("pointercancel", onPointerUp)

    return () => {
      handle.removeEventListener("pointerdown", onPointerDown)
      handle.removeEventListener("pointermove", onPointerMove)
      handle.removeEventListener("pointerup", onPointerUp)
      handle.removeEventListener("pointercancel", onPointerUp)
      handle.style.cursor = ""
      handle.style.touchAction = ""
      windowEl.style.willChange = ""
    }
  }, [containerRef, enabled])
}

export interface DraggableAthenaWindowHostProps
  extends React.HTMLAttributes<HTMLDivElement> {
  enabled?: boolean
}

/** Invisible host that makes its nested Athena Window draggable. */
export function DraggableAthenaWindowHost({
  enabled = true,
  className,
  children,
  ...props
}: DraggableAthenaWindowHostProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  useDraggableAthenaWindow({ containerRef: ref, enabled })

  return (
    <div ref={ref} className={className} {...props}>
      {children}
    </div>
  )
}
