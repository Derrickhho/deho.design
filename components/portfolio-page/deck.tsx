"use client"

import type React from "react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import {
  IconChevronLeft,
  IconChevronRight,
  IconFullScreen,
  IconLayoutGrid2,
} from "@central-icons-react/round-outlined-radius-2-stroke-2"
import styles from "./portfolio-page.module.css"

export type SlideData = {
  id: string
  /** Shown in the left rail and under the stage. */
  title: string
  /** The case study section this slide summarizes, so switching views keeps your place. */
  section?: string
  /** Lists this slide's part of the deck in the rail under the part before it. */
  nested?: boolean
  /** A shorter title for the rail */
  label?: string
  content: React.ReactNode
  /** Images the slide shows, fetched and decoded up front so the slide appears whole the moment it's reached */
  images?: string[]
}

const sideOf = (x: number) => (x < window.innerWidth / 2 ? "prev" : "next")

/** How close to the bottom of the screen, in pixels, the pointer reveals the controls in fullscreen */
const CONTROLS_REVEAL = 96
/** How long the pointer can sit still in fullscreen, in milliseconds, before it hides */
const CURSOR_IDLE = 1200

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

/**
 * A 16:9 stage that shows one slide at a time. Arrow keys, space and Page Up/Down move between slides; F toggles
 * fullscreen; G zooms out to every slide in a grid, where Enter or a click zooms back into one.
 */
export function Deck({
  slides,
  index,
  onChange,
}: {
  slides: SlideData[]
  index: number
  onChange: (index: number) => void
}) {
  const deckRef = useRef<HTMLDivElement>(null)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [fullscreen, setFullscreen] = useState(false)
  // In fullscreen the controls hide until the pointer comes near the bottom of the screen
  const [controlsShown, setControlsShown] = useState(false)
  // In fullscreen a click on the left half goes back and on the right half goes on; the cursor shows which
  const [half, setHalf] = useState<"prev" | "next">("next")
  const [cursorIdle, setCursorIdle] = useState(false)
  const [grid, setGrid] = useState(false)
  const last = slides.length - 1

  const go = useCallback(
    (next: number) => {
      onChange(Math.max(0, Math.min(last, next)))
    },
    [onChange, last],
  )

  /** The slide shrinks into its place among the others, or grows back out of it. */
  const showGrid = useCallback(
    (open: boolean, next = index) => {
      // Select the slide before the transition snapshots the grid, so the zoom grows out of its thumbnail
      flushSync(() => go(next))
      const update = () =>
        flushSync(() => setGrid(open))
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) update()
      else document.startViewTransition(update)
    },
    [go, index],
  )

  // Runs inside the view transition's update, so the zoom lands on a thumbnail that's in view
  useLayoutEffect(() => {
    if (grid) thumbRefs.current[index]?.scrollIntoView({ block: "nearest" })
  }, [grid, index])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen()
    else deckRef.current?.requestFullscreen()
  }, [])

  useEffect(() => {
    const onFullscreen = () => setFullscreen(document.fullscreenElement === deckRef.current)
    document.addEventListener("fullscreenchange", onFullscreen)
    return () => document.removeEventListener("fullscreenchange", onFullscreen)
  }, [])

  useEffect(() => {
    setControlsShown(false)
    setCursorIdle(false)
    if (!fullscreen) return
    let idle: ReturnType<typeof setTimeout> | undefined
    const rest = () => {
      clearTimeout(idle)
      idle = setTimeout(() => setCursorIdle(true), CURSOR_IDLE)
    }
    const onMove = (e: MouseEvent) => {
      setControlsShown(window.innerHeight - e.clientY < CONTROLS_REVEAL)
      setCursorIdle(false)
      rest()
    }
    const onLeave = () => setControlsShown(false)
    rest()
    window.addEventListener("mousemove", onMove)
    document.documentElement.addEventListener("mouseleave", onLeave)
    return () => {
      clearTimeout(idle)
      window.removeEventListener("mousemove", onMove)
      document.documentElement.removeEventListener("mouseleave", onLeave)
    }
  }, [fullscreen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      // A focused button already handles its own Space and Enter.
      if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return
      const actions: Record<string, () => void> = {
        ArrowRight: () => go(index + 1),
        ArrowDown: () => go(index + 1),
        PageDown: () => go(index + 1),
        " ": () => go(index + (e.shiftKey ? -1 : 1)),
        ArrowLeft: () => go(index - 1),
        ArrowUp: () => go(index - 1),
        PageUp: () => go(index - 1),
        Home: () => go(0),
        End: () => go(last),
        f: toggleFullscreen,
        g: () => showGrid(!grid),
        ...(grid && { Enter: () => showGrid(false), Escape: () => showGrid(false) }),
      }
      const action = actions[e.key]
      if (!action) return
      e.preventDefault()
      // Otherwise the last-clicked control (like the view toggle) keeps a focus ring for the whole talk.
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
      action()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go, grid, index, last, showGrid, toggleFullscreen])

  const preloaded = useRef<HTMLImageElement[]>([])
  useEffect(() => {
    preloaded.current = [...new Set(slides.flatMap((s) => s.images ?? []))].map((src) => {
      const img = new Image()
      img.src = src
      img.decode().catch(() => {})
      return img
    })
  }, [slides])

  const slide = slides[index]

  return (
    <div
      ref={deckRef}
      className={styles.deck}
      data-controls-shown={controlsShown || undefined}
      data-cursor-idle={cursorIdle || undefined}
    >
      <div
        className={styles.deckFrame}
        data-cursor={
          fullscreen && !grid && (half === "prev" ? index > 0 : index < last) ? half : undefined
        }
        onMouseMove={fullscreen && !grid ? (e) => setHalf(sideOf(e.clientX)) : undefined}
        onClick={fullscreen && !grid ? (e) => go(index + (sideOf(e.clientX) === "prev" ? -1 : 1)) : undefined}
      >
        {grid ? (
          <div className={styles.stage} role="group" aria-label="All slides">
            <div className={styles.deckGrid}>
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  ref={(el) => {
                    thumbRefs.current[i] = el
                  }}
                  type="button"
                  className={styles.deckThumb}
                  aria-current={i === index || undefined}
                  onClick={() => showGrid(false, i)}
                >
                  <span className={styles.deckThumbFrame} aria-hidden>
                    {/* Named inside the frame, so the zoom carries the slide without its border and ring */}
                    <span
                      className={styles.deckThumbSlide}
                      style={i === index ? { viewTransitionName: "deck-slide" } : undefined}
                    >
                      {s.content}
                    </span>
                  </span>
                  <span className={styles.deckThumbLabel}>
                    <span className={styles.deckCount}>{i + 1}</span>
                    {s.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={styles.stage}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}
          >
            <div
              key={slide.id}
              className={styles.slideFrame}
              style={{ viewTransitionName: "deck-slide" }}
            >
              {slide.content}
            </div>
          </div>
        )}
      </div>

      <div className={styles.deckControls}>
        <span className={styles.deckTitle}>{slide.title}</span>
        <span className={styles.deckCount}>
          {index + 1} / {slides.length}
        </span>
        <button
          type="button"
          className={styles.deckButton}
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Previous slide"
        >
          <IconChevronLeft size={16} />
        </button>
        <button
          type="button"
          className={styles.deckButton}
          onClick={() => go(index + 1)}
          disabled={index === last}
          aria-label="Next slide"
        >
          <IconChevronRight size={16} />
        </button>
        <button
          type="button"
          className={styles.deckButton}
          onClick={() => showGrid(!grid)}
          aria-pressed={grid}
          aria-label="All slides"
          title="All slides (G)"
        >
          <IconLayoutGrid2 size={16} />
        </button>
        <button type="button" className={styles.deckButton} onClick={toggleFullscreen} aria-label="Fullscreen" title="Fullscreen (F)">
          <IconFullScreen size={14} />
        </button>
      </div>
    </div>
  )
}
