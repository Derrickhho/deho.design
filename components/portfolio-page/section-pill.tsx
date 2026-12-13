"use client"

import { useEffect, useRef, useState } from "react"
import styles from "./portfolio-page.module.css"
import type { TocEntry } from "./use-sections"

const RING_SIZE = 14
const RING_STROKE = 1.5
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/**
 * Floating pill that names the section being read and opens the table of contents.
 * Only shown on narrow screens, where the left rail doesn't fit.
 */
export function SectionPill({
  entries,
  current,
  progress,
  onSelect,
}: {
  entries: TocEntry[]
  current: number
  progress: number
  onSelect: (index: number) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const visible = current >= 0
  const title = entries[current]?.title ?? ""

  return (
    <div ref={wrapRef} className={`${styles.pillWrap} ${visible ? "" : styles.pillWrapHidden}`}>
      {open && (
        <nav className={styles.toc} aria-label="Contents">
          {entries.map((entry, i) => (
            <button
              key={entry.id}
              type="button"
              className={`${styles.tocItem} ${i === current ? styles.tocItemActive : ""}`}
              onClick={() => {
                setOpen(false)
                onSelect(i)
              }}
            >
              {entry.title}
            </button>
          ))}
        </nav>
      )}
      <button
        type="button"
        className={styles.pill}
        aria-expanded={open}
        aria-label={`Current section: ${title}. Show contents`}
        tabIndex={visible ? 0 : -1}
        onClick={() => setOpen((o) => !o)}
      >
        <svg className={styles.pillRing} width={RING_SIZE} height={RING_SIZE} aria-hidden="true">
          <circle
            className={styles.pillRingTrack}
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            strokeWidth={RING_STROKE}
          />
          <circle
            className={styles.pillRingValue}
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
          />
        </svg>
        {title}
      </button>
    </div>
  )
}
