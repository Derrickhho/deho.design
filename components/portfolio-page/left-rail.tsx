"use client"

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
  return (
    <nav className={styles.rail} aria-label="Contents">
      <ProjectMenu name={name} projects={projects} view={mode} />
      <ol className={styles.railToc}>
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
