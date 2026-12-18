"use client"

import { Children, type ReactNode, useEffect, useRef, useState } from "react"
import { DoodleLayer } from "./doodles/doodle-layer"
import { bounds, compose, scale, transformPath, translate } from "./doodles/geometry"
import type { Doodle } from "./doodles/kit"
import styles from "./portfolio-page.module.css"

/** A photo's box on its slide, in slide pixels: the doodle's coordinates are on the same canvas */
export type BentoFrame = { x: number; y: number; w: number; h: number }
export type BentoDoodle = { frame: BentoFrame; doodle: Doodle }

/** The bento's width in slide pixels, so every tile draws its doodle at one size however it crops its photo */
const BENTO_WIDTH = 1300
/** Room around a doodle for the brush and its fray, in slide pixels, so it never touches the tile's edge */
const INSET = 20
const DELAY = 0.2
const STAGGER = 0.3

/**
 * The bento grid, with each tile's slide doodle drawn over its photo once the grid scrolls into view. A doodle
 * sits on the part of the photo it marks on the slide, but is kept inside its tile, since the tile crops the
 * photo and a doodle beside the photo on the slide would otherwise fall outside it.
 */
export function Bento({ doodles, children }: { doodles: (BentoDoodle | undefined)[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true)
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [shown])

  let order = 0
  return (
    <div ref={ref} className={styles.bento}>
      {Children.toArray(children).map((child, i) => {
        const doodle = doodles[i]
        const delay = doodle ? DELAY + order++ * STAGGER : 0
        return (
          <div key={i} className={styles.bentoCell}>
            {child}
            {shown && doodle && width > 0 && <TileDoodle {...doodle} units={BENTO_WIDTH / width} delay={delay} />}
          </div>
        )
      })}
    </div>
  )
}

function TileDoodle({ frame, doodle, units, delay }: BentoDoodle & { units: number; delay: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<[number, number] | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setSize([entry.contentRect.width, entry.contentRect.height]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={ref} className={styles.bentoDoodle}>
      {size && size[0] > 0 && size[1] > 0 && (
        <DoodleLayer doodles={[{ ...fitToTile(doodle, frame, size, units), delay }]} size={[size[0] * units, size[1] * units]} />
      )}
    </div>
  )
}

/**
 * Moves a doodle from the slide into a tile `units` slide pixels to the tile pixel. The photo fills the tile
 * as `object-fit: cover` would, centered, and the doodle goes to the spot on it that it marks on the slide; a
 * doodle that would cross the tile's edge slides in, and one too big for the tile shrinks to fit.
 */
function fitToTile(doodle: Doodle, frame: BentoFrame, [tw, th]: [number, number], units: number): Doodle {
  const cover = Math.max(tw / frame.w, th / frame.h)
  const box = bounds(doodle.lines)
  const center = [box.x + box.w / 2 - frame.x, box.y + box.h / 2 - frame.y]
  const [w, h] = [tw * units, th * units]
  const spot = [
    ((center[0] - frame.w / 2) * cover + tw / 2) * units,
    ((center[1] - frame.h / 2) * cover + th / 2) * units,
  ]
  const fit = Math.min(1, (w - INSET * 2) / box.w, (h - INSET * 2) / box.h)
  const [hw, hh] = [(box.w * fit) / 2 + INSET, (box.h * fit) / 2 + INSET]
  const clamp = (v: number, half: number, span: number) => (half * 2 > span ? span / 2 : Math.min(span - half, Math.max(half, v)))
  const [x, y] = [clamp(spot[0], hw, w), clamp(spot[1], hh, h)]
  const matrix = compose(compose(translate(-(box.x + box.w / 2), -(box.y + box.h / 2)), scale(fit)), translate(x, y))
  return { ...doodle, lines: doodle.lines.map((d) => transformPath(d, matrix)) }
}
