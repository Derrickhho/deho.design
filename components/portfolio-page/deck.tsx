"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { IconChevronLeft, IconChevronRight, IconFullScreen } from "@central-icons-react/round-outlined-radius-2-stroke-2"
import styles from "./portfolio-page.module.css"

export type SlideData = {
  id: string
  /** Shown in the left rail and under the stage. */
  title: string
  /** The case study section this slide summarizes, so switching views keeps your place. */
  section?: string
  content: React.ReactNode
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
}

/** A 16:9 stage that shows one slide at a time. Arrow keys, space and Page Up/Down move between slides; F toggles fullscreen. */
export function Deck({
  slides,
  index,
  onChange,
}: {
  slides: SlideData[]
  index: number
  onChange: (index: number) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const last = slides.length - 1

  const go = useCallback((next: number) => onChange(Math.max(0, Math.min(last, next))), [onChange, last])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen()
    else frameRef.current?.requestFullscreen()
  }, [])

  useEffect(() => {
    const onFullscreen = () => setFullscreen(document.fullscreenElement === frameRef.current)
    document.addEventListener("fullscreenchange", onFullscreen)
    return () => document.removeEventListener("fullscreenchange", onFullscreen)
  }, [])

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
  }, [go, index, last, toggleFullscreen])

  const slide = slides[index]

  return (
    <div className={styles.deck}>
      <div
        ref={frameRef}
        className={styles.deckFrame}
        onClick={fullscreen ? () => go(index + 1) : undefined}
      >
        <div
          className={styles.stage}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}
        >
          <div key={slide.id} className={styles.slideFrame}>
            {slide.content}
          </div>
        </div>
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
        <button type="button" className={styles.deckButton} onClick={toggleFullscreen} aria-label="Fullscreen" title="Fullscreen (F)">
          <IconFullScreen size={14} />
        </button>
      </div>
    </div>
  )
}
