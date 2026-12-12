"use client"

import { IconCheckmark1Small, IconChevronDownSmall } from "@central-icons-react/round-outlined-radius-2-stroke-2"
import Link from "next/link"
import { useEffect, useId, useRef, useState } from "react"
import type { ViewMode } from "./mode-toggle"
import styles from "./portfolio-page.module.css"

export type ProjectLink = { label: string; href: string; current?: boolean }

/** A link to another portfolio page that opens it in the same view. */
function withView(href: string, view: ViewMode) {
  return view === "case-study" || !href.startsWith("/") ? href : `${href}?view=${view}`
}

/** The project name, which opens a list of the other projects to jump to. Links keep the current view. */
export function ProjectMenu({ name, projects, view }: { name: string; projects: ProjectLink[]; view: ViewMode }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className={styles.projectMenu}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.projectButton}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.projectName}>{name}</span>
        <IconChevronDownSmall size={14} className={styles.projectChevron} aria-hidden />
      </button>
      {open && (
        <ul id={menuId} className={styles.projectList}>
          {projects.map((p) => (
            <li key={p.label}>
              <Link
                href={withView(p.href, view)}
                className={styles.projectItem}
                aria-current={p.current ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {p.label}
                {p.current && <IconCheckmark1Small size={14} aria-hidden />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
