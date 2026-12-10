"use client"

import { ModeToggle, type ViewMode } from "./mode-toggle"
import styles from "./portfolio-page.module.css"
import type { TocEntry } from "./use-sections"

/** Project name, the contents for whichever view is showing, and the view toggle at the foot. */
export function LeftRail({
  name,
  href,
  mode,
  onModeChange,
  entries,
  current,
  onSelect,
}: {
  name: string
  href: string
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
  entries: TocEntry[]
  current: number
  onSelect: (index: number) => void
}) {
  return (
    <nav className={styles.rail} aria-label="Contents">
      <a href={href} className={styles.railName}>
        {name}
      </a>
      <ol className={styles.railToc}>
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <button
              type="button"
              className={`${styles.railTocItem} ${i === current ? styles.railTocItemActive : ""}`}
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
