"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ModeToggle, type ViewMode } from "./mode-toggle"
import { type ProjectLink, ProjectMenu } from "./project-menu"
import styles from "./portfolio-page.module.css"
import type { TocEntry } from "./use-sections"

/** The project switcher, the contents for whichever view is showing, and the view toggle at the foot. */
export function LeftRail({
  name,
  projects,
  mode,
  onModeChange,
  entries,
  current,
  onSelect,
}: {
  name: string
  projects: ProjectLink[]
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
  entries: TocEntry[]
  current: number
  onSelect: (index: number) => void
}) {
  // Sections read as headers only when they have parts listed under them
  const nested = entries.some((entry) => entry.depth)
  const listRef = useRef<HTMLOListElement>(null)
  const dotY = useActiveCenter(listRef, current)
  const moving = useMoving(dotY)
  return (
    <nav className={styles.rail} aria-label="Contents">
      <ProjectMenu name={name} projects={projects} view={mode} />
      <ol ref={listRef} className={styles.railToc}>
        {dotY !== null && (
          <span
            className={`${styles.railDot} ${moving ? styles.railDotMoving : ""}`}
            style={{ translate: `0 ${dotY}px` }}
            aria-hidden
          />
        )}
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <button
              type="button"
              className={`${styles.railTocItem} ${nested && !entry.depth ? styles.railTocItemHeader : ""} ${i === current ? styles.railTocItemActive : ""}`}
              aria-current={i === current ? "location" : undefined}
              onClick={() => onSelect(i)}
            >
              {entry.title}
            </button>
          </li>
        ))}
      </ol>
      <div className={styles.railFooter}>
        <ModeToggle mode={mode} onChange={onModeChange} />
      </div>
    </nav>
  )
}

/** Vertical center of the current entry within the list, kept in step with layout changes. */
function useActiveCenter(listRef: React.RefObject<HTMLOListElement | null>, current: number) {
  const [y, setY] = useState<number | null>(null)
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const place = () => {
      const item = list.querySelector<HTMLElement>("[aria-current]")
      setY(item ? item.offsetTop + item.offsetHeight / 2 : null)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [listRef, current])
  return y
}

/** True while the dot travels to a new position, so it can shrink in flight and grow as it lands. */
function useMoving(y: number | null) {
  const last = useRef(y)
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    const from = last.current
    last.current = y
    if (from === null || y === null) return
    setMoving(true)
    const timer = setTimeout(() => setMoving(false), 150)
    return () => clearTimeout(timer)
  }, [y])
  return moving
}
