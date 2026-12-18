import type React from "react"
import { Caveat } from "next/font/google"
import Link from "next/link"
import { Bento, type BentoDoodle } from "./bento"
import styles from "./portfolio-page.module.css"

export const handwriting = Caveat({ subsets: ["latin"], weight: ["400"] })

export function ArticleHeader({ title, date }: { title: string; date: string }) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <time className={styles.date}>{date}</time>
    </header>
  )
}

export function P({ children, note }: { children: React.ReactNode; note?: string }) {
  if (!note) return <p className={styles.p}>{children}</p>
  return (
    <p className={`${styles.p} ${styles.withNote}`}>
      {children}
      <MarginNote>{note}</MarginNote>
    </p>
  )
}

function MarginNote({ children }: { children: React.ReactNode }) {
  return (
    <span className={styles.note} aria-hidden="true">
      <span className={styles.noteBracket} />
      <span className={`${styles.noteText} ${handwriting.className}`}>{children}</span>
    </span>
  )
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  const external = /^https?:/.test(href)
  return (
    <a
      className={styles.inlineLink}
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  )
}

export function Mono({ children }: { children: React.ReactNode }) {
  return <span className={styles.mono}>{children}</span>
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <span className={styles.muted}>{children}</span>
}

/** A top-level section. Its heading feeds the floating table of contents. */
export function Section({
  id,
  title,
  meta,
  children,
}: {
  id: string
  title: string
  meta?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className={styles.section} data-toc-title={title}>
      <h2 className={styles.sectionHeading}>
        {title}
        {meta && <span className={styles.sectionMeta}>{meta}</span>}
      </h2>
      {children}
    </section>
  )
}

/**
 * A heading within a section. With an `id`, it's listed in the contents under its section, as `label` when
 * given.
 */
export function Subheading({ id, label, children }: { id?: string; label?: string; children: React.ReactNode }) {
  const listed = id && typeof children === "string"
  return (
    <h3
      id={id}
      className={styles.subheading}
      data-toc-title={listed ? (label ?? children) : undefined}
      data-toc-depth={listed ? 1 : undefined}
    >
      {children}
    </h3>
  )
}

/** Gray stand-in for an image or video. Swap for a real <img> or <video> later. */
export function Placeholder({
  ratio = "16 / 9",
  height,
  label,
  strong,
}: {
  ratio?: string
  height?: number | string
  label?: string
  strong?: boolean
}) {
  return (
    <div
      className={styles.placeholder}
      style={{
        aspectRatio: height === undefined ? ratio : undefined,
        height: height ?? (ratio ? undefined : "100%"),
        background: strong ? "var(--pp-placeholder-strong)" : undefined,
      }}
    >
      {label && <span className={styles.placeholderLabel}>{label}</span>}
    </div>
  )
}

export function Caption({ children }: { children: React.ReactNode }) {
  return <figcaption className={styles.caption}>{children}</figcaption>
}

export function Figure({
  caption,
  ratio,
  label,
  children,
}: {
  caption?: React.ReactNode
  ratio?: string
  label?: string
  children?: React.ReactNode
}) {
  return (
    <figure className={styles.figure}>
      {children ?? <Placeholder ratio={ratio} label={label} />}
      {caption && <Caption>{caption}</Caption>}
    </figure>
  )
}

const BENTO_CELLS = 3

export type BentoPhoto = { src?: string; alt?: string } & Partial<BentoDoodle>

/**
 * Three tiles of mixed size. Pass `photos` to fill cells from the top; a photo without a `src`, and any cell
 * past the last photo, stays a placeholder. A photo's `doodle` draws over its tile once the grid scrolls into
 * view, placed by the photo's `frame` on its slide.
 */
export function BentoFigure({ caption, photos = [] }: { caption?: React.ReactNode; photos?: BentoPhoto[] }) {
  const cells = Array.from({ length: BENTO_CELLS }, (_, i) => photos[i])
  return (
    <figure className={styles.figure}>
      <Bento doodles={cells.map((p) => (p?.frame && p.doodle ? { frame: p.frame, doodle: p.doodle } : undefined))}>
        {cells.map((photo, i) =>
          photo?.src ? (
            <img key={i} src={photo.src} alt={photo.alt ?? ""} className={styles.bentoImage} />
          ) : (
            <Placeholder key={i} height="100%" strong={i === 2} />
          ),
        )}
      </Bento>
      {caption && <Caption>{caption}</Caption>}
    </figure>
  )
}

export function Grid({ columns = 2, children }: { columns?: 2 | 3; children: React.ReactNode }) {
  return <div className={`${styles.grid} ${columns === 3 ? styles.grid3 : styles.grid2}`}>{children}</div>
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className={styles.cardGrid}>{children}</div>
}

export function Card({ caption, ratio = "4 / 3", label }: { caption: React.ReactNode; ratio?: string; label?: string }) {
  return (
    <figure style={{ margin: 0 }}>
      <Placeholder ratio={ratio} label={label} />
      <Caption>{caption}</Caption>
    </figure>
  )
}

export function ProjectList({ children }: { children: React.ReactNode }) {
  return <div className={styles.projectCards}>{children}</div>
}

/** A linked thumbnail, title and one-line summary for a project. */
export function ProjectCard({
  href,
  title,
  meta,
  summary,
}: {
  href: string
  title: string
  meta?: string
  summary: React.ReactNode
}) {
  return (
    <Link href={href} className={styles.projectCard}>
      <Placeholder ratio="16 / 10" />
      <span className={styles.projectCardHeading}>
        <span className={styles.projectCardTitle}>{title}</span>
        {meta && <span className={styles.projectCardMeta}>{meta}</span>}
      </span>
      <span className={styles.projectCardSummary}>{summary}</span>
    </Link>
  )
}

/** A quoted prompt or problem statement, set apart from the body. */
export function Brief({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className={styles.brief}>
      {label && <span className={styles.briefLabel}>{label}</span>}
      {children}
    </div>
  )
}

/** One image with handwritten-style callouts in the right margin. `at` is a percentage from the top. */
export function AnnotatedFigure({
  label,
  ratio = "16 / 10",
  annotations,
  strong,
}: {
  label: string
  ratio?: string
  annotations: { at: number; text: string }[]
  strong?: boolean
}) {
  return (
    <figure style={{ margin: 0 }}>
      <div className={styles.annotated}>
        <Placeholder ratio={ratio} strong={strong} />
        {annotations.map((a) => (
          <span key={a.text} className={styles.annotation} style={{ top: `${a.at}%` }}>
            <span className={styles.annotationDot} />
            <span className={styles.annotationLine} />
            <span className={`${styles.noteText} ${handwriting.className}`}>{a.text}</span>
          </span>
        ))}
      </div>
      <figcaption className={styles.pairLabel}>{label}</figcaption>
    </figure>
  )
}

/** A before/after pair, each side optionally annotated. */
export function Pair({
  title,
  brief,
  before,
  after,
}: {
  title: string
  brief?: string
  before: { at: number; text: string }[]
  after?: { at: number; text: string }[]
}) {
  return (
    <div style={{ marginTop: 40 }}>
      <Subheading>{title}</Subheading>
      {brief && <P><span className={styles.muted}>&ldquo;{brief}&rdquo;</span></P>}
      <div style={{ marginTop: 20 }}>
        <AnnotatedFigure label="Before" annotations={before} />
        <AnnotatedFigure label="After" annotations={after ?? []} strong />
      </div>
    </div>
  )
}

export function DefinitionList({ items }: { items: { term: React.ReactNode; body: React.ReactNode }[] }) {
  return (
    <dl className={styles.defs}>
      {items.map((item, i) => (
        <div key={i} className={styles.defItem}>
          <dt className={styles.defTerm}>{item.term}</dt>
          <dd className={styles.defBody}>{item.body}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Table({ head, rows }: { head: [string, string]; rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>{head[0]}</th>
          <th>{head[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            <td>{row[0]}</td>
            <td>{row[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function FootnoteRef({ n }: { n: number }) {
  return (
    <sup className={styles.fnRef}>
      <a href={`#fn-${n}`} id={`fnref-${n}`} aria-describedby="footnotes-label">
        {n}
      </a>
    </sup>
  )
}

export function Footnotes({ notes }: { notes: React.ReactNode[] }) {
  return (
    <section className={styles.footnotes} aria-labelledby="footnotes-label">
      <h2 id="footnotes-label" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        Footnotes
      </h2>
      <ol>
        {notes.map((note, i) => (
          <li key={i} id={`fn-${i + 1}`}>
            <sup>{i + 1}</sup>
            <span>
              {note}
              <a className={styles.fnBack} href={`#fnref-${i + 1}`} aria-label="Back to reference">
                ↩
              </a>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
