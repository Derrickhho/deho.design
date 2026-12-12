import type React from "react"
import { useId } from "react"
import styles from "./doodles.module.css"
import { bounds, pathLength, splitPath } from "./geometry"
import type { Doodle, Motion } from "./kit"

const COLOR = "#F2C94C"
/** Close to the average width of the hand-drawn brush; the fray widens it in places */
const BRUSH_WIDTH = 6.5

const DELAY = 0.15
/** Slide pixels per second, kept within a range so short doodles don't flash and long ones don't drag */
const SPEED = 450
const DURATION = [0.3, 0.8]
/** A flicked line, or a stuttered line's segment, takes the same time however long it is */
const FIXED_DURATION: Partial<Record<Motion, number>> = { flick: 0.14, stutter: 0.17 }
const ANIMATION: Record<Motion, string> = {
  draw: "animate-doodle-draw",
  flick: "animate-doodle-flick",
  stutter: "animate-doodle-stutter",
}

/**
 * The paths to draw, and when: lines run back to back, drawn ones sharing the doodle's duration by length. A
 * stuttered line draws a segment at a time, so it eases into each corner.
 */
function pieces({ lines, motion, delay = DELAY }: Doodle) {
  const motions = lines.map((_, i): Motion => (Array.isArray(motion) ? motion[i] : motion) ?? "draw")
  const lengths = lines.map(pathLength)
  const drawn = lengths.reduce((sum, length, i) => (motions[i] === "draw" ? sum + length : sum), 0)
  const pace = Math.min(DURATION[1], Math.max(DURATION[0], drawn / SPEED)) / drawn
  let start = delay
  return lines.flatMap((line, i) => {
    const motion = motions[i]
    return (motion === "stutter" ? splitPath(line) : [line]).map((d) => {
      const piece = { d, motion, duration: FIXED_DURATION[motion] ?? lengths[i] * pace, delay: start }
      start += piece.duration
      return piece
    })
  })
}

/** Doodles over a 1920 × 1080 slide canvas, or over a smaller box of slide pixels. */
export function DoodleLayer({
  doodles,
  size = [1920, 1080],
  color = COLOR,
  wobble = 1,
}: {
  doodles: Doodle[]
  size?: [number, number]
  color?: string
  /** How far the boil bends the stroke, as a multiple of the default; small marks need more to read */
  wobble?: number
}) {
  if (!doodles.length) return null
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${size[0]} ${size[1]}`}
      overflow="visible"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {doodles.map((doodle, i) => (
        <BrushStrokes key={i} doodle={doodle} color={color} wobble={wobble} />
      ))}
    </svg>
  )
}

function BrushStrokes({ doodle, color, wobble }: { doodle: Doodle; color: string; wobble: number }) {
  const id = useId().replace(/:/g, "")
  // Sized to the doodle in slide pixels: a box relative to a thin mark would clip its brush
  const box = bounds(doodle.lines)
  const margin = 24 + Math.max(box.w, box.h) * 0.15
  const region = { x: box.x - margin, y: box.y - margin, width: box.w + margin * 2, height: box.h + margin * 2 }
  return (
    <>
      <BrushFilter id={`${id}-boil`} region={region} wobble={wobble} boil />
      <BrushFilter id={`${id}-still`} region={region} />
      <g
        className={styles.brush}
        style={{ "--brush": `url(#${id}-boil)`, "--brush-still": `url(#${id}-still)` } as React.CSSProperties}
        fill="none"
        stroke={color}
        strokeWidth={BRUSH_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {pieces(doodle).map(({ d, motion, duration, delay }, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            strokeDasharray="1 2"
            className={`${ANIMATION[motion]} motion-reduce:animate-none`}
            style={
              {
                "--doodle-duration": `${duration}s`,
                "--doodle-delay": `${delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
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
  wobble = 1,
  boil,
}: {
  id: string
  region: { x: number; y: number; width: number; height: number }
  wobble?: number
  boil?: boolean
}) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" {...region}>
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={1} seed={1} result="wobble">
        {boil && <animate attributeName="seed" values="1;4;7" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale={3 * wobble} xChannelSelector="R" yChannelSelector="G" result="bent" />
      <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves={2} seed={2} result="grain">
        {boil && <animate attributeName="seed" values="2;5;8" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="bent" in2="grain" scale={3} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  )
}
