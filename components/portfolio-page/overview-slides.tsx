import { ShoppingCart } from "lucide-react"
import type React from "react"
import { handwriting, Placeholder } from "./article"
import { CodeBlock, ShopNote } from "./code-block"
import { DoodleLayer } from "./doodles/doodle-layer"
import type { Doodle } from "./doodles/kit"
import { doodleLibrary } from "./doodles/library"
import { Reveal } from "./reveal"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for the overview deck. Each lays out on a 1920 × 1080 canvas, so positions and sizes are
 * the pixel values from the Figma frames; the canvas scales with the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }
/** A photo's place on the slide, and the image for it; without one, a placeholder stands in */
export type PhotoRect = Rect & { src?: string }

const WRITE_STEP = 38

/** The glyphs of a line, each one inking in after the one before it. */
function Written({ text, start }: { text: string; start: number }) {
  return Array.from(text).map((char, i) => (
    <span key={i} className={styles.ovNoteChar} style={{ animationDelay: `${start + i * WRITE_STEP}ms` }}>
      {char === " " ? "\u00a0" : char}
    </span>
  ))
}

/** "Why I joined..." and its reasons, written out a letter at a time when the slide appears. */
function HandwrittenNotes({ notes, color }: { notes: string[]; color?: string }) {
  let at = 0
  const line = (text: string) => {
    const start = at
    at += Array.from(text).length * WRITE_STEP + 160
    return <Written text={text} start={start} />
  }
  return (
    <div className={`${styles.ovNotes} ${handwriting.className}`} style={{ color }}>
      <p className={styles.ovNotesLead}>{line("Why I joined...")}</p>
      <ul className={styles.ovNotesList}>
        {notes.map((note) => (
          <li key={note}>{line(`– ${note}`)}</li>
        ))}
      </ul>
    </div>
  )
}

function box({ x, y, w, h }: Rect, extra?: React.CSSProperties) {
  return { "--x": x, "--y": y, "--w": w, "--h": h, ...extra } as React.CSSProperties
}

/** Every layout's canvas, with any annotation doodles drawn over it. */
function Canvas({ annotations = [], children }: { annotations?: Doodle[]; children: React.ReactNode }) {
  return (
    <div className={styles.ov}>
      <div className={styles.ovCanvas}>
        {children}
        <DoodleLayer doodles={annotations} />
      </div>
    </div>
  )
}

function Photo({ rect, label, ghost, children }: { rect: PhotoRect; label?: string; ghost?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`${styles.ovBox} ${styles.ovPhoto}`} style={box(rect, ghost ? { opacity: 0.05 } : undefined)}>
      {children ??
        (rect.src ? (
          <img src={rect.src} alt={ghost ? "" : (label ?? "")} className={styles.ovPhotoImage} />
        ) : (
          <Placeholder height="100%" label={ghost ? undefined : label} />
        ))}
    </div>
  )
}

/** Annotation doodles, drawn over any layout, in slide pixels. */
type Annotated = { annotations?: Doodle[] }

/** A big title at the left edge. Opens the deck and each part. */
export function TitleCardSlide({ title, annotations }: { title: string } & Annotated) {
  return (
    <Canvas annotations={annotations}>
      <h2 className={styles.ovTitle}>{title}</h2>
    </Canvas>
  )
}

/** One photo, with the previous one faded behind it. */
export function PhotoSlide({
  photo,
  previous,
  label,
  annotations,
}: {
  photo: PhotoRect
  previous?: PhotoRect
  label?: string
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      {previous && <Photo rect={previous} ghost />}
      <Photo rect={photo} label={label} />
    </Canvas>
  )
}

function SideText({ title, body }: { title: string; body: string }) {
  return (
    <div className={styles.ovSideText}>
      <h2 className={styles.ovHeading}>{title}</h2>
      <p className={styles.ovBody}>{body}</p>
    </div>
  )
}

/** A company or project on the left; on the right, a tinted panel holding a product visual. */
export function CompanySlide({
  name,
  description,
  tint,
  visual = { x: 773, y: 167, w: 1014, h: 747 },
  label,
  screen,
  logo,
  notes,
  notesColor,
  annotations,
}: {
  name: string
  description: string
  tint: string
  visual?: Rect
  label?: string
  /** The product on the panel: an image, or live UI; a placeholder stands in without one */
  screen?: string | React.ReactElement
  /** An image that sits at the top of the left column */
  logo?: string
  /** Handwritten reasons for joining, at the foot of the left column */
  notes?: string[]
  /** Usually the logo's color, so the notes read as part of the same brand */
  notesColor?: string
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovSide}>
        {logo && (
          <div className={styles.ovLogo}>
            <img src={logo} alt={name} />
          </div>
        )}
        <SideText title={name} body={description} />
        {notes?.length ? <HandwrittenNotes notes={notes} color={notesColor} /> : null}
      </div>
      <div className={styles.ovPanel} style={{ backgroundColor: tint }} />
      {typeof screen === "string" || !screen ? (
        <Photo rect={{ ...visual, src: screen }} label={label} />
      ) : (
        <Photo rect={visual} label={label}>
          {screen}
        </Photo>
      )}
    </Canvas>
  )
}

/**
 * A name and a line about it across the top, with a visual below at the full width, and an optional `code`
 * command, or a `note` on where to buy it, under that. Spans the stage like the company slides' left column, so the visual takes whatever height
 * the screen leaves; `children` replace the placeholder visual.
 */
export function StackedSlide({
  name,
  description,
  label,
  code,
  note,
  href,
  children,
  annotations,
}: {
  name: string
  description: string
  label?: string
  code?: string
  note?: string
  /** Where the note's Shop action opens */
  href?: string
  children?: React.ReactNode
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovStack}>
        <SideText title={name} body={description} />
        <div className={`${styles.ovStackVisual} ${styles.ovPhoto}`}>
          {children ?? <Placeholder height="100%" label={label} />}
        </div>
        {code && <CodeBlock command={code} />}
        {note && <ProjectNote note={note} href={href} />}
      </div>
    </Canvas>
  )
}

export type GridPhoto = { src: string; alt: string; area: string; focus?: string }

const GRID_LAYOUTS = { aiya: styles.ovGalleryAiya }

/** Photos in a grid of named areas, sized by the layout's CSS. `focus` keeps a photo's subject in its crop. */
export function PhotoGrid({ photos, layout }: { photos: GridPhoto[]; layout: keyof typeof GRID_LAYOUTS }) {
  return (
    <div className={`${styles.ovGallery} ${GRID_LAYOUTS[layout]}`}>
      {photos.map((photo) => (
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          className={styles.ovGalleryImage}
          style={{ gridArea: photo.area, objectPosition: photo.focus }}
        />
      ))}
    </div>
  )
}

/** A line of text in the code block's frame, for a project with nothing to install. */
function ProjectNote({ note, href }: { note: string; href?: string }) {
  if (href) return <ShopNote note={note} href={href} />
  return (
    <div className={styles.ovCode}>
      <ShoppingCart className={styles.ovNoteIcon} aria-hidden />
      <span className={styles.ovNoteText}>{note}</span>
    </div>
  )
}

/**
 * A project's slide visual and its code block or note, for the article. They share the slide's proportions,
 * scaled to the column, and the visual plays its entrance once it scrolls into view.
 */
export function ProjectFigure({ label, visual, code, note, href }: { label: string; visual?: React.ReactNode; code?: string; note?: string; href?: string }) {
  return (
    <figure className={`${styles.figure} ${styles.articleProject}`}>
      <div className={styles.articleProjectInner}>
        {visual ? <Reveal ratio="1100 / 460">{visual}</Reveal> : <Placeholder ratio="1014 / 747" label={label} />}
        {code && <CodeBlock command={code} />}
        {note && <ProjectNote note={note} href={href} />}
      </div>
    </figure>
  )
}

/** The art box each doodle is fitted to; the cell scales it to whatever size the container allows */
const LIBRARY_MARK = 130

/**
 * Every doodle in the kit in a grid, each over its name, on a panel that fills the space it's given. The grid's
 * shape follows the panel's, and the marks grow and shrink with their cells.
 */
export function DoodleLibrary() {
  return (
    <div className={styles.ovLibrary}>
      <div className={styles.ovLibraryGrid}>
        {doodleLibrary({ size: LIBRARY_MARK }).map(({ name, doodle }) => (
          <div key={name} className={styles.ovLibraryItem}>
            <div className={styles.ovLibraryMark}>
              <DoodleLayer doodles={[doodle]} size={[LIBRARY_MARK, LIBRARY_MARK]} color="#111111" wobble={2.5} />
            </div>
            <span className={`${styles.ovCaption} ${styles.ovLibraryCaption}`} style={{ animationDelay: `${doodle.delay ?? 0}s` }}>
              {name}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
