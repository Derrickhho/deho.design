import type React from "react"
import { Placeholder } from "./article"
import { CodeBlock } from "./code-block"
import { DoodleLayer } from "./doodles/doodle-layer"
import type { Doodle } from "./doodles/kit"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for the overview deck. Each lays out on a 1920 × 1080 canvas, so positions and sizes are
 * the pixel values from the Figma frames; the canvas scales with the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }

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

function Photo({ rect, label, ghost }: { rect: Rect; label?: string; ghost?: boolean }) {
  return (
    <div className={`${styles.ovBox} ${styles.ovPhoto}`} style={box(rect, ghost ? { opacity: 0.1 } : undefined)}>
      <Placeholder height="100%" label={ghost ? undefined : label} />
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
  photo: Rect
  previous?: Rect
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
  logo,
  annotations,
}: {
  name: string
  description: string
  tint: string
  visual?: Rect
  label?: string
  /** Sits at the bottom of the left column */
  logo?: React.ReactNode
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovSide}>
        <SideText title={name} body={description} />
        {logo && <div className={styles.ovLogo}>{logo}</div>}
      </div>
      <div className={styles.ovPanel} style={{ backgroundColor: tint }} />
      <Photo rect={visual} label={label} />
    </Canvas>
  )
}

export const STACKED_VISUAL: Rect = { x: 96, y: 256, w: 1728, h: 744 }

const CODE_HEIGHT = 112
const CODE_GAP = 32

/**
 * A name and a line about it across the top, with a visual below at the full width; captions sit over it.
 * Without `frame`, the visual's area is left bare for annotations to fill, or holds an empty `container`. A `code` command takes the
 * bottom of the visual's area.
 */
export function StackedSlide({
  name,
  description,
  visual = STACKED_VISUAL,
  label,
  frame = true,
  container = false,
  captions = [],
  code,
  annotations,
}: {
  name: string
  description: string
  visual?: Rect
  label?: string
  frame?: boolean
  container?: boolean
  captions?: { text: string; x: number; y: number }[]
  code?: string
} & Annotated) {
  const photo = code ? { ...visual, h: visual.h - CODE_HEIGHT - CODE_GAP } : visual
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovTop}>
        <SideText title={name} body={description} />
      </div>
      {frame && <Photo rect={photo} label={label} />}
      {container && <div className={`${styles.ovBox} ${styles.ovContainer}`} style={box(photo)} />}
      {code && (
        <CodeBlock
          command={code}
          style={box({ ...visual, y: visual.y + visual.h - CODE_HEIGHT, h: CODE_HEIGHT })}
        />
      )}
      {captions.map((c) => (
        <span key={c.text} className={styles.ovCaption} style={{ "--x": c.x, "--y": c.y } as React.CSSProperties}>
          {c.text}
        </span>
      ))}
    </Canvas>
  )
}
