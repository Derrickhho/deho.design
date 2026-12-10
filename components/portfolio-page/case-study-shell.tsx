"use client"

import type React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Deck, type SlideData } from "./deck"
import { LeftRail } from "./left-rail"
import { ModeToggle, type ViewMode } from "./mode-toggle"
import styles from "./portfolio-page.module.css"
import { SectionPill } from "./section-pill"
import { scrollToSection, type TocEntry, useSections } from "./use-sections"

/**
 * Page frame for a case study with two views: the long-form article (children) and a slide deck.
 * The view and slide are kept in the URL (`?view=presentation&slide=3`) so a reload keeps your place.
 */
export function CaseStudyShell({
  name,
  home,
  slides,
  children,
}: {
  name: string
  home: string
  slides: SlideData[]
  children: React.ReactNode
}) {
  const [mode, setMode] = useState<ViewMode>("case-study")
  const [slide, setSlide] = useState(0)
  const presenting = mode === "presentation"
  const sections = useSections(!presenting)
  const pendingScroll = useRef<string | null | undefined>(undefined)
  const urlReady = useRef(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("view") === "presentation") {
      const n = Number(params.get("slide"))
      setSlide(n >= 1 && n <= slides.length ? n - 1 : 0)
      setMode("presentation")
    }
    urlReady.current = true
  }, [slides.length])

  useEffect(() => {
    if (!urlReady.current) return
    const url = new URL(window.location.href)
    if (presenting) {
      url.searchParams.set("view", "presentation")
      url.searchParams.set("slide", String(slide + 1))
      url.hash = ""
    } else {
      url.searchParams.delete("view")
      url.searchParams.delete("slide")
    }
    history.replaceState(null, "", url)
  }, [presenting, slide])

  // Returning to the article lands on the section the current slide summarizes.
  useLayoutEffect(() => {
    if (presenting || pendingScroll.current === undefined) return
    const id = pendingScroll.current
    pendingScroll.current = undefined
    if (id) document.getElementById(id)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [presenting])

  const changeMode = (next: ViewMode) => {
    if (next === mode) return
    if (next === "presentation") {
      setSlide(slideForSection(slides, sections.entries, sections.current))
      window.scrollTo(0, 0)
    } else {
      pendingScroll.current = slides[slide]?.section ?? null
    }
    setMode(next)
  }

  const railEntries: TocEntry[] = presenting ? slides.map((s) => ({ id: s.id, title: s.title })) : sections.entries
  const railCurrent = presenting ? slide : sections.current
  const selectSection = (i: number) => scrollToSection(sections.entries[i].id)

  return (
    <div className={styles.root}>
      <LeftRail
        name={name}
        href={home}
        mode={mode}
        onModeChange={changeMode}
        entries={railEntries}
        current={railCurrent}
        onSelect={presenting ? setSlide : selectSection}
      />

      <main className={`${styles.main} ${presenting ? styles.mainPresentation : ""}`}>
        <div className={styles.mobileBar}>
          <a href={home} className={styles.mobileName}>
            {name}
          </a>
          <ModeToggle mode={mode} onChange={changeMode} />
        </div>

        <div hidden={presenting}>{children}</div>
        {presenting && <Deck slides={slides} index={slide} onChange={setSlide} />}
      </main>

      {!presenting && (
        <SectionPill
          entries={sections.entries}
          current={sections.current}
          progress={sections.progress}
          onSelect={selectSection}
        />
      )}
    </div>
  )
}

/** The slide for the section being read, or for the nearest earlier section that has one. */
function slideForSection(slides: SlideData[], entries: TocEntry[], current: number) {
  for (let i = current; i >= 0; i--) {
    const match = slides.findIndex((s) => s.section === entries[i]?.id)
    if (match >= 0) return match
  }
  return 0
}
