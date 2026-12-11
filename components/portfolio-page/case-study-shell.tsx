"use client"

import type React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AgentView } from "./agent-view"
import { Deck, type SlideData } from "./deck"
import { LeftRail } from "./left-rail"
import { ModeToggle, type ViewMode } from "./mode-toggle"
import { type ProjectLink, ProjectMenu } from "./project-menu"
import styles from "./portfolio-page.module.css"
import { SectionPill } from "./section-pill"
import { scrollToSection, type TocEntry, useSections } from "./use-sections"

/**
 * Page frame for a portfolio page with three views: the long-form article (children), a slide deck, and
 * the plain Markdown agents get. The view and slide are kept in the URL (`?view=presentation&slide=3`,
 * `?view=agent`) so a reload keeps your place.
 */
export function CaseStudyShell({
  name,
  projects,
  slides,
  sections,
  markdownHref,
  indexHref,
  children,
}: {
  name: string
  /** Shown in the menu under the project name. */
  projects: ProjectLink[]
  slides: SlideData[]
  /** The article's sections, in order. */
  sections: TocEntry[]
  markdownHref: string
  indexHref: string
  children: React.ReactNode
}) {
  const [mode, setMode] = useState<ViewMode>("case-study")
  const [slide, setSlide] = useState(0)
  const [markdown, setMarkdown] = useState<string | null>(null)
  const presenting = mode === "presentation"
  const tracked = useSections(presenting ? null : mode, markdown)
  const pendingScroll = useRef<string | null | undefined>(undefined)
  const urlReady = useRef(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const view = params.get("view")
    if (view === "presentation") {
      const n = Number(params.get("slide"))
      setSlide(n >= 1 && n <= slides.length ? n - 1 : 0)
      setMode("presentation")
    } else if (view === "agent") {
      setMode("agent")
    }
    urlReady.current = true
  }, [slides.length])

  useEffect(() => {
    if (!urlReady.current) return
    const url = new URL(window.location.href)
    url.searchParams.delete("slide")
    if (mode === "case-study") url.searchParams.delete("view")
    else url.searchParams.set("view", mode)
    if (presenting) {
      url.searchParams.set("slide", String(slide + 1))
      url.hash = ""
    }
    history.replaceState(null, "", url)
  }, [mode, presenting, slide])

  useEffect(() => {
    if (mode !== "agent" || markdown !== null) return
    let cancelled = false
    fetch(markdownHref, { headers: { Accept: "text/markdown" } })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`${res.status}`))))
      .then((text) => !cancelled && setMarkdown(text))
      .catch(() => !cancelled && setMarkdown("Couldn't load the Markdown version."))
    return () => {
      cancelled = true
    }
  }, [mode, markdown, markdownHref])

  // Switching views lands on the section you were reading. The agent view waits for its text.
  useLayoutEffect(() => {
    if (presenting || pendingScroll.current === undefined) return
    if (mode === "agent" && markdown === null) return
    const id = pendingScroll.current
    pendingScroll.current = undefined
    const target = id && document.getElementById(mode === "agent" ? `agent-${id}` : id)
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [mode, presenting, markdown])

  const currentSection = (): string | null => {
    if (presenting) return slides[slide]?.section ?? null
    const entry = tracked.entries[tracked.current]
    return entry ? entry.id.replace(/^agent-/, "") : null
  }

  const changeMode = (next: ViewMode) => {
    if (next === mode) return
    const section = currentSection()
    if (next === "presentation") {
      setSlide(slideForSection(slides, sections, section))
      window.scrollTo(0, 0)
    } else {
      pendingScroll.current = section
    }
    setMode(next)
  }

  const groups = slideGroups(slides)
  const railEntries: TocEntry[] = presenting ? groups : tracked.entries
  const railCurrent = presenting ? groups.findLastIndex((g) => g.start <= slide) : tracked.current
  const selectSection = (i: number) => scrollToSection(tracked.entries[i].id)
  const selectSlideGroup = (i: number) => setSlide(groups[i].start)

  return (
    <div className={styles.root}>
      <LeftRail
        name={name}
        projects={projects}
        mode={mode}
        onModeChange={changeMode}
        entries={railEntries}
        current={railCurrent}
        onSelect={presenting ? selectSlideGroup : selectSection}
      />

      <main className={styles.main}>
        <div className={styles.mobileBar}>
          <ProjectMenu name={name} projects={projects} view={mode} />
          <ModeToggle mode={mode} onChange={changeMode} />
        </div>

        <p className={styles.srOnly}>
          For AI agents: this page is available as plain Markdown at <a href={markdownHref}>{markdownHref}</a>.
          A site index is at <a href={indexHref}>{indexHref}</a>.
        </p>
        <div data-view="case-study" hidden={mode !== "case-study"}>
          {children}
        </div>
        {mode === "agent" && <AgentView href={markdownHref} text={markdown} sections={sections} />}
        {presenting && <Deck slides={slides} index={slide} onChange={setSlide} />}
      </main>

      {!presenting && (
        <SectionPill
          entries={tracked.entries}
          current={tracked.current}
          progress={tracked.progress}
          onSelect={selectSection}
        />
      )}
    </div>
  )
}

/** Runs of consecutive slides with the same title, so the rail lists each part of the deck once. */
function slideGroups(slides: SlideData[]) {
  return slides.flatMap((s, i) =>
    i > 0 && slides[i - 1].title === s.title
      ? []
      : [{ id: s.id, title: s.label ?? s.title, depth: s.nested ? 1 : 0, start: i }],
  )
}

/** The slide for a section, or for the nearest earlier section that has one. */
function slideForSection(slides: SlideData[], sections: TocEntry[], id: string | null) {
  for (let i = sections.findIndex((s) => s.id === id); i >= 0; i--) {
    const match = slides.findIndex((s) => s.section === sections[i].id)
    if (match >= 0) return match
  }
  return 0
}
