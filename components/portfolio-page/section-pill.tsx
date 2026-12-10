"use client"

import { useEffect, useRef, useState } from "react"
import styles from "./portfolio-page.module.css"

type TocEntry = { id: string; title: string }

const RING_SIZE = 14
const RING_STROKE = 1.5
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/**
 * Floating pill that names the section being read and shows reading progress.
 * Sections are discovered from `[data-toc-title]`, so adding a <Section> is enough to list it.
 */
export function SectionPill() {
  const [entries, setEntries] = useState<TocEntry[]>([])
  const [current, setCurrent] = useState<number>(-1)
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-toc-title]"))
    setEntries(sections.map((el) => ({ id: el.id, title: el.dataset.tocTitle ?? "" })))

    const update = () => {
      const line = window.innerHeight * 0.4
      let index = -1
      sections.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) index = i
      })
      setCurrent(index)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }

    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])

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
                document.getElementById(entry.id)?.scrollIntoView({ behavior: "smooth" })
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
