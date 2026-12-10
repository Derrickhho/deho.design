import type React from "react"
import { useId } from "react"
import styles from "./doodles.module.css"
import { bounds, pathLength } from "./geometry"
import type { Doodle } from "./kit"

const COLOR = "#F2C94C"
/** Close to the average width of the hand-drawn brush; the fray widens it in places */
const BRUSH_WIDTH = 6.5

const DELAY = 0.15
/** Slide pixels per second for lines, kept within a range so short marks don't flash and long ones don't drag */
const LINE_SPEED = 450
const LINE_DURATION = [0.3, 0.8]
const CIRCLE_DURATION = 0.55
const ARROW_SHAFT_DURATION = [0.25, 0.6]
const ARROW_HEAD_DURATION = 0.15
const POP_STAGGER = 0.05
const BURST_DURATION = 0.26
const BURST_STAGGER = 0.04

const clamp = (value: number, [min, max]: number[]) => Math.min(max, Math.max(min, value))

/** When each stroke enters: strokes run back to back, sharing their type's duration by length. */
function timings({ type, strokes, delay = DELAY }: Doodle) {
  if (type === "pop") return strokes.map((_, i) => ({ duration: 0, delay: delay + i * POP_STAGGER }))
  if (type === "burst") return strokes.map((_, i) => ({ duration: BURST_DURATION, delay: delay + i * BURST_STAGGER }))
  const lengths = strokes.map(pathLength)
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const durations =
    type === "arrow"
      ? lengths.map((length, i) => (i === 0 ? clamp(length / LINE_SPEED, ARROW_SHAFT_DURATION) : ARROW_HEAD_DURATION))
      : lengths.map(
          (length) => ((type === "circle" ? CIRCLE_DURATION : clamp(total / LINE_SPEED, LINE_DURATION)) * length) / total,
        )
  let start = delay
  return durations.map((duration) => {
    const timing = { duration, delay: start }
    start += duration
    return timing
  })
}

/** Doodles over a 1920 × 1080 slide canvas. */
export function DoodleLayer({ doodles }: { doodles: Doodle[] }) {
  if (!doodles.length) return null
  return (
    <svg
      aria-hidden
      viewBox="0 0 1920 1080"
      overflow="visible"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {doodles.map((doodle, i) => (
        <BrushStrokes key={i} doodle={doodle} />
      ))}
    </svg>
  )
}

function BrushStrokes({ doodle }: { doodle: Doodle }) {
  const id = useId().replace(/:/g, "")
  // Sized to the doodle in slide pixels: a box relative to a thin mark would clip its brush
  const box = bounds(doodle.strokes)
  const margin = 24 + Math.max(box.w, box.h) * 0.15
  const region = { x: box.x - margin, y: box.y - margin, width: box.w + margin * 2, height: box.h + margin * 2 }
  return (
    <>
      <BrushFilter id={`${id}-boil`} region={region} boil />
      <BrushFilter id={`${id}-still`} region={region} />
      <g
        className={styles.brush}
        style={{ "--brush": `url(#${id}-boil)`, "--brush-still": `url(#${id}-still)` } as React.CSSProperties}
        fill="none"
        stroke={COLOR}
        strokeWidth={BRUSH_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {timings(doodle).map(({ duration, delay }, i) =>
          doodle.type === "pop" ? (
            <path
              key={i}
              d={doodle.strokes[i]}
              className="animate-doodle-pop motion-reduce:animate-none"
              style={
                {
                  "--doodle-delay": `${delay}s`,
                  transformOrigin: doodle.origin && `${doodle.origin[0]}px ${doodle.origin[1]}px`,
                } as React.CSSProperties
              }
            />
          ) : (
            <path
              key={i}
              d={doodle.strokes[i]}
              pathLength={1}
              strokeDasharray="1 2"
              className={`${doodle.type === "burst" ? "animate-doodle-flick" : "animate-doodle-draw"} motion-reduce:animate-none`}
              style={
                {
                  "--doodle-duration": `${duration}s`,
                  "--doodle-delay": `${delay}s`,
                  transformOrigin: doodle.origin && `${doodle.origin[0]}px ${doodle.origin[1]}px`,
                } as React.CSSProperties
              }
            />
          ),
        )}
      </g>
    </>
  )
}

/**
 * A slow wobble that bends the stroke, then a fine grain that frays its edges. With `boil`, the noise is
 * redrawn three times a step, about 8 frames a second; stepping, not easing, is what reads as hand-drawn.
 */
function BrushFilter({
  id,
  region,
  boil,
}: {
  id: string
  region: { x: number; y: number; width: number; height: number }
  boil?: boolean
}) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" {...region}>
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={1} seed={1} result="wobble">
        {boil && <animate attributeName="seed" values="1;4;7" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale={3} xChannelSelector="R" yChannelSelector="G" result="bent" />
      <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves={2} seed={2} result="grain">
        {boil && <animate attributeName="seed" values="2;5;8" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="bent" in2="grain" scale={3} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  )
}
